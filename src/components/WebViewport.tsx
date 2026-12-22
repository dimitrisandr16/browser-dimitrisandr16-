import {useEffect, useState} from 'react';
import {BookOpen, ExternalLink, Info, X} from 'lucide-react';
import {getDomainLabel, getSafeExternalUrl} from '../lib/browserUtils';

interface WebViewportProps {
  url: string;
  zoom: number;
  reloadKey: number;
  onSwitchToReader: () => void;
  onLoadingChange: (loading: boolean) => void;
}

export function WebViewport({
  url,
  zoom,
  reloadKey,
  onSwitchToReader,
  onLoadingChange,
}: WebViewportProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const safeUrl = getSafeExternalUrl(url);

  useEffect(() => {
    setBannerDismissed(false);
    onLoadingChange(true);
    const timer = window.setTimeout(() => onLoadingChange(false), 1800);
    return () => window.clearTimeout(timer);
  }, [url, reloadKey]);

  if (!safeUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white dark:bg-[#12141A] p-6">
        <div className="max-w-md text-center">
          <h2 className="font-display text-[18px] font-semibold text-slate-900 dark:text-slate-100">
            Unsupported address
          </h2>
          <p className="mt-1.5 text-[14px] text-slate-600 dark:text-slate-400">
            dimitrisandr16 browser only opens standard HTTP and HTTPS websites.
          </p>
        </div>
      </div>
    );
  }

  const scale = zoom / 100;

  return (
    <div className="relative w-full h-full flex flex-col bg-white dark:bg-[#12141A]">
      {!bannerDismissed && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-slate-50 dark:bg-[#181C24] border-b border-slate-200 dark:border-[#262B38] text-[12.5px]">
          <div className="flex items-center gap-2 min-w-0 text-slate-600 dark:text-slate-300">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              If <strong className="font-medium text-slate-900 dark:text-slate-100">{getDomainLabel(safeUrl)}</strong> blocks embedded viewing, switch to Reader View.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchToReader}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium text-white accent-bg whitespace-nowrap"
            >
              <BookOpen className="w-3 h-3" />
              Reader View
            </button>
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#2E3442] hover:bg-slate-100 dark:hover:bg-[#242834] whitespace-nowrap"
            >
              Open external
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss notice"
              className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="relative flex-1 w-full overflow-hidden bg-white">
        <iframe
          key={`${safeUrl}-${reloadKey}`}
          src={safeUrl}
          title={getDomainLabel(safeUrl)}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          onLoad={() => onLoadingChange(false)}
          style={
            zoom !== 100
              ? {
                  width: `${100 / scale}%`,
                  height: `${100 / scale}%`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }
              : undefined
          }
          className="w-full h-full border-0 bg-white"
        />
      </div>
    </div>
  );
}
