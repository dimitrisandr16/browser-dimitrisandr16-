import type {
  Bookmark,
  BrowserProfile,
  BrowserSettings,
  DownloadEntry,
  HistoryEntry,
  SearchEngineId,
  Shortcut,
  WallpaperId,
} from '../types/browser';

export const INTERNAL_PREFIX = 'dimitris://';

export const INTERNAL_PAGES = {
  newtab: 'dimitris://newtab',
  google: 'dimitris://google',
  googleApps: 'dimitris://google-apps',
  youtube: 'dimitris://youtube',
  maps: 'dimitris://maps',
  news: 'dimitris://news',
  mail: 'dimitris://mail',
  bookmarks: 'dimitris://bookmarks',
  history: 'dimitris://history',
  downloads: 'dimitris://downloads',
  settings: 'dimitris://settings',
  admin: 'dimitris://admin',
} as const;

export const WALLPAPER_OPTIONS: Array<{
  id: WallpaperId;
  label: string;
  src: string | null;
  darkTextSafe: boolean;
}> = [
  {
    id: 'aegean',
    label: 'Aegean Dusk',
    src: '/src/assets/images/wallpaper_aegean_horizon_1797951502184.jpg',
    darkTextSafe: false,
  },
  {
    id: 'alpine',
    label: 'Alpine Mist',
    src: '/src/assets/images/wallpaper_alpine_ridge_1797951503901.jpg',
    darkTextSafe: true,
  },
  {
    id: 'glass',
    label: 'Architectural Light',
    src: '/src/assets/images/wallpaper_modern_glass_1797951502828.jpg',
    darkTextSafe: false,
  },
  {
    id: 'none',
    label: 'Minimal Canvas',
    src: null,
    darkTextSafe: true,
  },
];

export const SEARCH_ENGINES: Record<
  SearchEngineId,
  {label: string; shortLabel: string; externalTemplate: string}
> = {
  duckduckgo: {
    label: 'DuckDuckGo',
    shortLabel: 'DDG',
    externalTemplate: 'https://duckduckgo.com/?q=%s',
  },
  wikipedia: {
    label: 'Wikipedia',
    shortLabel: 'Wiki',
    externalTemplate: 'https://en.wikipedia.org/wiki/Special:Search?search=%s',
  },
  google: {
    label: 'Google',
    shortLabel: 'Google',
    externalTemplate: 'https://www.google.com/search?q=%s',
  },
  bing: {
    label: 'Bing',
    shortLabel: 'Bing',
    externalTemplate: 'https://www.bing.com/search?q=%s',
  },
};

export const DEFAULT_SETTINGS: BrowserSettings = {
  theme: 'light',
  accent: 'cobalt',
  wallpaper: 'aegean',
  searchEngine: 'google',
  showBookmarksBar: true,
  compactTabs: false,
  homepage: INTERNAL_PAGES.newtab,
  readerFontSize: 17,
  readerSerif: false,
};

export const DEFAULT_BOOKMARKS: Bookmark[] = [
  {
    id: 'bm-google',
    title: 'Google',
    url: INTERNAL_PAGES.google,
    folder: 'Google',
    createdAt: Date.now() - 86400000 * 6,
  },
  {
    id: 'bm-youtube',
    title: 'YouTube',
    url: INTERNAL_PAGES.youtube,
    folder: 'YouTube',
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'bm-maps',
    title: 'Google Maps',
    url: INTERNAL_PAGES.maps,
    folder: 'Google',
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    id: 'bm-news',
    title: 'Google News',
    url: INTERNAL_PAGES.news,
    folder: 'Google',
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'bm-all-google',
    title: 'All Google Sites',
    url: INTERNAL_PAGES.googleApps,
    folder: 'Google',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'bm-wiki',
    title: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Main_Page',
    folder: 'Reference',
    createdAt: Date.now() - 86400000,
  },
];

export const DEFAULT_SHORTCUTS: Shortcut[] = [
  {id: 'sc-google', title: 'Google', url: INTERNAL_PAGES.google},
  {id: 'sc-youtube', title: 'YouTube', url: INTERNAL_PAGES.youtube},
  {id: 'sc-gmail', title: 'Gmail', url: 'https://mail.google.com'},
  {id: 'sc-hotmail', title: 'Hotmail', url: 'https://outlook.live.com/mail/'},
  {id: 'sc-maps', title: 'Maps', url: INTERNAL_PAGES.maps},
  {id: 'sc-apps', title: 'All Sites', url: INTERNAL_PAGES.googleApps},
];

