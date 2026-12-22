export type ThemeMode = 'light' | 'dark' | 'system';

export interface BrowserProfile {
  id: string;
  name: string;
  email: string;
  color: string;
  avatarUrl?: string;
}

export type AccentColor = 'cobalt' | 'emerald' | 'amber' | 'rose' | 'slate';

export type WallpaperId = 'aegean' | 'alpine' | 'glass' | 'none';

export type SearchEngineId = 'duckduckgo' | 'wikipedia' | 'google' | 'bing';

export type ViewMode = 'live' | 'reader';

export interface BrowserTab {
  id: string;
  url: string;
  title: string;
  pinned: boolean;
  history: string[];
  historyIndex: number;
  loading: boolean;
  viewMode: ViewMode;
  zoom: number;
  reloadKey: number;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

export interface Shortcut {
  id: string;
  title: string;
  url: string;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface DownloadEntry {
  id: string;
  filename: string;
  sourceUrl: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  content: string;
}

export interface BrowserSettings {
  theme: ThemeMode;
  accent: AccentColor;
  wallpaper: WallpaperId;
  searchEngine: SearchEngineId;
  showBookmarksBar: boolean;
  compactTabs: boolean;
  homepage: string;
  readerFontSize: number;
  readerSerif: boolean;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface ReaderBlock {
  type: 'heading' | 'paragraph' | 'quote' | 'list';
  level?: number;
  text: string;
}

export interface ReaderLink {
  label: string;
  url: string;
}

export interface ReaderPayload {
  url: string;
  siteName: string;
  title: string;
  description: string;
  byline: string;
  blocks: ReaderBlock[];
  links: ReaderLink[];
}

export type AnnouncementSeverity = 'info' | 'warning' | 'urgent';

export interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  active: boolean;
  createdAt: number;
}

export interface BannedAccount {
  id: string;
  identifier: string;
  reason: string;
  bannedAt: number;
}

export interface BrowserPolicy {
  announcement: string;
  allowExternalSites: boolean;
  allowReaderMode: boolean;
  allowGoogleHub: boolean;
  defaultSearchEngine: SearchEngineId;
  blockedDomains: string[];
  bannedAccounts: BannedAccount[];
  announcements: AdminAnnouncement[];
  updatedAt: number;
}

export interface AdminStatus {
  needsSetup: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  username: string | null;
  expiresAt: number | null;
}

export interface AdminAuditEntry {
  id: string;
  action: string;
  detail: string;
  timestamp: number;
  outcome: 'ok' | 'blocked';
}

export interface AdminOverview {
  username: string;
  adminEmail: string;
  envConfigured: boolean;
  expiresAt: number | null;
  uptimeSeconds: number;
  activeSessions: number;
  services: {
    googleSearchConfigured: boolean;
  };
  counters: {
    searches: number;
    youtubeSearches: number;
    newsLoads: number;
    readerLoads: number;
  };
  policy: BrowserPolicy;
  auditLog: AdminAuditEntry[];
}

