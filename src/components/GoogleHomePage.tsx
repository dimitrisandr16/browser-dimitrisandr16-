import {useEffect, useRef, useState, type FormEvent} from 'react';
import {ExternalLink, Grid3X3, Search} from 'lucide-react';
import {INTERNAL_PAGES, buildSearchUrl} from '../lib/browserUtils';
import {GOOGLE_AND_YOUTUBE_SITES} from '../lib/googleSites';
import {SiteIcon} from './SiteIcon';

interface GoogleHomePageProps {
  onSearch: (url: string) => void;
}

const SUGGESTED_TOPICS = [
  'Latest technology news',
  'Weather today',
  'Space exploration updates',
  'Open source web browsers',
];

export function GoogleHomePage({onSearch}: GoogleHomePageProps) {
  const [query, setQuery] = useState('');
  const [appsOpen, setAppsOpen] = useState(false);
  const appsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!appsOpen) return;
    const onClick = (e: MouseEvent) => {
      if (appsRef.current && !appsRef.current.contains(e.target as Node)) {
        setAppsOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [appsOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onSearch(buildSearchUrl(query));
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A] flex flex-col justify-between">
      {/* Top link strip with 9-dot Google Apps launcher */}
      <div className="flex items-center justify-end gap-4 px-6 py-4 text-[13px] text-slate-600 dark:text-slate-400">
        <button
          type="button"
          onClick={() => onSearch(INTERNAL_PAGES.mail)}
          className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline transition-colors"
        >
          Mail
        </button>
        <button
          type="button"
          onClick={() => onSearch(INTERNAL_PAGES.youtube)}
          className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline transition-colors"
        >
          YouTube
        </button>
        <button
          type="button"
          onClick={() => onSearch(INTERNAL_PAGES.news)}
          className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline transition-colors"
        >
          News
        </button>
        <button
          type="button"
          onClick={() => onSearch(INTERNAL_PAGES.maps)}
          className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline transition-colors"
        >
          Maps
        </button>

        <div ref={appsRef} className="relative">
          <button
            type="button"
            onClick={() => setAppsOpen((v) => !v)}
            title="All Google & YouTube sites"
            aria-label="All Google and YouTube sites"
            aria-expanded={appsOpen}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E222C] transition-colors"
          >
            <Grid3X3 className="w-[18px] h-[18px]" />
          </button>

          {appsOpen && (
            <div className="absolute right-0 top-11 w-[320px] p-4 rounded-2xl bg-white dark:bg-[#1B1F28] border border-slate-200 dark:border-[#2C313E] shadow-2xl z-40">
              <div className="grid grid-cols-3 gap-1.5">
                {GOOGLE_AND_YOUTUBE_SITES.slice(0, 12).map((site) =>
                  site.internalUrl ? (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => {
                        setAppsOpen(false);
                        onSearch(site.internalUrl!);
                      }}
                      className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#252A36] transition-colors"
                    >
                      <SiteIcon idOrUrl={site.id} size="md" />
                      <span className="text-[11.5px] font-medium text-slate-700 dark:text-slate-200 truncate max-w-full">
                        {site.shortName}
                      </span>
                    </button>
                  ) : (
                    <a
                      key={site.id}
                      href={site.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setAppsOpen(false)}
                      className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#252A36] transition-colors"
                    >
                      <SiteIcon idOrUrl={site.id} size="md" />
                      <span className="text-[11.5px] font-medium text-slate-700 dark:text-slate-200 truncate max-w-full">
                        {site.shortName}
                      </span>
                    </a>
                  ),
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAppsOpen(false);
                  onSearch(INTERNAL_PAGES.googleApps);
                }}
                className="mt-3 w-full h-9 rounded-lg border border-slate-200 dark:border-[#2E3442] text-[12.5px] font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#242936] transition-colors"
              >
                View all {GOOGLE_AND_YOUTUBE_SITES.length} Google &amp; YouTube sites
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main centered search canvas */}
      <div className="w-full max-w-2xl mx-auto px-6 -mt-10 flex flex-col items-center">
        <h1
          aria-label="Google"
          className="font-display text-[clamp(3.25rem,7vw,5rem)] font-semibold tracking-tight leading-none mb-8 select-none"
        >
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
        </h1>

        <form onSubmit={handleSubmit} className="w-full">
          <div className="flex items-center gap-3 h-[50px] px-5 rounded-full bg-white dark:bg-[#191D26] border border-slate-200 dark:border-[#2C313E] shadow-[0_2px_12px_rgba(15,23,42,0.06)] hover:shadow-[0_4px_18px_rgba(15,23,42,0.1)] focus-within:border-[#4285F4] transition-all">
            <Search className="w-[18px] h-[18px] text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Google"
              aria-label="Search Google"
              autoFocus
              className="flex-1 min-w-0 bg-transparent text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="submit"
              className="h-9 px-5 rounded-lg bg-[#F4F5F7] dark:bg-[#1E222C] border border-transparent hover:border-slate-300 dark:hover:border-[#373D4D] text-[13px] font-medium text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              Google Search
            </button>
            <button
              type="button"
              onClick={() => {
                const target =
                  query.trim() ||
                  SUGGESTED_TOPICS[Math.floor(Math.random() * SUGGESTED_TOPICS.length)];
                onSearch(buildSearchUrl(target));
              }}
              className="h-9 px-5 rounded-lg bg-[#F4F5F7] dark:bg-[#1E222C] border border-transparent hover:border-slate-300 dark:hover:border-[#373D4D] text-[13px] font-medium text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              Explore a topic
            </button>
            <button
              type="button"
              onClick={() => onSearch(INTERNAL_PAGES.googleApps)}
              className="h-9 px-5 rounded-lg bg-[#F4F5F7] dark:bg-[#1E222C] border border-transparent hover:border-slate-300 dark:hover:border-[#373D4D] text-[13px] font-medium text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              All Google &amp; YouTube sites
            </button>
          </div>
        </form>
      </div>

      {/* Footer */}
      <footer className="px-6 py-4 bg-[#F7F8FA] dark:bg-[#151820] border-t border-slate-200/80 dark:border-[#232732] flex flex-wrap items-center justify-between gap-3 text-[12px] text-slate-500 dark:text-slate-400">
        <span>Integrated Google &amp; YouTube inside dimitrisandr16 browser</span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onSearch(INTERNAL_PAGES.maps)}
            className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline"
          >
            Maps
          </button>
          <button
            type="button"
            onClick={() => onSearch(INTERNAL_PAGES.news)}
            className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline"
          >
            News
          </button>
          <button
            type="button"
            onClick={() => onSearch(INTERNAL_PAGES.youtube)}
            className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline"
          >
            YouTube
          </button>
          <a
            href="https://www.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 hover:underline"
          >
            google.com
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </footer>
    </div>
  );
}