export const DEFAULT_PROFILES: BrowserProfile[] = [
  {
    id: 'profile-main',
    name: 'dimitrisandr16',
    email: 'dimitris.andritsos16@hotmail.com',
    color: '#0078D4',
  },
];

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isInternalUrl(url: string): boolean {
  return url.toLowerCase().startsWith(INTERNAL_PREFIX);
}

export function isSearchUrl(url: string): boolean {
  return url.toLowerCase().startsWith('dimitris://search');
}

export function getSearchQueryFromUrl(url: string): string {
  try {
    const qIndex = url.indexOf('?');
    if (qIndex === -1) return '';
    const params = new URLSearchParams(url.slice(qIndex + 1));
    return params.get('q') || '';
  } catch {
    return '';
  }
}

export function buildSearchUrl(query: string): string {
  return `dimitris://search?q=${encodeURIComponent(query.trim())}`;
}

export function getSafeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isYouTubeInternalUrl(url: string): boolean {
  return url.toLowerCase().startsWith(INTERNAL_PAGES.youtube);
}

export function isMapsInternalUrl(url: string): boolean {
  return url.toLowerCase().startsWith(INTERNAL_PAGES.maps);
}

export function getQueryParam(url: string, key: string): string {
  try {
    const qIndex = url.indexOf('?');
    if (qIndex === -1) return '';
    const params = new URLSearchParams(url.slice(qIndex + 1));
    return params.get(key) || '';
  } catch {
    return '';
  }
}

