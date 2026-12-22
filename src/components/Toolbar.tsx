import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  Globe,
  History,
  Home,
  Lock,
  Mail,
  Minus,
  Moon,
  MoreVertical,
  Plus,
  Printer,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Sun,
  Unlock,
  X,
} from 'lucide-react';
import type {
  Bookmark as BookmarkItem,
  BrowserProfile,
  BrowserTab,
  HistoryEntry,
  ThemeMode,
} from '../types/browser';
import {
  INTERNAL_PAGES,
  getDomainLabel,
  getSafeExternalUrl,
  isInternalUrl,
  isSearchUrl,
} from '../lib/browserUtils';
import {ProfileAvatar} from './ProfileAvatar';

interface ToolbarProps {
  activeTab: BrowserTab;
  omniboxRef: RefObject<HTMLInputElement | null>;
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  downloadsCount: number;
  isBookmarked: boolean;
  effectiveDark: boolean;
  themeMode: ThemeMode;
  activeProfile: BrowserProfile;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onStop: () => void;
  onHome: () => void;
  onNavigate: (input: string) => void;
  onToggleBookmark: () => void;
  onToggleReaderMode: () => void;
  onZoomChange: (zoom: number) => void;
  onOpenInternal: (url: string) => void;
  onNewTab: () => void;
  onToggleTheme: () => void;
  onOpenAccounts: () => void;
}

interface Suggestion {
  id: string;
  label: string;
  subtitle: string;
  value: string;
  kind: 'search' | 'url' | 'bookmark' | 'history' | 'internal';
}

