import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';

interface StoredAdminHash {
  version: number;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface SessionRecord {
  expiresAt: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_MAX_ATTEMPTS = 10;

const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

const sessions = new Map<string, SessionRecord>();
const rateLimits = new Map<string, RateBucket>();

let cachedClaimedHash: StoredAdminHash | null = null;
let loadedFromDisk = false;

function isSafeAuthPath(target: string): boolean {
  const resolved = path.resolve(target);
  return resolved.startsWith(DATA_DIR + path.sep);
}

function getEnvAdminPassword(): string {
  const raw = process.env.ADMIN_PASSWORD;
  return typeof raw === 'string' ? raw.trim() : '';
}

function readClaimedHash(): StoredAdminHash | null {
  if (loadedFromDisk) {
    return cachedClaimedHash;
  }
  loadedFromDisk = true;
  try {
    if (isSafeAuthPath(AUTH_FILE) && fs.existsSync(AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as Partial<StoredAdminHash>;
      if (
        typeof parsed.salt === 'string' &&
        parsed.salt.length >= 16 &&
        typeof parsed.hash === 'string' &&
        parsed.hash.length >= 64
      ) {
        cachedClaimedHash = {
          version: 1,
          salt: parsed.salt,
          hash: parsed.hash,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    }
  } catch {
    cachedClaimedHash = null;
  }
  return cachedClaimedHash;
}

function writeClaimedHash(record: StoredAdminHash): void {
  cachedClaimedHash = record;
  loadedFromDisk = true;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    if (isSafeAuthPath(AUTH_FILE)) {
      fs.writeFileSync(AUTH_FILE, JSON.stringify(record), {
        encoding: 'utf8',
        mode: 0o600,
      });
    }
  } catch {
    // Keep hashed credential active in memory if filesystem is read-only
  }
}

function hashPasswordScrypt(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, saltHex, 64);
}

function createHashedRecord(password: string): StoredAdminHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasswordScrypt(password, salt).toString('hex');
  return {
    version: 1,
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPasswordAgainstActive(password: string): boolean {
  const envPass = getEnvAdminPassword();
  if (envPass) {
    return timingSafeCompareStrings(password, envPass);
  }
  const claimed = readClaimedHash();
  if (!claimed) {
    return false;
  }
  const derived = hashPasswordScrypt(password, claimed.salt);
  const stored = Buffer.from(claimed.hash, 'hex');
  if (derived.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, stored);
}

function getAuthMode(): 'env' | 'claimed' | 'unconfigured' {
  if (getEnvAdminPassword()) return 'env';
  if (readClaimedHash()) return 'claimed';
  return 'unconfigured';
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = /^Bearer\s+([a-f0-9]{64})$/i.exec(header.trim());
  return match ? match[1] : null;
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, rec] of sessions.entries()) {
    if (rec.expiresAt <= now) {
      sessions.delete(token);
    }
  }
}

function isValidSessionToken(token: string | null): boolean {
  if (!token) return false;
  pruneExpiredSessions();
  const rec = sessions.get(token);
  if (!rec) return false;
  if (rec.expiresAt <= Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function issueSession(): { token: string; expiresAt: number } {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  sessions.set(token, { expiresAt });
  return { token, expiresAt };
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = rateLimits.get(key);
  if (!bucket || bucket.resetAt <= now) {
    return true;
  }
  return bucket.count < RATE_MAX_ATTEMPTS;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const bucket = rateLimits.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    bucket.count += 1;
  }
}

function clearFailures(key: string): void {
  rateLimits.delete(key);
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Never serve hidden files or dot directories (e.g. .env, .data),
  // while permitting Vite's dev pre-bundled modules under /node_modules/.vite/.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const pathname = req.path || '';
    if (
      process.env.NODE_ENV !== 'production' &&
      pathname.startsWith('/node_modules/.vite/') &&
      !pathname.includes('..') &&
      !pathname.toLowerCase().includes('%2e')
    ) {
      next();
      return;
    }
    if (
      pathname
        .split('/')
        .some((seg) => seg.startsWith('.') && seg.length > 1 && seg !== '.well-known')
    ) {
      res.status(404).end();
      return;
    }
    next();
  });

  app.use('/api', express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const mode = getAuthMode();
    const token = extractBearerToken(req);
    const authenticated = isValidSessionToken(token);
    res.json({
      configured: mode !== 'unconfigured',
      mode,
      authenticated,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const mode = getAuthMode();
    if (mode !== 'unconfigured') {
      res.status(403).json({ error: 'Admin password is already configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const record = createHashedRecord(password);
    writeClaimedHash(record);
    const session = issueSession();
    res.json({
      ok: true,
      mode: 'claimed',
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const key = getClientKey(req);
    if (!checkRateLimit(key)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    const mode = getAuthMode();
    if (mode === 'unconfigured') {
      res.status(409).json({ error: 'Setup required.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || password.length > 128 || !verifyPasswordAgainstActive(password)) {
      recordFailure(key);
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    clearFailures(key);
    const session = issueSession();
    res.json({
      ok: true,
      mode,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/change-password', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!isValidSessionToken(token)) {
      res.status(401).json({ error: 'Session expired. Please unlock again.' });
      return;
    }

    if (getAuthMode() === 'env') {
      res.status(403).json({
        error: 'Password is managed via environment settings.',
      });
      return;
    }

    const key = getClientKey(req);
    if (!checkRateLimit(key)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !verifyPasswordAgainstActive(currentPassword)) {
      recordFailure(key);
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      return;
    }

    clearFailures(key);
    const record = createHashedRecord(newPassword);
    writeClaimedHash(record);

    // Revoke other active sessions and keep a fresh one for the caller
    sessions.clear();
    const session = issueSession();
    res.json({
      ok: true,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      sessions.delete(token);
    }
    res.json({ ok: true });
  });

  // Catch unknown /api routes with clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