function routeGoogleUrlIfApplicable(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathLower = parsed.pathname.toLowerCase();

    // YouTube direct routing (watch, youtu.be, results, music, homepage)
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
        return `${INTERNAL_PAGES.youtube}?v=${id}`;
      }
      return INTERNAL_PAGES.youtube;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (pathLower.startsWith('/shorts/')) {
        const shortId = parsed.pathname.split('/')[2] || '';
        if (/^[a-zA-Z0-9_-]{11}$/.test(shortId)) {
          return `${INTERNAL_PAGES.youtube}?tab=shorts&v=${shortId}`;
        }
        return `${INTERNAL_PAGES.youtube}?tab=shorts`;
      }
      if (pathLower === '/shorts') {
        return `${INTERNAL_PAGES.youtube}?tab=shorts`;
      }
      if (pathLower.startsWith('/live/')) {
        const liveId = parsed.pathname.split('/')[2] || '';
        if (/^[a-zA-Z0-9_-]{11}$/.test(liveId)) {
          return `${INTERNAL_PAGES.youtube}?tab=live&v=${liveId}`;
        }
        return `${INTERNAL_PAGES.youtube}?tab=live`;
      }
      if (pathLower === '/live') {
        return `${INTERNAL_PAGES.youtube}?tab=live`;
      }
      if (pathLower === '/watch') {
        const v = parsed.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
          return `${INTERNAL_PAGES.youtube}?v=${v}`;
        }
      }
      if (pathLower === '/results') {
        const sq = parsed.searchParams.get('search_query');
        if (sq && sq.trim()) {
          return `${INTERNAL_PAGES.youtube}?q=${encodeURIComponent(sq.trim())}`;
        }
      }
      if (pathLower === '/' || pathLower === '' || pathLower.startsWith('/feed')) {
        return INTERNAL_PAGES.youtube;
      }
      return INTERNAL_PAGES.youtube;
    }

    if (host === 'music.youtube.com') {
      return `${INTERNAL_PAGES.youtube}?q=${encodeURIComponent('official music video')}`;
    }

    // Google Maps
    if (host === 'maps.google.com') {
      const q = parsed.searchParams.get('q');
      return q ? `${INTERNAL_PAGES.maps}?q=${encodeURIComponent(q)}` : INTERNAL_PAGES.maps;
    }

    // Google News
    if (host === 'news.google.com') {
      return INTERNAL_PAGES.news;
    }

    // Gmail & Hotmail / Outlook
    if (
      host === 'gmail.com' ||
      host === 'mail.google.com' ||
      host === 'hotmail.com' ||
      host === 'outlook.com' ||
      host === 'outlook.live.com' ||
      host === 'live.com'
    ) {
      return INTERNAL_PAGES.mail;
    }

    // Main Google domains
    if (host === 'google.com' || /^google\.[a-z]{2,3}(?:\.[a-z]{2})?$/.test(host)) {
      if (pathLower === '/search') {
        const q = parsed.searchParams.get('q');
        if (q && q.trim()) return buildSearchUrl(q);
      }
      if (pathLower.startsWith('/maps')) {
        const q = parsed.searchParams.get('q');
        return q ? `${INTERNAL_PAGES.maps}?q=${encodeURIComponent(q)}` : INTERNAL_PAGES.maps;
      }
      if (pathLower === '/' || pathLower === '') {
        return INTERNAL_PAGES.google;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function resolveOmniboxInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return INTERNAL_PAGES.newtab;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith(INTERNAL_PREFIX)) {
    if (
      lower === INTERNAL_PAGES.newtab ||
      lower === INTERNAL_PAGES.google ||
      lower === INTERNAL_PAGES.googleApps ||
      lower === INTERNAL_PAGES.news ||
      lower === INTERNAL_PAGES.mail ||
      lower === INTERNAL_PAGES.bookmarks ||
      lower === INTERNAL_PAGES.history ||
      lower === INTERNAL_PAGES.downloads ||
      lower === INTERNAL_PAGES.settings ||
      lower === INTERNAL_PAGES.admin ||
      lower.startsWith('dimitris://search') ||
      lower.startsWith(INTERNAL_PAGES.youtube) ||
      lower.startsWith(INTERNAL_PAGES.maps)
    ) {
      return trimmed;
    }
    return INTERNAL_PAGES.newtab;
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    const safe = getSafeExternalUrl(trimmed);
    if (!safe) return buildSearchUrl(trimmed);
    return routeGoogleUrlIfApplicable(safe) ?? safe;
  }

  // Block dangerous schemes like javascript:, data:, vbscript:, file:
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^localhost:\d+/i.test(trimmed)) {
    return buildSearchUrl(trimmed);
  }

  // Looks like a domain name (no spaces, has dot + TLD >= 2 chars)
  const domainPattern = /^(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:[/:?#].*)?$/;
  if (!/\s/.test(trimmed) && domainPattern.test(trimmed)) {
    const candidate = `https://${trimmed}`;
    return routeGoogleUrlIfApplicable(candidate) ?? candidate;
  }

  return buildSearchUrl(trimmed);
}

export function getDomainLabel(url: string): string {
  if (isInternalUrl(url)) {
    const lower = url.toLowerCase();
    if (lower === INTERNAL_PAGES.google) return 'Google';
    if (lower === INTERNAL_PAGES.googleApps) return 'Google & YouTube Sites';
    if (lower.startsWith(INTERNAL_PAGES.youtube)) return 'YouTube';
    if (lower.startsWith(INTERNAL_PAGES.maps)) return 'Google Maps';
    if (lower === INTERNAL_PAGES.news) return 'Google News';
    if (lower === INTERNAL_PAGES.mail) return 'Accounts & Mail';
    if (lower === INTERNAL_PAGES.admin) return 'Admin Panel';
    if (isSearchUrl(url)) return 'Google Search';
    return 'dimitrisandr16';
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getDefaultTitleForUrl(url: string): string {
  const lower = url.toLowerCase();
  if (lower === INTERNAL_PAGES.newtab) return 'New Tab';
  if (lower === INTERNAL_PAGES.google) return 'Google';
  if (lower === INTERNAL_PAGES.googleApps) return 'Google & YouTube Sites';
  if (lower.startsWith(INTERNAL_PAGES.youtube)) {
    const q = getQueryParam(url, 'q');
    return q ? `${q} — YouTube` : 'YouTube';
  }
  if (lower.startsWith(INTERNAL_PAGES.maps)) {
    const q = getQueryParam(url, 'q');
    return q ? `${q} — Google Maps` : 'Google Maps';
  }
  if (lower === INTERNAL_PAGES.news) return 'Google News';
  if (lower === INTERNAL_PAGES.mail) return 'Accounts & Mail';
  if (lower === INTERNAL_PAGES.bookmarks) return 'Bookmarks';
  if (lower === INTERNAL_PAGES.history) return 'History';
  if (lower === INTERNAL_PAGES.downloads) return 'Downloads';
  if (lower === INTERNAL_PAGES.settings) return 'Settings';
  if (lower === INTERNAL_PAGES.admin) return 'Admin Panel';
  if (isSearchUrl(url)) {
    const q = getSearchQueryFromUrl(url);
    return q ? `${q} — Google Search` : 'Google Search';
  }
  return getDomainLabel(url);
}

export function isDomainBlocked(url: string, blockedDomains: string[]): string | null {
  if (!blockedDomains.length || isInternalUrl(url)) return null;
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    for (const raw of blockedDomains) {
      const rule = raw.trim().toLowerCase().replace(/^www\./, '');
      if (!rule) continue;
      if (host === rule || host.endsWith(`.${rule}`)) {
        return rule;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

const MONOGRAM_COLORS = [
  'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
  'bg-blue-700 text-white',
  'bg-emerald-700 text-white',
  'bg-amber-700 text-white',
  'bg-rose-700 text-white',
  'bg-indigo-700 text-white',
  'bg-cyan-700 text-white',
  'bg-stone-700 text-white',
];

export function getMonogramStyle(seed: string): {letter: string; className: string} {
  const clean = seed.replace(/^www\./, '').trim();
  const letter = (clean[0] || 'D').toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return {
    letter,
    className: MONOGRAM_COLORS[hash % MONOGRAM_COLORS.length],
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], {type: mimeType});
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

const STORAGE_KEYS = {
  settings: 'dimitrisandr16.settings.v1',
  bookmarks: 'dimitrisandr16.bookmarks.v1',
  shortcuts: 'dimitrisandr16.shortcuts.v1',
  history: 'dimitrisandr16.history.v1',
  downloads: 'dimitrisandr16.downloads.v1',
} as const;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): BrowserSettings {
  const saved = safeReadJson<Partial<BrowserSettings>>(STORAGE_KEYS.settings, {});
  return {...DEFAULT_SETTINGS, ...saved};
}

export function saveSettings(settings: BrowserSettings): void {
  safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function loadBookmarks(): Bookmark[] {
  const saved = safeReadJson<Bookmark[] | null>(STORAGE_KEYS.bookmarks, null);
  return Array.isArray(saved) ? saved : DEFAULT_BOOKMARKS;
}

export function saveBookmarks(bookmarks: Bookmark[]): void {
  safeWriteJson(STORAGE_KEYS.bookmarks, bookmarks);
}

export function loadShortcuts(): Shortcut[] {
  const saved = safeReadJson<Shortcut[] | null>(STORAGE_KEYS.shortcuts, null);
  return Array.isArray(saved) ? saved : DEFAULT_SHORTCUTS;
}

export function saveShortcuts(shortcuts: Shortcut[]): void {
  safeWriteJson(STORAGE_KEYS.shortcuts, shortcuts);
}

export function loadHistory(): HistoryEntry[] {
  const saved = safeReadJson<HistoryEntry[]>(STORAGE_KEYS.history, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveHistory(history: HistoryEntry[]): void {
  safeWriteJson(STORAGE_KEYS.history, history.slice(0, 300));
}

export function loadDownloads(): DownloadEntry[] {
  const saved = safeReadJson<DownloadEntry[]>(STORAGE_KEYS.downloads, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveDownloads(downloads: DownloadEntry[]): void {
  safeWriteJson(STORAGE_KEYS.downloads, downloads.slice(0, 50));
}

const PROFILES_KEY = 'dimitrisandr16.profiles.v1';
const ACTIVE_PROFILE_KEY = 'dimitrisandr16.activeProfile.v1';

export function loadProfiles(): BrowserProfile[] {
  const saved = safeReadJson<BrowserProfile[] | null>(PROFILES_KEY, null);
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_PROFILES;
  return saved.map((p) =>
    p.id === 'profile-main' && p.name.trim().toLowerCase() === 'dimitrisandr16' && !p.email
      ? {...p, email: 'dimitris.andritsos16@hotmail.com'}
      : p,
  );
}

export function saveProfiles(profiles: BrowserProfile[]): void {
  safeWriteJson(PROFILES_KEY, profiles);
}

export function loadActiveProfileId(): string {
  try {
    return window.localStorage.getItem(ACTIVE_PROFILE_KEY) || DEFAULT_PROFILES[0].id;
  } catch {
    return DEFAULT_PROFILES[0].id;
  }
}

export function saveActiveProfileId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_PROFILE_KEY, id);
  } catch {
    // ignore
  }
}

export const ADMIN_USERNAME = 'dimitrisandr16';
export const ADMIN_EMAIL = 'dimitris.andritsos16@hotmail.com';

export function normalizeAccountIdentifier(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^mailto:/, '')
    .replace(/^@+/, '')
    .trim();
}

export function isProtectedAdminIdentifier(raw: string): boolean {
  const normalized = normalizeAccountIdentifier(raw);
  return (
    normalized === ADMIN_USERNAME ||
    normalized === ADMIN_EMAIL ||
    normalized === 'profile-main'
  );
}

