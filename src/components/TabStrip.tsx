import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {
  Bookmark,
  Copy,
  Download,
  Globe,
  Grid3X3,
  History,
  Mail,
  MapPin,
  Newspaper,
  Pin,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {BrowserTab} from '../types/browser';
import {
  INTERNAL_PAGES,
  getDomainLabel,
  isInternalUrl,
  isSearchUrl,
} from '../lib/browserUtils';
import {BrowserLogo} from './BrowserLogo';

interface TabStripProps {
  tabs: BrowserTab[];
  activeTabId: string;
  compact: boolean;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: () => void;
  onTogglePin: (tabId: string) => void;
  onDuplicateTab: (tabId: string) => void;
  onCloseOtherTabs: (tabId: string) => void;
}

function TabIcon({url, loading}: {url: string; loading: boolean}) {
  if (loading) {
    return (
      <span
        className="inline-block w-3.5 h-3.5 rounded-full border-2 border-slate-300 border-t-[var(--browser-accent)] animate-spin shrink-0"
        aria-hidden="true"
      />
    );
  }
  const lower = url.toLowerCase();
  if (lower === INTERNAL_PAGES.newtab) {
    return <BrowserLogo className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  if (lower === INTERNAL_PAGES.google || isSearchUrl(url)) {
    return <Search className="w-3.5 h-3.5 shrink-0 text-[#4285F4]" />;
  }
  if (lower === INTERNAL_PAGES.googleApps) {
    return <Grid3X3 className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  if (lower.startsWith(INTERNAL_PAGES.youtube)) {
    return <Play className="w-3.5 h-3.5 shrink-0 text-[#FF0000] fill-current" />;
  }
  if (lower.startsWith(INTERNAL_PAGES.maps)) {
    return <MapPin className="w-3.5 h-3.5 shrink-0 text-[#34A853]" />;
  }
  if (lower === INTERNAL_PAGES.news) {
    return <Newspaper className="w-3.5 h-3.5 shrink-0 text-[#1A73E8]" />;
  }
  if (lower === INTERNAL_PAGES.mail) {
    return <Mail className="w-3.5 h-3.5 shrink-0 text-[#EA4335]" />;
  }
  if (lower === INTERNAL_PAGES.bookmarks) {
    return <Bookmark className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  if (lower === INTERNAL_PAGES.history) {
    return <History className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  if (lower === INTERNAL_PAGES.downloads) {
    return <Download className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  if (lower === INTERNAL_PAGES.settings) {
    return <Settings className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  if (lower === INTERNAL_PAGES.admin) {
    return <ShieldCheck className="w-3.5 h-3.5 shrink-0 accent-text" />;
  }
  if (isInternalUrl(url)) {
    return <BrowserLogo className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
  }
  return <Globe className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />;
}

export function TabStrip({
  tabs,
  activeTabId,
  compact,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onTogglePin,
  onDuplicateTab,
  onCloseOtherTabs,
}: TabStripProps) {
  const [contextMenu, setContextMenu] = useState<{
    tabId: string;
    x: number;
    y: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const handleOutside = (e: Event) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [contextMenu]);

  const orderedTabs = [
    ...tabs.filter((t) => t.pinned),
    ...tabs.filter((t) => !t.pinned),
  ];

  const handleContextMenu = (e: MouseEvent, tabId: string) => {
    e.preventDefault();
    const clampedX = Math.min(e.clientX, window.innerWidth - 196);
    const clampedY = Math.min(e.clientY, window.innerHeight - 170);
    setContextMenu({tabId, x: clampedX, y: clampedY});
  };

  const targetTab = contextMenu ? tabs.find((t) => t.id === contextMenu.tabId) : null;

  return (
    <div
      className={`flex items-end gap-2 px-3 bg-[#EDEFF3] dark:bg-[#0E1015] border-b border-slate-200/90 dark:border-[#232732] select-none ${
        compact ? 'pt-1.5 h-[38px]' : 'pt-2 h-[44px]'
      }`}
      role="tablist"
      aria-label="Browser tabs"
    >
      {/* Brand identity */}
      <button
        type="button"
        onClick={onNewTab}
        title="dimitrisandr16 browser — Open New Tab"
        className="flex items-center gap-2 pr-3 pl-1 mb-1.5 text-slate-900 dark:text-slate-100 hover:opacity-80 transition-opacity shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)] rounded-md"
      >
        <BrowserLogo className="w-[18px] h-[18px] accent-text" />
        <span className="font-display text-[13px] font-semibold tracking-tight hidden sm:inline">
          dimitrisandr16
        </span>
      </button>

      {/* Tabs list */}
      <div className="flex items-end gap-1 flex-1 min-w-0 overflow-x-auto browser-scroll">
        {orderedTabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const displayTitle = tab.title || getDomainLabel(tab.url);

          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              tabIndex={0}
              title={displayTitle}
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => handleContextMenu(e, tab.id)}
              onAuxClick={(e) => {
                if (e.button === 1 && !tab.pinned) {
                  e.preventDefault();
                  onCloseTab(tab.id);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTab(tab.id);
                }
              }}
              className={`group relative flex items-center gap-2 transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--browser-accent)] ${
                tab.pinned
                  ? 'w-10 justify-center px-0'
                  : 'min-w-[132px] max-w-[224px] flex-1 px-3'
              } ${compact ? 'h-[30px]' : 'h-[34px]'} rounded-t-lg border-x border-t ${
                isActive
                  ? 'bg-white dark:bg-[#171A21] text-slate-900 dark:text-slate-100 border-slate-200/90 dark:border-[#2A2F3B] -mb-px pb-px z-10'
                  : 'bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-200/60 dark:hover:bg-[#1C2028]/70 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <TabIcon url={tab.url} loading={tab.loading} />
              {!tab.pinned && (
                <>
                  <span className="text-[12.5px] font-medium truncate flex-1 leading-none">
                    {displayTitle}
                  </span>
                  <button
                    type="button"
                    aria-label={`Close ${displayTitle}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-100 dark:hover:bg-slate-700/60'
                        : 'opacity-0 group-hover:opacity-100 text-slate-500 hover:text-slate-900 hover:bg-slate-300/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700/60'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              )}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2px] rounded-b accent-bg"
                />
              )}
            </div>
          );
        })}

        {/* Add Tab */}
        <button
          type="button"
          onClick={onNewTab}
          title="New Tab (Ctrl+T)"
          aria-label="New Tab"
          className={`mb-1 ml-0.5 flex items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-[#1E222B] hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)] ${
            compact ? 'w-7 h-7' : 'w-8 h-8'
          }`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Context Menu */}
      {contextMenu && targetTab && (
        <div
          ref={menuRef}
          style={{left: contextMenu.x, top: contextMenu.y}}
          className="fixed z-50 w-48 py-1.5 rounded-xl bg-white dark:bg-[#1C1F27] border border-slate-200 dark:border-[#2C313E] shadow-lg text-[13px] text-slate-700 dark:text-slate-200"
          role="menu"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onTogglePin(targetTab.id);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-[#252934] text-left transition-colors"
          >
            <Pin className="w-3.5 h-3.5 text-slate-400" />
            <span>{targetTab.pinned ? 'Unpin tab' : 'Pin tab'}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDuplicateTab(targetTab.id);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-[#252934] text-left transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            <span>Duplicate tab</span>
          </button>
          <div className="my-1 border-t border-slate-100 dark:border-[#2A2F3B]" />
          <button
            type="button"
            role="menuitem"
            disabled={tabs.length <= 1}
            onClick={() => {
              onCloseOtherTabs(targetTab.id);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-[#252934] disabled:opacity-40 text-left transition-colors"
          >
            <X className="w-3.5 h-3.5 text-slate-400" />
            <span>Close other tabs</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCloseTab(targetTab.id);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close tab</span>
          </button>
        </div>
      )}
    </div>
  );
}
