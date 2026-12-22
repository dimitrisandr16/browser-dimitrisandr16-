import {useEffect, useState, type FormEvent} from 'react';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Image as ImageIcon,
  Mail,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type {BrowserSettings, Shortcut, WallpaperId} from '../types/browser';
import {
  INTERNAL_PAGES,
  SEARCH_ENGINES,
  WALLPAPER_OPTIONS,
  getDomainLabel,
  resolveOmniboxInput,
} from '../lib/browserUtils';
import {BrowserLogo} from './BrowserLogo';
import {SiteIcon} from './SiteIcon';

interface NewTabPageProps {
  settings: BrowserSettings;
  shortcuts: Shortcut[];
  onNavigate: (url: string) => void;
  onAddShortcut: (title: string, url: string) => void;
  onRemoveShortcut: (id: string) => void;
  onChangeWallpaper: (wallpaper: WallpaperId) => void;
}

export function NewTabPage({
  settings,
  shortcuts,
  onNavigate,
  onAddShortcut,
  onRemoveShortcut,
  onChangeWallpaper,
}: NewTabPageProps) {
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showWallpaperPicker, setShowWallpaperPicker] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setWallpaperFailed(false);
  }, [settings.wallpaper]);

  const activeWallpaper =
    WALLPAPER_OPTIONS.find((w) => w.id === settings.wallpaper) ?? WALLPAPER_OPTIONS[0];
  const hasPhoto = Boolean(activeWallpaper.src && !wallpaperFailed);
  const useLightHeroText = hasPhoto && !activeWallpaper.darkTextSafe;

  const timeString = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateString = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(resolveOmniboxInput(query));
  };

  const handleShortcutSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedUrl = newUrl.trim();
    if (!cleanedUrl) return;
    const finalUrl = cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://')
      ? cleanedUrl
      : `https://${cleanedUrl}`;
    const title = newTitle.trim() || getDomainLabel(finalUrl);
    onAddShortcut(title, finalUrl);
    setNewTitle('');
    setNewUrl('');
    setShowAddModal(false);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F4F6F9] dark:bg-[#0F1116]">
      {/* Wallpaper background */}
      {hasPhoto && activeWallpaper.src && (
        <>
          <img
            src={activeWallpaper.src}
            alt={activeWallpaper.label}
            referrerPolicy="no-referrer"
            onError={() => setWallpaperFailed(true)}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none ${
              activeWallpaper.darkTextSafe
                ? 'bg-gradient-to-b from-white/55 via-white/35 to-white/75 dark:from-[#0F1116]/75 dark:via-[#0F1116]/60 dark:to-[#0F1116]/85'
                : 'bg-gradient-to-b from-slate-950/45 via-slate-950/25 to-slate-950/60'
            }`}
          />
        </>
      )}

      {/* Content */}
      <div className="relative z-10 h-full overflow-y-auto flex flex-col justify-between px-6 py-10">
        {/* Top subtle quick actions */}
        <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
          <div
            className={`flex items-center gap-2 ${
              useLightHeroText ? 'text-white/95' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            <BrowserLogo className="w-5 h-5" />
            <span className="font-display text-[14px] font-semibold tracking-tight">
              dimitrisandr16 browser
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate(INTERNAL_PAGES.mail)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                useLightHeroText
                  ? 'text-white/90 hover:bg-white/15'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Mail
            </button>
            <button
              type="button"
              onClick={() => onNavigate(INTERNAL_PAGES.bookmarks)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                useLightHeroText
                  ? 'text-white/90 hover:bg-white/15'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Bookmarks
            </button>
            <button
              type="button"
              onClick={() => onNavigate(INTERNAL_PAGES.history)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                useLightHeroText
                  ? 'text-white/90 hover:bg-white/15'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              History
            </button>
            <button
              type="button"
              onClick={() => onNavigate(INTERNAL_PAGES.settings)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                useLightHeroText
                  ? 'text-white/90 hover:bg-white/15'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Settings
            </button>
          </div>
        </div>

        {/* Center hero clock + search + speed dial */}
        <div className="w-full max-w-2xl mx-auto my-auto py-12 flex flex-col items-center">
          <div className="text-center mb-8">
            <h1
              className={`font-display text-[clamp(3rem,6vw,4.5rem)] font-semibold tracking-tight leading-none tabular-nums ${
                useLightHeroText ? 'text-white' : 'text-slate-900 dark:text-white'
              }`}
            >
              {timeString}
            </h1>
            <p
              className={`mt-2.5 text-[14px] font-medium ${
                useLightHeroText ? 'text-white/85' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {dateString}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full mb-10">
            <div className="flex items-center gap-3 h-[54px] pl-5 pr-2 rounded-2xl bg-white/95 dark:bg-[#171A21]/95 border border-slate-200/80 dark:border-white/10 shadow-[0_14px_40px_rgba(15,23,42,0.16)] backdrop-blur-md focus-within:border-[var(--browser-accent)] transition-colors">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search with ${SEARCH_ENGINES[settings.searchEngine].label} or enter address`}
                aria-label="Search the web or enter an address"
                className="flex-1 min-w-0 bg-transparent text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Go"
                className="h-9 px-4 rounded-xl accent-bg text-white text-[13px] font-medium flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
              >
                Search
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* Speed Dial grid */}
          <div className="w-full grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {shortcuts.map((sc) => (
              <div key={sc.id} className="group relative flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => onNavigate(sc.url)}
                  title={sc.url}
                  className={`w-full flex flex-col items-center gap-2 p-3 rounded-xl transition-colors ${
                    useLightHeroText
                      ? 'hover:bg-white/15 text-white'
                      : 'hover:bg-white/75 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <SiteIcon
                    idOrUrl={sc.url}
                    size="lg"
                    className="shadow-sm transition-transform duration-150 group-hover:-translate-y-0.5"
                  />
                  <span className="text-[12px] font-medium truncate max-w-full leading-tight">
                    {sc.title}
                  </span>
                </button>
                  <button
                    type="button"
                    onClick={() => onRemoveShortcut(sc.id)}
                    aria-label={`Remove ${sc.title}`}
                    title="Remove shortcut"
                    className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600 transition-all"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
            ))}

            {shortcuts.length < 13 && (
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className={`w-full flex flex-col items-center gap-2 p-3 rounded-xl transition-colors ${
                    useLightHeroText
                      ? 'hover:bg-white/15 text-white/90'
                      : 'hover:bg-white/75 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center border border-dashed ${
                      useLightHeroText
                        ? 'border-white/50 bg-white/10'
                        : 'border-slate-400/70 bg-white/50 dark:bg-white/5'
                    }`}
                  >
                    <Plus className="w-5 h-5" />
                  </span>
                  <span className="text-[12px] font-medium whitespace-nowrap">Add site</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom wallpaper switcher */}
        <div className="relative flex items-center justify-end max-w-6xl w-full mx-auto">
          <button
            type="button"
            onClick={() => setShowWallpaperPicker((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
              useLightHeroText
                ? 'bg-black/30 text-white/90 hover:bg-black/45 backdrop-blur-sm'
                : 'bg-white/75 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15 border border-slate-200/70 dark:border-white/10'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Wallpaper
          </button>

          {showWallpaperPicker && (
            <div className="absolute right-0 bottom-11 w-72 p-3.5 rounded-2xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-xl">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-100">
                  Background
                </span>
                <button
                  type="button"
                  onClick={() => setShowWallpaperPicker(false)}
                  aria-label="Close wallpaper picker"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {WALLPAPER_OPTIONS.map((wp) => {
                  const active = wp.id === settings.wallpaper;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onChangeWallpaper(wp.id)}
                      className={`group relative rounded-lg overflow-hidden border text-left transition-colors ${
                        active
                          ? 'border-[var(--browser-accent)] ring-2 ring-[var(--browser-accent-soft)]'
                          : 'border-slate-200 dark:border-[#2D3340] hover:border-slate-400'
                      }`}
                    >
                      <div className="h-14 w-full bg-gradient-to-br from-slate-200 to-slate-100 dark:from-[#1B1F28] dark:to-[#111318]">
                        {wp.src && (
                          <img
                            src={wp.src}
                            alt={wp.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <span className="block px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">
                        {wp.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Shortcut Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleShortcutSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm p-5 rounded-2xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-[16px] font-semibold text-slate-900 dark:text-slate-100">
                Add shortcut
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-[#262B37]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block mb-3">
              <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Name
              </span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Wikipedia"
                className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#12151C] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
            </label>
            <label className="block mb-5">
              <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Web address
              </span>
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://example.com"
                required
                className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#12151C] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
            </label>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#262B37]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-[13px] font-medium text-white accent-bg"
              >
                Add
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
