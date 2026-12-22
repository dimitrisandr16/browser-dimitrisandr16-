import {Bookmark as BookmarkIcon, Clock, Settings} from 'lucide-react';
import type {Bookmark} from '../types/browser';
import {INTERNAL_PAGES} from '../lib/browserUtils';
import {SiteIcon} from './SiteIcon';

interface BookmarksBarProps {
  bookmarks: Bookmark[];
  onNavigate: (url: string) => void;
  onOpenInNewTab: (url: string) => void;
}

export function BookmarksBar({
  bookmarks,
  onNavigate,
  onOpenInNewTab,
}: BookmarksBarProps) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 h-[34px] bg-[#FAFBFD] dark:bg-[#14171D] border-b border-slate-200/80 dark:border-[#222631] overflow-x-auto browser-scroll">
      <div className="flex items-center gap-1 min-w-0">
        {bookmarks.slice(0, 12).map((bm) => (
          <button
            key={bm.id}
            type="button"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) {
                onOpenInNewTab(bm.url);
              } else {
                onNavigate(bm.url);
              }
            }}
            onAuxClick={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                onOpenInNewTab(bm.url);
              }
            }}
            title={bm.url}
            className="flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 max-w-[168px]"
          >
            <SiteIcon idOrUrl={bm.url} size="xs" />
            <span className="truncate">{bm.title}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-slate-200 dark:border-[#262B37]">
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.google)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <SiteIcon idOrUrl="google-search" size="xs" />
          <span className="hidden md:inline">Google</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.youtube)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <SiteIcon idOrUrl="youtube" size="xs" />
          <span className="hidden md:inline">YouTube</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.mail)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <SiteIcon idOrUrl="gmail" size="xs" />
          <span className="hidden md:inline">Mail</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.googleApps)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <SiteIcon idOrUrl="google-apps" size="xs" />
          <span className="hidden md:inline">All Sites</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.bookmarks)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <BookmarkIcon className="w-3 h-3" />
          <span className="hidden lg:inline">Bookmarks</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.history)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <Clock className="w-3 h-3" />
          <span className="hidden lg:inline">History</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(INTERNAL_PAGES.settings)}
          className="flex items-center gap-1.5 h-[24px] px-2 rounded-md text-[11.5px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#232732] hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <Settings className="w-3 h-3" />
          <span className="hidden lg:inline">Settings</span>
        </button>
      </div>
    </div>
  );
}
