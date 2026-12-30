import type {
  MemberProfileRecord,
  MessageRecord,
  PhotoRecord,
} from '../types/scrapbook';

const PHOTOS_CACHE_KEY = 'hhs2010_cache_photos_v1';
const MESSAGES_CACHE_KEY = 'hhs2010_cache_messages_v1';
const MEMBERS_CACHE_KEY = 'hhs2010_cache_members_v1';
const GALLERY_VIEW_KEY = 'hhs2010_gallery_view_v1';

// Safe character budget (~2.8M chars ≈ ~2.8MB ASCII) to stay well under localStorage's ~5MB limit
const MAX_PHOTOS_CACHE_CHARS = 2_800_000;

export type GalleryViewMode = 'slider' | 'grid' | 'compact';

function safeRead<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing failures silently
  }
}

export function loadCachedPhotos(): PhotoRecord[] {
  const data = safeRead<PhotoRecord[]>(PHOTOS_CACHE_KEY);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (p) =>
      p &&
      typeof p.id === 'string' &&
      typeof p.imageSource === 'string' &&
      typeof p.title === 'string'
  );
}

export function saveCachedPhotos(photos: PhotoRecord[]): void {
  const trimmed: PhotoRecord[] = [];
  let usedChars = 0;
  for (const photo of photos) {
    if (photo.isFeatured) continue;
    const est = JSON.stringify(photo).length;
    if (usedChars + est > MAX_PHOTOS_CACHE_CHARS) {
      break;
    }
    trimmed.push(photo);
    usedChars += est;
  }
  try {
    window.localStorage.setItem(PHOTOS_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // If browser quota is tight, drop oldest cached entries and keep latest few
    try {
      window.localStorage.setItem(
        PHOTOS_CACHE_KEY,
        JSON.stringify(trimmed.slice(0, 6))
      );
    } catch {
      // Ignore if storage is disabled
    }
  }
}

export function loadCachedMessages(): MessageRecord[] {
  const data = safeRead<MessageRecord[]>(MESSAGES_CACHE_KEY);
  if (!Array.isArray(data)) return [];
  return data.filter((m) => m && typeof m.id === 'string' && typeof m.title === 'string');
}

export function saveCachedMessages(messages: MessageRecord[]): void {
  safeWrite(
    MESSAGES_CACHE_KEY,
    messages.filter((m) => !m.isFeatured).slice(0, 50)
  );
}

export function loadCachedMembers(): MemberProfileRecord[] {
  const data = safeRead<MemberProfileRecord[]>(MEMBERS_CACHE_KEY);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (m) => m && typeof m.memberId === 'string' && typeof m.displayName === 'string'
  );
}

export function saveCachedMembers(members: MemberProfileRecord[]): void {
  safeWrite(MEMBERS_CACHE_KEY, members.slice(0, 150));
}

export function loadGalleryViewMode(): GalleryViewMode {
  try {
    const raw = window.localStorage.getItem(GALLERY_VIEW_KEY);
    if (raw === 'slider' || raw === 'grid' || raw === 'compact') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'slider';
}

export function saveGalleryViewMode(mode: GalleryViewMode): void {
  try {
    window.localStorage.setItem(GALLERY_VIEW_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}
