import {useMemo, useState} from 'react';
import {ExternalLink, Search} from 'lucide-react';
import {
  GOOGLE_AND_YOUTUBE_SITES,
  GOOGLE_SERVICE_CATEGORIES,
  type GoogleServiceItem,
} from '../lib/googleSites';
import {SiteIcon} from './SiteIcon';

interface GoogleHubPageProps {
  onNavigate: (url: string) => void;
}

export function GoogleHubPage({onNavigate}: GoogleHubPageProps) {
  const [category, setCategory] =
    useState<(typeof GOOGLE_SERVICE_CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GOOGLE_AND_YOUTUBE_SITES.filter((site) => {
      if (category !== 'All' && site.category !== category) return false;
      if (!q) return true;
      return (
        site.name.toLowerCase().includes(q) ||
        site.description.toLowerCase().includes(q) ||
        site.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const handleOpen = (site: GoogleServiceItem) => {
    if (site.internalUrl) {
      onNavigate(site.internalUrl);
    } else {
      window.open(site.externalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-5xl mx-auto px-6 py-9">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div>
            <h1 className="font-display text-[28px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Google &amp; YouTube Sites
            </h1>
            <p className="text-[14px] text-slate-500 dark:text-slate-400 mt-1">
              {GOOGLE_AND_YOUTUBE_SITES.length} Google and YouTube services ready to launch from dimitrisandr16 browser.
            </p>
          </div>

          <div className="flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#F3F5F8] dark:bg-[#1A1E27] border border-slate-200 dark:border-[#282D3A] w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a Google or YouTube site..."
              aria-label="Filter Google and YouTube sites"
              className="flex-1 min-w-0 bg-transparent text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1A1E27] w-fit mt-6 overflow-x-auto browser-scroll max-w-full">
          {GOOGLE_SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-md text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-white dark:bg-[#272C38] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Directory grid */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-[16px] font-semibold text-slate-900 dark:text-slate-100">
              No matching sites found
            </p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
              Try another search term or switch back to All.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((site) => (
              <div
                key={site.id}
                className="flex flex-col justify-between p-4 rounded-xl bg-white dark:bg-[#171B24] border border-slate-200/90 dark:border-[#262B38] hover:border-slate-300 dark:hover:border-[#394052] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SiteIcon idOrUrl={site.id} size="md" />
                      <div className="min-w-0">
                        <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {site.name}
                        </h2>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                          {site.inBrowserLabel || site.category}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {site.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#232836] flex items-center justify-between gap-2">
                  {site.internalUrl ? (
                    <button
                      type="button"
                      onClick={() => handleOpen(site)}
                      className="text-[12.5px] font-semibold accent-text hover:underline whitespace-nowrap"
                    >
                      Open in browser
                    </button>
                  ) : (
                    <a
                      href={site.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold accent-text hover:underline whitespace-nowrap"
                    >
                      Launch site
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <a
                    href={site.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                  >
                    New window
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
