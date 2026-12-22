import {useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Download,
  ExternalLink,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AccentColor,
  Bookmark as BookmarkItem,
  BrowserSettings,
  DownloadEntry,
  HistoryEntry,
  SearchEngineId,
  ThemeMode,
} from '../types/browser';
import {
  INTERNAL_PAGES,
  SEARCH_ENGINES,
  WALLPAPER_OPTIONS,
  formatBytes,
  formatRelativeTime,
  getDomainLabel,
  getSafeExternalUrl,
  triggerFileDownload,
} from '../lib/browserUtils';
import {SiteIcon} from './SiteIcon';

/* ---------------- BOOKMARKS PAGE ---------------- */

interface BookmarksPageProps {
  bookmarks: BookmarkItem[];
  onNavigate: (url: string) => void;
  onAddBookmark: (title: string, url: string, folder: string) => void;
  onDeleteBookmark: (id: string) => void;
  onImportBookmarks: (items: BookmarkItem[]) => void;
  onExportBookmarks: () => void;
}

export function BookmarksPage({
  bookmarks,
  onNavigate,
  onAddBookmark,
  onDeleteBookmark,
  onImportBookmarks,
  onExportBookmarks,
}: BookmarksPageProps) {
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [folder, setFolder] = useState('General');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const folders = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const b of bookmarks) set.add(b.folder || 'General');
    return Array.from(set);
  }, [bookmarks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks.filter((b) => {
      if (folderFilter !== 'All' && (b.folder || 'General') !== folderFilter) return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q);
    });
  }, [bookmarks, folderFilter, search]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = url.trim();
    if (!cleaned) return;
    const normalized = cleaned.startsWith('http://') || cleaned.startsWith('https://')
      ? cleaned
      : `https://${cleaned}`;
    if (!getSafeExternalUrl(normalized)) return;
    onAddBookmark(title.trim() || getDomainLabel(normalized), normalized, folder.trim() || 'General');
    setTitle('');
    setUrl('');
    setShowAdd(false);
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        const valid: BookmarkItem[] = parsed
          .filter(
            (item) =>
              item &&
              typeof item.url === 'string' &&
              getSafeExternalUrl(item.url) !== null,
          )
          .map((item, i) => ({
            id: `bm-imp-${Date.now()}-${i}`,
            title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : getDomainLabel(item.url),
            url: item.url,
            folder: typeof item.folder === 'string' && item.folder.trim() ? item.folder.trim() : 'Imported',
            createdAt: Date.now(),
          }));
        onImportBookmarks(valid);
        setImportNotice(`Imported ${valid.length} bookmarks.`);
      } catch {
        setImportNotice('Could not read file. Choose a JSON bookmark export.');
      }
      if (fileRef.current) fileRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-5xl mx-auto px-6 py-9">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div>
            <h1 className="font-display text-[26px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Bookmarks
            </h1>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {bookmarks.length} saved sites
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E222C] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Import
            </button>
            <button
              type="button"
              onClick={onExportBookmarks}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E222C] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="h-9 px-4 rounded-lg accent-bg text-white text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add bookmark
            </button>
          </div>
        </div>

        {importNotice && (
          <p className="mt-4 text-[13px] text-slate-700 dark:text-slate-300">{importNotice}</p>
        )}

        {showAdd && (
          <form
            onSubmit={handleSubmit}
            className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-[#181C24] border border-slate-200 dark:border-[#272C38] grid sm:grid-cols-4 gap-3 items-end"
          >
            <label className="block">
              <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Title
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Site name"
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Address
              </span>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                placeholder="Folder"
                aria-label="Folder"
                className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium shrink-0"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1A1E27] overflow-x-auto browser-scroll">
            {folders.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                className={`px-3 py-1 rounded-md text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  folderFilter === f
                    ? 'bg-white dark:bg-[#272C38] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 h-9 px-3 rounded-lg bg-[#F3F5F8] dark:bg-[#1A1E27] border border-slate-200 dark:border-[#282D3A] w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter bookmarks..."
              aria-label="Filter bookmarks"
              className="flex-1 min-w-0 bg-transparent text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        {/* Bookmarks list */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Bookmark className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <p className="font-display text-[16px] font-semibold text-slate-900 dark:text-slate-100">
              No bookmarks match
            </p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
              Add a favorite website or clear your search filter.
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100 dark:divide-[#1F232F] border-t border-slate-200 dark:border-[#242834]">
            {filtered.map((bm) => (
              <div
                key={bm.id}
                className="group flex items-center justify-between gap-4 py-3 px-2 hover:bg-slate-50 dark:hover:bg-[#171B24] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(bm.url)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <SiteIcon idOrUrl={bm.url} size="sm" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100 truncate">
                      {bm.title}
                    </p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                      {bm.folder || 'General'} · {getDomainLabel(bm.url)}
                    </p>
                  </div>
                </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={getSafeExternalUrl(bm.url) ?? '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open in new window"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#242834]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteBookmark(bm.id)}
                      title="Remove bookmark"
                      aria-label={`Remove ${bm.title}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- HISTORY PAGE ---------------- */

interface HistoryPageProps {
  history: HistoryEntry[];
  onNavigate: (url: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
}

export function HistoryPage({
  history,
  onNavigate,
  onDeleteEntry,
  onClearHistory,
}: HistoryPageProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) => h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q),
    );
  }, [history, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    const todayKey = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    for (const item of filtered) {
      const d = new Date(item.visitedAt);
      const key =
        d.toDateString() === todayKey
          ? 'Today'
          : d.toDateString() === yesterday
            ? 'Yesterday'
            : d.toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric'});
      const existing = map.get(key) ?? [];
      existing.push(item);
      map.set(key, existing);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-4xl mx-auto px-6 py-9">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div>
            <h1 className="font-display text-[26px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              History
            </h1>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {history.length} recent visits stored on this device
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 h-9 px-3 rounded-lg bg-[#F3F5F8] dark:bg-[#1A1E27] border border-slate-200 dark:border-[#282D3A] w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search history..."
                aria-label="Search history"
                className="flex-1 min-w-0 bg-transparent text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={history.length === 0}
              onClick={onClearHistory}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12.5px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 whitespace-nowrap"
            >
              Clear history
            </button>
          </div>
        </div>

        {grouped.length === 0 ? (
          <div className="py-16 text-center">
            <Clock className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <p className="font-display text-[16px] font-semibold text-slate-900 dark:text-slate-100">
              No browsing history yet
            </p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
              Pages you visit in dimitrisandr16 browser will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {grouped.map(([dateLabel, items]) => (
              <section key={dateLabel}>
                <h2 className="font-display text-[13px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {dateLabel}
                </h2>
                <div className="divide-y divide-slate-100 dark:divide-[#1F232F] border-t border-slate-200 dark:border-[#242834]">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-2.5 px-2 hover:bg-slate-50 dark:hover:bg-[#171B24] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate(item.url)}
                        className="flex items-center gap-4 min-w-0 flex-1 text-left"
                      >
                        <span className="text-[12px] font-mono tabular-nums text-slate-400 w-16 shrink-0">
                          {new Date(item.visitedAt).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="text-[13.5px] font-medium text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </span>
                        <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                          {getDomainLabel(item.url)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(item.id)}
                        aria-label={`Delete ${item.title} from history`}
                        className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- DOWNLOADS PAGE ---------------- */

interface DownloadsPageProps {
  downloads: DownloadEntry[];
  onDeleteDownload: (id: string) => void;
  onClearDownloads: () => void;
}

export function DownloadsPage({
  downloads,
  onDeleteDownload,
  onClearDownloads,
}: DownloadsPageProps) {
  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-4xl mx-auto px-6 py-9">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div>
            <h1 className="font-display text-[26px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Downloads
            </h1>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {downloads.length} saved files
            </p>
          </div>
          <button
            type="button"
            disabled={downloads.length === 0}
            onClick={onClearDownloads}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12.5px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 whitespace-nowrap"
          >
            Clear list
          </button>
        </div>

        {downloads.length === 0 ? (
          <div className="py-16 text-center">
            <Download className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <p className="font-display text-[16px] font-semibold text-slate-900 dark:text-slate-100">
              No downloads yet
            </p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
              Articles you save from Reader View and exported bookmarks will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100 dark:divide-[#1F232F] border-t border-slate-200 dark:border-[#242834]">
            {downloads.map((dl) => (
              <div
                key={dl.id}
                className="flex items-center justify-between gap-4 py-3.5 px-2 hover:bg-slate-50 dark:hover:bg-[#171B24] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#1E222D] flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4 accent-text" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100 truncate">
                      {dl.filename}
                    </p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                      {formatBytes(dl.sizeBytes)} · {formatRelativeTime(dl.createdAt)} · {getDomainLabel(dl.sourceUrl)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => triggerFileDownload(dl.filename, dl.content, dl.mimeType)}
                    className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#242834] whitespace-nowrap"
                  >
                    Save again
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDownload(dl.id)}
                    aria-label={`Remove ${dl.filename}`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- SETTINGS PAGE ---------------- */

interface SettingsPageProps {
  settings: BrowserSettings;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onClearAllData: () => void;
}

const ACCENTS: Array<{id: AccentColor; label: string; swatch: string}> = [
  {id: 'cobalt', label: 'Cobalt', swatch: 'bg-[#2563EB]'},
  {id: 'emerald', label: 'Emerald', swatch: 'bg-[#059669]'},
  {id: 'amber', label: 'Amber', swatch: 'bg-[#D97706]'},
  {id: 'rose', label: 'Rose', swatch: 'bg-[#E11D48]'},
  {id: 'slate', label: 'Graphite', swatch: 'bg-[#475569]'},
];

const THEMES: Array<{id: ThemeMode; label: string}> = [
  {id: 'light', label: 'Light'},
  {id: 'dark', label: 'Dark'},
  {id: 'system', label: 'System'},
];

export function SettingsPage({
  settings,
  onUpdateSettings,
  onClearAllData,
}: SettingsPageProps) {
  const [homepageInput, setHomepageInput] = useState(settings.homepage);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleHomepageSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = homepageInput.trim() || INTERNAL_PAGES.newtab;
    onUpdateSettings({homepage: trimmed});
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-3xl mx-auto px-6 py-9">
        <div className="pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 accent-text" />
            <h1 className="font-display text-[26px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Settings
            </h1>
          </div>
          <p className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1">
            Customize appearance, search, and privacy for dimitrisandr16 browser.
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#242834]">
          {/* Appearance */}
          <section className="py-7 space-y-6">
            <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Appearance
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200">Theme</p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Choose light, dark, or match your device.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1A1E27]">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({theme: t.id})}
                    className={`px-3.5 py-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
                      settings.theme === t.id
                        ? 'bg-white dark:bg-[#282D3A] text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200">
                  Accent color
                </p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Used for active tabs, focus rings, and primary buttons.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {ACCENTS.map((a) => {
                  const active = settings.accent === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onUpdateSettings({accent: a.id})}
                      title={a.label}
                      aria-label={`${a.label} accent`}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform ${a.swatch} ${
                        active ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-[#12141A] scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {active && <Check className="w-4 h-4 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200 mb-3">
                New tab background
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {WALLPAPER_OPTIONS.map((wp) => {
                  const active = settings.wallpaper === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdateSettings({wallpaper: wp.id})}
                      className={`rounded-xl overflow-hidden border text-left transition-colors ${
                        active
                          ? 'border-[var(--browser-accent)] ring-2 ring-[var(--browser-accent-soft)]'
                          : 'border-slate-200 dark:border-[#2A2F3B] hover:border-slate-400'
                      }`}
                    >
                      <div className="h-16 bg-gradient-to-br from-slate-200 to-slate-100 dark:from-[#1B1F28] dark:to-[#111318]">
                        {wp.src && (
                          <img
                            src={wp.src}
                            alt={wp.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <span className="block px-2.5 py-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-200 truncate">
                        {wp.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200">
                  Show bookmarks bar
                </p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Keep your saved links pinned below the address bar.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showBookmarksBar}
                onClick={() => onUpdateSettings({showBookmarksBar: !settings.showBookmarksBar})}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                  settings.showBookmarksBar ? 'accent-bg' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    settings.showBookmarksBar ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200">
                  Compact tab bar
                </p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Reduce tab height to maximize page space.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.compactTabs}
                onClick={() => onUpdateSettings({compactTabs: !settings.compactTabs})}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                  settings.compactTabs ? 'accent-bg' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    settings.compactTabs ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Search & Startup */}
          <section className="py-7 space-y-6">
            <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Search and startup
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200">
                  Default search engine
                </p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Used for external web search links and the New Tab search box.
                </p>
              </div>
              <select
                value={settings.searchEngine}
                onChange={(e) =>
                  onUpdateSettings({searchEngine: e.target.value as SearchEngineId})
                }
                aria-label="Default search engine"
                className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#1A1E27] border border-slate-200 dark:border-[#2C313E] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              >
                {(Object.keys(SEARCH_ENGINES) as SearchEngineId[]).map((id) => (
                  <option key={id} value={id}>
                    {SEARCH_ENGINES[id].label}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleHomepageSave} className="space-y-2">
              <label className="block text-[14px] font-medium text-slate-800 dark:text-slate-200">
                Home button destination
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={homepageInput}
                  onChange={(e) => setHomepageInput(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#1A1E27] border border-slate-200 dark:border-[#2C313E] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium whitespace-nowrap"
                >
                  {savedFlag ? 'Saved' : 'Save'}
                </button>
              </div>
            </form>
          </section>

          {/* Privacy & Data */}
          <section className="py-7 space-y-4">
            <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Privacy and local data
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-slate-800 dark:text-slate-200">
                  Clear browsing data
                </p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Remove saved history, downloads, and reset shortcuts on this device.
                </p>
              </div>
              <button
                type="button"
                onClick={onClearAllData}
                className="h-9 px-4 rounded-lg border border-rose-200 dark:border-rose-900/60 text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap"
              >
                Clear data
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
