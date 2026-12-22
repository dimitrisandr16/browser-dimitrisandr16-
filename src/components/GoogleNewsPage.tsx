import {useEffect, useState} from 'react';
import {BookOpen, ExternalLink, Newspaper} from 'lucide-react';
import {formatRelativeTime} from '../lib/browserUtils';

interface NewsItem {
  title: string;
  url: string;
  source: string;
  pubDate: string;
}

interface GoogleNewsPageProps {
  reloadKey: number;
  onOpenUrl: (url: string, readerMode?: boolean) => void;
  onLoadingChange: (loading: boolean) => void;
}

const NEWS_TOPICS = [
  {id: 'TOP', label: 'Top stories'},
  {id: 'WORLD', label: 'World'},
  {id: 'TECHNOLOGY', label: 'Technology'},
  {id: 'SCIENCE', label: 'Science'},
  {id: 'BUSINESS', label: 'Business'},
  {id: 'SPORTS', label: 'Sports'},
  {id: 'ENTERTAINMENT', label: 'Entertainment'},
];

export function GoogleNewsPage({
  reloadKey,
  onOpenUrl,
  onLoadingChange,
}: GoogleNewsPageProps) {
  const [topic, setTopic] = useState('TOP');
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    onLoadingChange(true);

    fetch(`/api/google-news?topic=${encodeURIComponent(topic)}`)
      .then(async (res) => {
        const data = (await res.json()) as {items?: NewsItem[]; error?: string};
        if (!res.ok) throw new Error(data.error || 'Could not load headlines.');
        return data.items ?? [];
      })
      .then((list) => {
        if (!cancelled) setItems(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load Google News.');
          setItems([]);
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
  }, [topic, reloadKey]);

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#242834]">
          <div className="flex items-center gap-2.5">
            <Newspaper className="w-5 h-5 text-[#1A73E8]" />
            <h1 className="font-display text-[26px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Google News
            </h1>
          </div>
          <a
            href="https://news.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium accent-text hover:underline whitespace-nowrap"
          >
            Open news.google.com
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto browser-scroll py-4 mb-2">
          {NEWS_TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                topic === t.id
                  ? 'bg-[#1A73E8] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#1B1F28] dark:text-slate-300 dark:hover:bg-[#272C38]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="py-4 border-b border-slate-100 dark:border-[#1E222E] space-y-2 animate-pulse">
                <div className="h-3 w-36 rounded bg-slate-200 dark:bg-[#232734]" />
                <div className="h-5 w-4/5 rounded bg-slate-200 dark:bg-[#232734]" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#181C24] border border-slate-200 dark:border-[#262B38]">
            <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <div className="divide-y divide-slate-100 dark:divide-[#1F232F]">
            {items.map((item) => {
              const parsedDate = item.pubDate ? Date.parse(item.pubDate) : NaN;
              const when = Number.isNaN(parsedDate) ? '' : formatRelativeTime(parsedDate);
              return (
                <article key={item.url} className="py-4">
                  <p className="text-[12px] text-slate-500 dark:text-slate-400 mb-1">
                    {item.source}
                    {when ? ` · ${when}` : ''}
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-display text-[17px] font-semibold text-slate-900 dark:text-slate-100 hover:text-[#1A73E8] dark:hover:text-[#60A5FA] transition-colors leading-snug"
                  >
                    {item.title}
                  </a>
                  <div className="mt-2 flex items-center gap-4 text-[12px] font-medium">
                    <button
                      type="button"
                      onClick={() => onOpenUrl(item.url, true)}
                      className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-[var(--browser-accent)]"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Read article
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      Open source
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