export function Toolbar({
  activeTab,
  omniboxRef,
  bookmarks,
  history,
  downloadsCount,
  isBookmarked,
  effectiveDark,
  activeProfile,
  onBack,
  onForward,
  onReload,
  onStop,
  onHome,
  onNavigate,
  onToggleBookmark,
  onToggleReaderMode,
  onZoomChange,
  onOpenInternal,
  onNewTab,
  onToggleTheme,
  onOpenAccounts,
}: ToolbarProps) {
  const [addressInput, setAddressInput] = useState(
    activeTab.url === INTERNAL_PAGES.newtab ? '' : activeTab.url,
  );
  const [focused, setFocused] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [showSiteInfo, setShowSiteInfo] = useState(false);
  const [showZoomMenu, setShowZoomMenu] = useState(false);
  const [showOverflow, setShowOverflow] = useState(false);

  const siteInfoRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const overflowRef = useRef<HTMLDivElement>(null);
  const omniboxWrapRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!focused) {
      setAddressInput(activeTab.url === INTERNAL_PAGES.newtab ? '' : activeTab.url);
    }
  }, [activeTab.id, activeTab.url, focused]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (siteInfoRef.current && !siteInfoRef.current.contains(target)) setShowSiteInfo(false);
      if (zoomRef.current && !zoomRef.current.contains(target)) setShowZoomMenu(false);
      if (overflowRef.current && !overflowRef.current.contains(target)) setShowOverflow(false);
      if (omniboxWrapRef.current && !omniboxWrapRef.current.contains(target)) setFocused(false);
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const external = !isInternalUrl(activeTab.url);
  const isHttps = activeTab.url.toLowerCase().startsWith('https://');
  const canBookmark = activeTab.url !== INTERNAL_PAGES.newtab && !isSearchUrl(activeTab.url);

  const suggestions = useMemo<Suggestion[]>(() => {
    const q = addressInput.trim().toLowerCase();
    const list: Suggestion[] = [];

    if (!q) {
      for (const bm of bookmarks.slice(0, 4)) {
        list.push({
          id: `bm-${bm.id}`,
          label: bm.title,
          subtitle: getDomainLabel(bm.url),
          value: bm.url,
          kind: 'bookmark',
        });
      }
      const quickInternal: Array<{label: string; url: string}> = [
        {label: 'Google Search', url: INTERNAL_PAGES.google},
        {label: 'YouTube', url: INTERNAL_PAGES.youtube},
        {label: 'Accounts & Mail (Gmail / Hotmail)', url: INTERNAL_PAGES.mail},
        {label: 'Google Maps', url: INTERNAL_PAGES.maps},
        {label: 'Google News', url: INTERNAL_PAGES.news},
        {label: 'All Google & YouTube Sites', url: INTERNAL_PAGES.googleApps},
        {label: 'Bookmarks Manager', url: INTERNAL_PAGES.bookmarks},
        {label: 'Browsing History', url: INTERNAL_PAGES.history},
        {label: 'Downloads', url: INTERNAL_PAGES.downloads},
        {label: 'Browser Settings', url: INTERNAL_PAGES.settings},
      ];
      for (const item of quickInternal) {
        list.push({
          id: `int-${item.url}`,
          label: item.label,
          subtitle: item.url,
          value: item.url,
          kind: 'internal',
        });
      }
      return list;
    }

    const looksLikeDomain = !/\s/.test(q) && /^(?:[a-z0-9-]+\.)+[a-z]{2,}/i.test(q);
    if (q.startsWith('http://') || q.startsWith('https://') || looksLikeDomain) {
      const normalized = q.startsWith('http') ? addressInput.trim() : `https://${addressInput.trim()}`;
      list.push({
        id: 'direct-url',
        label: normalized,
        subtitle: 'Open website',
        value: normalized,
        kind: 'url',
      });
    } else {
      list.push({
        id: 'search-query',
        label: addressInput.trim(),
        subtitle: 'Search the web',
        value: addressInput.trim(),
        kind: 'search',
      });
    }

    for (const bm of bookmarks) {
      if (bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q)) {
        list.push({
          id: `bm-${bm.id}`,
          label: bm.title,
          subtitle: bm.url,
          value: bm.url,
          kind: 'bookmark',
        });
      }
      if (list.length >= 6) break;
    }

    const seen = new Set(list.map((s) => s.value));
    for (const h of history) {
      if (seen.has(h.url)) continue;
      if (h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)) {
        seen.add(h.url);
        list.push({
          id: `h-${h.id}`,
          label: h.title,
          subtitle: h.url,
          value: h.url,
          kind: 'history',
        });
      }
      if (list.length >= 8) break;
    }

    return list;
  }, [addressInput, bookmarks, history]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [suggestions.length, addressInput]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const chosen = suggestions[highlightedIdx];
    const target = focused && chosen && highlightedIdx > 0 ? chosen.value : addressInput;
    if (!target.trim()) return;
    onNavigate(target);
    setFocused(false);
    omniboxRef.current?.blur();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % Math.max(1, suggestions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + Math.max(1, suggestions.length)) % Math.max(1, suggestions.length));
    } else if (e.key === 'Escape') {
      setFocused(false);
      setAddressInput(activeTab.url === INTERNAL_PAGES.newtab ? '' : activeTab.url);
      omniboxRef.current?.blur();
    }
  };

  const safeExtUrl = getSafeExternalUrl(activeTab.url);

  return (
    <div className="relative flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-[#171A21] border-b border-slate-200 dark:border-[#252934] z-20">
      {/* Progress bar when loading */}
      {activeTab.loading && (
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 bottom-0 h-[2px] overflow-hidden"
        >
          <div className="h-full w-full accent-bg animate-page-progress" />
        </div>
      )}

      {/* Navigation controls */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          title="Back (Alt+Left)"
          aria-label="Back"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onForward}
          disabled={!canGoForward}
          title="Forward (Alt+Right)"
          aria-label="Forward"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={activeTab.loading ? onStop : onReload}
          title={activeTab.loading ? 'Stop loading' : 'Reload (Ctrl+R)'}
          aria-label={activeTab.loading ? 'Stop loading' : 'Reload'}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          {activeTab.loading ? (
            <X className="w-4 h-4" />
          ) : (
            <RotateCw className="w-[15px] h-[15px]" />
          )}
        </button>
        <button
          type="button"
          onClick={onHome}
          title="Home"
          aria-label="Home"
          className="w-8 h-8 rounded-lg hidden sm:flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          <Home className="w-[15px] h-[15px]" />
        </button>
      </div>

      {/* Omnibox */}
      <form
        ref={omniboxWrapRef}
        onSubmit={handleSubmit}
        className="relative flex-1 min-w-0"
      >
        <div
          className={`flex items-center h-[36px] rounded-xl px-2 gap-1.5 border transition-colors ${
            focused
              ? 'bg-white dark:bg-[#111318] border-[var(--browser-accent)] shadow-[0_0_0_3px_var(--browser-accent-soft)]'
              : 'bg-[#F2F4F7] dark:bg-[#0F1116] border-transparent hover:bg-[#EAECEF] dark:hover:bg-[#14171F]'
          }`}
        >
          {/* Site Info / Security Padlock */}
          <div ref={siteInfoRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowSiteInfo((v) => !v)}
              title="Page information"
              aria-label="Page information"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#232732] transition-colors"
            >
              {isInternalUrl(activeTab.url) ? (
                activeTab.url.toLowerCase() === INTERNAL_PAGES.mail ? (
                  <Mail className="w-3.5 h-3.5 accent-text" />
                ) : isSearchUrl(activeTab.url) || activeTab.url.toLowerCase() === INTERNAL_PAGES.google ? (
                  <Search className="w-3.5 h-3.5" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 accent-text" />
                )
              ) : isHttps ? (
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Unlock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              )}
            </button>

            {showSiteInfo && (
              <div className="absolute left-0 top-9 w-72 p-4 rounded-xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-xl z-50 text-left">
                <div className="flex items-start gap-2.5">
                  {isInternalUrl(activeTab.url) ? (
                    <ShieldCheck className="w-4 h-4 mt-0.5 accent-text shrink-0" />
                  ) : isHttps ? (
                    <Lock className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Unlock className="w-4 h-4 mt-0.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {getDomainLabel(activeTab.url)}
                    </p>
                    <p className="text-[12px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {isInternalUrl(activeTab.url)
                        ? 'Built-in dimitrisandr16 browser page.'
                        : isHttps
                          ? 'Encrypted HTTPS connection.'
                          : 'Unencrypted HTTP connection.'}
                    </p>
                  </div>
                </div>
                {safeExtUrl && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-[#2A2F3B] flex items-center justify-between gap-2">
                    <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate font-mono">
                      {activeTab.viewMode === 'reader' ? 'Reader View' : 'Sandboxed frame'}
                    </span>
                    <a
                      href={safeExtUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-medium accent-text hover:underline whitespace-nowrap shrink-0"
                    >
                      Open external
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          <input
            ref={omniboxRef}
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            onFocus={(e) => {
              setFocused(true);
              e.currentTarget.select();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search or enter web address"
            aria-label="Search or enter web address"
            spellCheck={false}
            autoComplete="off"
            className="flex-1 min-w-0 bg-transparent text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
          />

          {/* Right omnibox actions */}
          <div className="flex items-center gap-0.5 shrink-0">
            {focused && addressInput && (
              <button
                type="button"
                onClick={() => {
                  setAddressInput('');
                  omniboxRef.current?.focus();
                }}
                aria-label="Clear address bar"
                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {external && !focused && (
              <button
                type="button"
                onClick={onToggleReaderMode}
                title={activeTab.viewMode === 'reader' ? 'Exit Reader View' : 'Open Reader View'}
                aria-label="Toggle Reader View"
                className={`h-7 px-2 rounded-lg flex items-center gap-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab.viewMode === 'reader'
                    ? 'accent-soft accent-text'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reader</span>
              </button>
            )}

            {activeTab.zoom !== 100 && !focused && (
              <button
                type="button"
                onClick={() => setShowZoomMenu((v) => !v)}
                className="h-7 px-2 rounded-lg text-[11.5px] font-mono tabular-nums text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232732]"
                title="Page zoom"
              >
                {activeTab.zoom}%
              </button>
            )}

            {canBookmark && !focused && (
              <button
                type="button"
                onClick={onToggleBookmark}
                title={isBookmarked ? 'Remove bookmark (Ctrl+D)' : 'Bookmark this page (Ctrl+D)'}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  isBookmarked
                    ? 'accent-text hover:bg-slate-200/70 dark:hover:bg-[#232732]'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Autocomplete dropdown */}
        {focused && suggestions.length > 0 && (
          <div
            role="listbox"
            className="absolute left-0 right-0 top-[42px] py-1.5 rounded-xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-xl z-50 overflow-hidden"
          >
            {suggestions.map((item, idx) => {
              const active = idx === highlightedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onNavigate(item.value);
                    setFocused(false);
                  }}
                  className={`w-full px-3.5 py-2 flex items-center gap-3 text-left transition-colors ${
                    active ? 'bg-slate-100 dark:bg-[#262B37]' : ''
                  }`}
                >
                  {item.kind === 'search' ? (
                    <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : item.kind === 'bookmark' ? (
                    <Star className="w-4 h-4 accent-text shrink-0" />
                  ) : item.kind === 'history' ? (
                    <History className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : item.kind === 'internal' ? (
                    <Settings className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className="text-[13px] font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.label}
                  </span>
                  <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate ml-auto max-w-[45%]">
                    {item.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </form>

      {/* Right browser tools */}
      <div className="flex items-center gap-0.5 shrink-0">
        {/* Zoom popover */}
        <div ref={zoomRef} className="relative">
          {showZoomMenu && (
            <div className="absolute right-0 top-10 w-52 p-3 rounded-xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-xl z-50">
              <div className="flex items-center justify-between text-[12.5px] text-slate-700 dark:text-slate-200 mb-2">
                <span className="font-medium">Zoom</span>
                <span className="font-mono tabular-nums">{activeTab.zoom}%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.max(60, activeTab.zoom - 10))}
                  className="flex-1 h-8 rounded-lg border border-slate-200 dark:border-[#2E3442] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#252934] text-slate-700 dark:text-slate-200"
                  aria-label="Zoom out"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(100)}
                  className="px-3 h-8 rounded-lg border border-slate-200 dark:border-[#2E3442] text-[12px] font-medium hover:bg-slate-100 dark:hover:bg-[#252934] text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.min(180, activeTab.zoom + 10))}
                  className="flex-1 h-8 rounded-lg border border-slate-200 dark:border-[#2E3442] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#252934] text-slate-700 dark:text-slate-200"
                  aria-label="Zoom in"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenInternal(INTERNAL_PAGES.mail)}
          title="Accounts & Mail (Gmail / Hotmail)"
          aria-label="Accounts & Mail"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          <Mail className="w-[15px] h-[15px]" />
        </button>

        <button
          type="button"
          onClick={() => onOpenInternal(INTERNAL_PAGES.downloads)}
          title="Downloads"
          aria-label="Downloads"
          className="relative w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          <Download className="w-[15px] h-[15px]" />
          {downloadsCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-1 rounded-full accent-bg text-white text-[9.5px] font-mono tabular-nums flex items-center justify-center leading-none">
              {downloadsCount > 9 ? '9+' : downloadsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={effectiveDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={effectiveDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-8 h-8 rounded-lg hidden sm:flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          {effectiveDark ? <Sun className="w-[15px] h-[15px]" /> : <Moon className="w-[15px] h-[15px]" />}
        </button>

        <button
          type="button"
          onClick={onOpenAccounts}
          title={activeProfile.email ? `${activeProfile.name} (${activeProfile.email})` : activeProfile.name}
          aria-label="Browser accounts"
          className="mx-0.5 rounded-full shrink-0 hover:ring-2 hover:ring-offset-1 hover:ring-[var(--browser-accent)] dark:hover:ring-offset-[#171A21] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
        >
          <ProfileAvatar profile={activeProfile} size="xs" />
        </button>

        {/* Browser menu */}
        <div ref={overflowRef} className="relative">
          <button
            type="button"
            onClick={() => setShowOverflow((v) => !v)}
            title="Menu"
            aria-label="Browser menu"
            aria-expanded={showOverflow}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showOverflow && (
            <div
              role="menu"
              className="absolute right-0 top-10 w-60 py-1.5 rounded-xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-xl z-50 text-[13px] text-slate-700 dark:text-slate-200"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onNewTab();
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Plus className="w-4 h-4 text-slate-400" />
                  New tab
                </span>
                <span className="text-[11px] font-mono text-slate-400">Ctrl+T</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-[#2A2F3B]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenInternal(INTERNAL_PAGES.bookmarks);
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Bookmark className="w-4 h-4 text-slate-400" />
                  Bookmarks
                </span>
                <span className="text-[11px] font-mono text-slate-400">Ctrl+B</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenInternal(INTERNAL_PAGES.history);
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <History className="w-4 h-4 text-slate-400" />
                  History
                </span>
                <span className="text-[11px] font-mono text-slate-400">Ctrl+H</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenInternal(INTERNAL_PAGES.downloads);
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Download className="w-4 h-4 text-slate-400" />
                  Downloads
                </span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-[#2A2F3B]" />

              <div className="px-3.5 py-1.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">Zoom</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onZoomChange(Math.max(60, activeTab.zoom - 10))}
                    className="w-6 h-6 rounded hover:bg-slate-100 dark:hover:bg-[#252934] flex items-center justify-center"
                    aria-label="Zoom out"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-[12px] font-mono tabular-nums">
                    {activeTab.zoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onZoomChange(Math.min(180, activeTab.zoom + 10))}
                    className="w-6 h-6 rounded hover:bg-slate-100 dark:hover:bg-[#252934] flex items-center justify-center"
                    aria-label="Zoom in"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleTheme();
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  {effectiveDark ? (
                    <Sun className="w-4 h-4 text-slate-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-400" />
                  )}
                  {effectiveDark ? 'Light mode' : 'Dark mode'}
                </span>
                {effectiveDark && <Check className="w-3.5 h-3.5 accent-text" />}
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  window.print();
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <Printer className="w-4 h-4 text-slate-400" />
                Print page
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-[#2A2F3B]" />

              {(activeProfile.name.trim().toLowerCase() === 'dimitrisandr16' ||
                activeProfile.email.trim().toLowerCase() === 'dimitris.andritsos16@hotmail.com') && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenInternal(INTERNAL_PAGES.admin);
                    setShowOverflow(false);
                  }}
                  className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors font-medium accent-text"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Panel
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenInternal(INTERNAL_PAGES.settings);
                  setShowOverflow(false);
                }}
                className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-[#252934] transition-colors"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
