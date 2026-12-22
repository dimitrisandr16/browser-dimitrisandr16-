import {useEffect, useState} from 'react';
import {
  Download,
  ExternalLink,
  Globe,
  Minus,
  Plus,
  Type,
} from 'lucide-react';
import type {ReaderPayload} from '../types/browser';
import {getDomainLabel, getSafeExternalUrl} from '../lib/browserUtils';

interface ReaderViewProps {
  url: string;
  fontSize: number;
  serif: boolean;
  reloadKey: number;
  onChangeFontSize: (size: number) => void;
  onToggleSerif: () => void;
  onSwitchToLive: () => void;
  onOpenUrl: (url: string, readerMode?: boolean) => void;
  onTitleResolved: (title: string) => void;
  onLoadingChange: (loading: boolean) => void;
  onSaveArticle: (filename: string, content: string, sourceUrl: string) => void;
}

export function ReaderView({
  url,
  fontSize,
  serif,
  reloadKey,
  onChangeFontSize,
  onToggleSerif,
  onSwitchToLive,
  onOpenUrl,
  onTitleResolved,
  onLoadingChange,
  onSaveArticle,
}: ReaderViewProps) {
  const [data, setData] = useState<ReaderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    onLoadingChange(true);

    fetch(`/api/reader?url=${encodeURIComponent(url)}`)
      .then(async (res) => {
        const json = (await res.json()) as ReaderPayload & {error?: string};
        if (!res.ok) throw new Error(json.error || 'Could not load article.');
        return json;
      })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          if (payload.title) onTitleResolved(payload.title);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setData(null);
          setError(err instanceof Error ? err.message : 'Unable to open this page in Reader View.');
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
  }, [url, reloadKey]);

  const safeUrl = getSafeExternalUrl(url);

  const handleSave = () => {
    if (!data) return;
    const textLines = [
      data.title,
      data.byline ? `By ${data.byline}` : '',
      data.url,
      '',
      data.description,
      '',
      ...data.blocks.map((b) => (b.type === 'list' ? `• ${b.text}` : b.text)),
    ].filter((line, i, arr) => line !== '' || arr[i - 1] !== '');

    const safeName = data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'article';

    onSaveArticle(`${safeName}.txt`, textLines.join('\n\n'), data.url);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#FCFCFA] dark:bg-[#13151B]">
      {/* Reader utility bar */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-2.5 bg-[#FCFCFA]/95 dark:bg-[#13151B]/95 backdrop-blur border-b border-slate-200/80 dark:border-[#232732]">
        <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-slate-600 dark:text-slate-400">
          <span className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Reader View
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{data?.siteName || getDomainLabel(url)}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.max(14, fontSize - 1))}
            aria-label="Decrease text size"
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#242834]"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-[12px] font-mono tabular-nums text-slate-600 dark:text-slate-400 w-7 text-center">
            {fontSize}
          </span>
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.min(24, fontSize + 1))}
            aria-label="Increase text size"
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#242834]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleSerif}
            title="Switch typeface"
            className="h-7 px-2.5 rounded-md flex items-center gap-1 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#242834] whitespace-nowrap"
          >
            <Type className="w-3.5 h-3.5" />
            {serif ? 'Serif' : 'Sans'}
          </button>

          {data && (
            <button
              type="button"
              onClick={handleSave}
              className="h-7 px-2.5 rounded-md flex items-center gap-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#242834] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Save
            </button>
          )}

          <button
            type="button"
            onClick={onSwitchToLive}
            className="h-7 px-2.5 rounded-md flex items-center gap-1.5 text-[12px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#242834] whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5" />
            Live view
          </button>
        </div>
      </div>

      <div className="max-w-[700px] mx-auto px-6 py-10">
        {loading && (
          <div className="space-y-4 animate-pulse">
            <div className="h-3 w-28 rounded bg-slate-200 dark:bg-[#232734]" />
            <div className="h-9 w-5/6 rounded bg-slate-200 dark:bg-[#232734]" />
            <div className="h-5 w-full rounded bg-slate-100 dark:bg-[#1C202B] mt-6" />
            <div className="h-5 w-11/12 rounded bg-slate-100 dark:bg-[#1C202B]" />
            <div className="h-5 w-4/5 rounded bg-slate-100 dark:bg-[#1C202B]" />
          </div>
        )}

        {!loading && error && (
          <div className="p-6 rounded-xl bg-white dark:bg-[#191D26] border border-slate-200 dark:border-[#272C38]">
            <h2 className="font-display text-[17px] font-semibold text-slate-900 dark:text-slate-100">
              Reader View unavailable for this address
            </h2>
            <p className="mt-1.5 text-[14px] text-slate-600 dark:text-slate-400">
              {error}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={onSwitchToLive}
                className="px-4 py-2 rounded-lg text-[13px] font-medium text-white accent-bg"
              >
                Try Live View
              </button>
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-medium border border-slate-200 dark:border-[#2E3442] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#252934]"
                >
                  Open in new window
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {!loading && data && (
          <article className={serif ? 'font-serif' : 'font-sans'}>
            <header className="mb-8 pb-6 border-b border-slate-200 dark:border-[#252934]">
              <p className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                {data.siteName}
                {data.byline ? ` · ${data.byline}` : ''}
              </p>
              <h1 className="font-display text-[clamp(1.75rem,3vw,2.4rem)] font-semibold text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
                {data.title}
              </h1>
              {data.description && (
                <p className="mt-3 text-[16px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {data.description}
                </p>
              )}
            </header>

            <div
              style={{fontSize: `${fontSize}px`}}
              className="space-y-5 text-slate-800 dark:text-slate-200 leading-[1.72]"
            >
              {data.blocks.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">
                  No main article text could be extracted from this page. Try switching to Live View or opening it in a new window.
                </p>
              ) : (
                data.blocks.map((block, idx) => {
                  if (block.type === 'heading') {
                    return (
                      <h2
                        key={idx}
                        className="font-display font-semibold text-slate-900 dark:text-slate-100 pt-3 leading-snug"
                        style={{fontSize: `${fontSize + (block.level === 1 ? 6 : 3)}px`}}
                      >
                        {block.text}
                      </h2>
                    );
                  }
                  if (block.type === 'quote') {
                    return (
                      <blockquote
                        key={idx}
                        className="px-5 py-3.5 rounded-xl bg-slate-100/80 dark:bg-[#1A1E27] italic text-slate-700 dark:text-slate-300"
                      >
                        {block.text}
                      </blockquote>
                    );
                  }
                  if (block.type === 'list') {
                    return (
                      <p key={idx} className="pl-4 flex gap-2.5">
                        <span className="text-slate-400 select-none">•</span>
                        <span>{block.text}</span>
                      </p>
                    );
                  }
                  return <p key={idx}>{block.text}</p>;
                })
              )}
            </div>

            {data.links.length > 0 && (
              <section className="mt-12 pt-6 border-t border-slate-200 dark:border-[#252934]">
                <h2 className="font-display text-[14px] font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Links on this page
                </h2>
                <div className="grid sm:grid-cols-2 gap-2">
                  {data.links.map((link) => {
                    const safeHref = getSafeExternalUrl(link.url);
                    if (!safeHref) return null;
                    return (
                      <button
                        key={safeHref}
                        type="button"
                        onClick={() => onOpenUrl(safeHref, true)}
                        className="text-left px-3 py-2 rounded-lg border border-slate-200/80 dark:border-[#252934] hover:bg-slate-100 dark:hover:bg-[#1B1F28] transition-colors truncate"
                      >
                        <span className="block text-[13px] font-medium accent-text truncate">
                          {link.label}
                        </span>
                        <span className="block text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                          {getDomainLabel(safeHref)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
