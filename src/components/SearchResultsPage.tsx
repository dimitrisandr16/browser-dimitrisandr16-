import {useEffect, useState, type FormEvent} from 'react';
import {BookOpen, ExternalLink, Search} from 'lucide-react';
import type {SearchEngineId, SearchResultItem} from '../types/browser';
import {SEARCH_ENGINES, getSafeExternalUrl} from '../lib/browserUtils';

interface SearchResultsPageProps {
  query: string;
  defaultEngine: SearchEngineId;
  reloadKey: number;
  onSearchAgain: (nextQuery: string) => void;
  onOpenUrl: (url: string, readerMode?: boolean) => void;
  onLoadingChange: (loading: boolean) => void;
}

type SearchScope = 'google' | 'all' | 'wikipedia';

export function SearchResultsPage({
  query,
  defaultEngine,
  reloadKey,
  onSearchAgain,
  onOpenUrl,
  onLoadingChange,
}: SearchResultsPageProps) {
  const [input, setInput] = useState(query);
  const [scope, setScope] = useState<SearchScope>(
    defaultEngine === 'wikipedia'
      ? 'wikipedia'
      : defaultEngine === 'duckduckgo'
        ? 'all'
        : 'google',
  );
  const [summary, setSummary] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInput(query);
  }, [query]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setSummary('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setSummary('');
    onLoadingChange(true);

    fetch(`/api/search?q=${encodeURIComponent(query)}&engine=${encodeURIComponent(scope)}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          results?: SearchResultItem[];
          summary?: string;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || 'Search failed.');
        return {results: data.results ?? [], summary: data.summary ?? ''};
      })
      .then((payload) => {
        if (!cancelled) {
          setResults(payload.results);
          setSummary(payload.summary);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to fetch search results.');
          setResults([]);
          setSummary('');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          onLoadingChange(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query, scope, reloadKey]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSearchAgain(input.trim());
  };

  const externalSearchUrl =
    scope === 'google'
      ? SEARCH_ENGINES.google.externalTemplate.replace('%s', encodeURIComponent(query))
      : SEARCH_ENGINES[defaultEngine].externalTemplate.replace('%s', encodeURIComponent(query));

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Search header */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 mb-5">
          <div className="flex-1 flex items-center gap-2.5 h-11 px-4 rounded-xl bg-[#F3F5F8] dark:bg-[#1A1E27] border border-slate-200 dark:border-[#282D3A] focus-within:border-[var(--browser-accent)] focus-within:bg-white dark:focus-within:bg-[#151820] transition-colors">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search with Google..."
              aria-label="Search query"
              className="flex-1 min-w-0 bg-transparent text-[14px] text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-5 rounded-xl accent-bg text-white text-[13px] font-medium whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>

        {/* Interactive scope tabs + external search link */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200 dark:border-[#242834]">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1B1F28]">
            <button
              type="button"
              onClick={() => setScope('google')}
              className={`px-3 py-1 rounded-md text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                scope === 'google'
                  ? 'bg-white dark:bg-[#272C38] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1 rounded-md text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-white dark:bg-[#272C38] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All web
            </button>
            <button
              type="button"
              onClick={() => setScope('wikipedia')}
              className={`px-3 py-1 rounded-md text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                scope === 'wikipedia'
                  ? 'bg-white dark:bg-[#272C38] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Encyclopedia
            </button>
          </div>

          <a
            href={externalSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium accent-text hover:underline whitespace-nowrap"
          >
            Open on {scope === 'google' ? 'Google' : SEARCH_ENGINES[defaultEngine].label}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div className="space-y-6">
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200/70 dark:border-[#252A36] space-y-2 animate-pulse">
              <div className="h-3 w-28 rounded bg-slate-200 dark:bg-[#262B38]" />
              <div className="h-4 w-full rounded bg-slate-200 dark:bg-[#262B38]" />
              <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-[#262B38]" />
            </div>
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-2 animate-pulse">
                <div className="h-3 w-40 rounded bg-slate-200 dark:bg-[#232734]" />
                <div className="h-5 w-72 rounded bg-slate-200 dark:bg-[#232734]" />
                <div className="h-4 w-full rounded bg-slate-100 dark:bg-[#1C202B]" />
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#181C24] border border-slate-200 dark:border-[#262B38]">
            <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100">
              {error}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {scope === 'google' && (
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-white dark:bg-[#232834] border border-slate-200 dark:border-[#323848] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2C3242]"
                >
                  Try All web results
                </button>
              )}
              <a
                href={externalSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium accent-text hover:underline"
              >
                Open on Google
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Grounded Google Web Summary */}
        {!loading && !error && summary && (
          <section className="mb-7 p-5 rounded-xl bg-[#F7F9FC] dark:bg-[#171B24] border border-slate-200/80 dark:border-[#262B38]">
            <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 mb-2">
              Google Search overview
            </p>
            <p className="text-[14.5px] text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {summary}
            </p>
          </section>
        )}

        {/* Empty state */}
        {!loading && !error && !summary && results.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-display text-[17px] font-semibold text-slate-900 dark:text-slate-100">
              No direct results found for &ldquo;{query}&rdquo;
            </p>
            <p className="text-[13.5px] text-slate-600 dark:text-slate-400 mt-1.5">
              Try simpler keywords or open the search on {SEARCH_ENGINES[defaultEngine].label}.
            </p>
          </div>
        )}

        {/* Results list */}
        {!loading && !error && results.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-[#1F232F]">
            {results.map((item) => {
              const safeUrl = getSafeExternalUrl(item.url);
              if (!safeUrl) return null;
              return (
                <article key={safeUrl} className="py-5 first:pt-0">
                  <div className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400 mb-1">
                    <span className="truncate">{item.source}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenUrl(safeUrl, true)}
                    className="text-left font-display text-[18px] font-semibold accent-text hover:underline leading-snug"
                  >
                    {item.title}
                  </button>
                  {item.snippet && (
                    <p className="mt-1.5 text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                      {item.snippet}
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center gap-4 text-[12px] font-medium">
                    <button
                      type="button"
                      onClick={() => onOpenUrl(safeUrl, true)}
                      className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-[var(--browser-accent)] transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Reader View
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenUrl(safeUrl, false)}
                      className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                    >
                      Open in frame
                    </button>
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                    >
                      New window
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
