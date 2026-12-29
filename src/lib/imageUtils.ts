import { LIMITS } from '../types/scrapbook';

export interface CompressedImageResult {
  dataUrl: string;
  fileName: string;
  approxBytes: number;
  width: number;
  height: number;
}

export function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = cleaned || 'friends-forever-memory.jpg';
  const withExt = /\.(jpe?g|png|webp)$/i.test(base) ? base : `${base}.jpg`;
  return withExt.slice(0, LIMITS.fileNameMax);
}

export function isValidHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && raw.trim().length <= LIMITS.imageSourceMax;
  } catch {
    return false;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPEG, PNG, or WebP image file.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Please pick an image smaller than 15 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  const maxDimensionCandidates = [1280, 1024, 860, 720];
  const qualityCandidates = [0.8, 0.72, 0.62, 0.52];

  let bestUrl = '';
  let bestW = img.naturalWidth;
  let bestH = img.naturalHeight;

  for (const maxDim of maxDimensionCandidates) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualityCandidates) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      if (candidate.length <= LIMITS.imageSourceMax - 10000) {
        bestUrl = candidate;
        bestW = width;
        bestH = height;
        break;
      }
    }
    if (bestUrl) break;
  }

  if (!bestUrl) {
    throw new Error('Image is still too large after compression. Try a smaller photo.');
  }

  const safeBase = file.name.replace(/\.[^/.]+$/, '');
  const fileName = sanitizeFileName(`${safeBase}.jpg`);

  return {
    dataUrl: bestUrl,
    fileName,
    approxBytes: Math.round((bestUrl.length * 3) / 4),
    width: bestW,
    height: bestH,
  };
}

export async function downloadImageAsset(
  imageSource: string,
  fileName: string
): Promise<'downloaded' | 'fallback'> {
  const safeName = sanitizeFileName(fileName);

  // Local bundled asset or data URL can be downloaded cleanly
  if (imageSource.startsWith('data:image/')) {
    const link = document.createElement('a');
    link.href = imageSource;
    link.download = safeName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return 'downloaded';
  }

  try {
    const response = await fetch(imageSource, { mode: 'cors' });
    if (!response.ok) {
      throw new Error('Fetch failed');
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = safeName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return 'downloaded';
  } catch {
    // Fallback for same-origin or non-CORS hosts without using window.open
    const link = document.createElement('a');
    link.href = imageSource;
    link.download = safeName;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return 'fallback';
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function formatTimestamp(ms: number): string {
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}
