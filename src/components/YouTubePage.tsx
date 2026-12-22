import {useEffect, useState, type FormEvent} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Play,
  Radio,
  Search,
  X,
} from 'lucide-react';

type MediaTab = 'videos' | 'shorts' | 'live';

interface YouTubeVideo {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  published: string;
  thumbnail: string;
  url: string;
  kind?: 'video' | 'short' | 'live';
  isLive?: boolean;
}

interface YouTubePageProps {
  initialQuery: string;
  initialVideoId: string;
  initialTab?: string;
  reloadKey: number;
  onNavigate: (url: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

const TOPICS_BY_TAB: Record<MediaTab, Array<{label: string; query: string}>> = {
  videos: [
    {label: 'Trending', query: 'trending science technology music'},
    {label: 'Music', query: 'official music video 2026'},
    {label: 'Technology', query: 'new technology review 2026'},
    {label: 'Science', query: 'space astronomy documentary'},
    {label: 'Gaming', query: 'gaming highlights trailers'},
    {label: 'News', query: 'world news today'},
  ],
  shorts: [
    {label: 'Trending', query: 'trending shorts'},
    {label: 'Comedy', query: 'funny comedy shorts'},
    {label: 'Tech', query: 'tech gadget shorts'},
    {label: 'Food', query: 'quick recipe cooking shorts'},
    {label: 'Gaming', query: 'gaming clips shorts'},
    {label: 'Music', query: 'music cover shorts'},
  ],
  live: [
    {label: 'All Live', query: 'live stream news music gaming'},
    {label: 'News', query: 'live news broadcast'},
    {label: 'Music', query: 'lofi radio live music'},
    {label: 'Gaming', query: 'gaming live stream'},
    {label: 'Space & Nature', query: 'nasa earth live stream'},
    {label: 'Sports', query: 'sports live'},
  ],
};

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

function normalizeTab(raw?: string): MediaTab {
  const lower = (raw || '').toLowerCase();
  if (lower === 'shorts') return 'shorts';
  if (lower === 'live') return 'live';
  return 'videos';
}

export function YouTubePage({
  initialQuery,
  initialVideoId,
  initialTab,
  reloadKey,
  onNavigate,
  onLoadingChange,
}: YouTubePageProps) {
  const [activeTab, setActiveTab] = useState<MediaTab>(() => normalizeTab(initialTab));
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(
    initialQuery || TOPICS_BY_TAB[normalizeTab(initialTab)][0].query,
  );
  const [selectedVideoId, setSelectedVideoId] = useState(
    VIDEO_ID_RE.test(initialVideoId) ? initialVideoId : '',
  );
  const [selectedTitle, setSelectedTitle] = useState('');
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const nextTab = normalizeTab(initialTab);
    if (initialTab && nextTab !== activeTab) {
      setActiveTab(nextTab);
      if (!initialQuery) {
        setActiveQuery(TOPICS_BY_TAB[nextTab][0].query);
      }
    }
  }, [initialTab]);

  useEffect(() => {
    setSearchInput(initialQuery);
    if (initialQuery) setActiveQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (VIDEO_ID_RE.test(initialVideoId)) {
      setSelectedVideoId(initialVideoId);
    }
  }, [initialVideoId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    onLoadingChange(true);

    fetch(
      `/api/youtube-search?q=${encodeURIComponent(activeQuery)}&type=${encodeURIComponent(activeTab)}`,
    )
      .then(async (res) => {
        const data = (await res.json()) as {videos?: YouTubeVideo[]; error?: string};
        if (!res.ok) throw new Error(data.error || 'Could not load YouTube content.');
        return data.videos ?? [];
      })
      .then((list) => {
        if (!cancelled) setVideos(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to reach YouTube.');
          setVideos([]);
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
  }, [activeQuery, activeTab, reloadKey]);

  const handleSwitchTab = (tab: MediaTab) => {
    setActiveTab(tab);
    setSelectedVideoId('');
    setSelectedTitle('');
    setSearchInput('');
    const nextQuery = TOPICS_BY_TAB[tab][0].query;
    setActiveQuery(nextQuery);
    onNavigate(`dimitris://youtube?tab=${tab}`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setActiveQuery(q);
    onNavigate(`dimitris://youtube?tab=${activeTab}&q=${encodeURIComponent(q)}`);
  };

  const selectedIndex = videos.findIndex((v) => v.videoId === selectedVideoId);
  const selectedVideo = selectedIndex >= 0 ? videos[selectedIndex] : undefined;
  const topics = TOPICS_BY_TAB[activeTab];
  const isShortsView = activeTab === 'shorts';
  const externalSearchUrl =
    activeTab === 'shorts'
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery + ' #shorts')}`
      : activeTab === 'live'
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery)}&sp=EgJAAQ%3D%3D`
        : `https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery)}`;

  const playVideoAt = (index: number) => {
    const item = videos[index];
    if (!item) return;
    setSelectedVideoId(item.videoId);
    setSelectedTitle(item.title);
    onNavigate(
      `dimitris://youtube?tab=${activeTab}&v=${item.videoId}&q=${encodeURIComponent(activeQuery)}`,
    );
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#0F0F12]">
      {/* YouTube top bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-white/95 dark:bg-[#0F0F12]/95 backdrop-blur border-b border-slate-200 dark:border-[#24242A]">
        <button
          type="button"
          onClick={() => handleSwitchTab('videos')}
          className="flex items-center gap-2 shrink-0"
        >
          <span className="w-7 h-5 rounded-md bg-[#FF0000] text-white flex items-center justify-center">
            <Play className="w-3 h-3 fill-current" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
            YouTube
          </span>
        </button>

        <form onSubmit={handleSubmit} className="flex items-center flex-1 max-w-xl min-w-[200px] gap-2">
          <div className="flex-1 flex items-center gap-2.5 h-9 px-4 rounded-full bg-slate-100 dark:bg-[#1B1B20] border border-slate-200 dark:border-[#2E2E36] focus-within:border-[#FF0000] transition-colors">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                activeTab === 'shorts'
                  ? 'Search YouTube Shorts...'
                  : activeTab === 'live'
                    ? 'Search live streams...'
                    : 'Search YouTube videos...'
              }
              aria-label="Search YouTube"
              className="flex-1 min-w-0 bg-transparent text-[13.5px] text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[12.5px] font-medium whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            Search
          </button>
        </form>

        <a
          href={externalSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600 dark:text-slate-300 hover:text-[#FF0000] whitespace-nowrap"
        >
          youtube.com
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-5">
        {/* Primary format tabs: Videos / Shorts / Live */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-[#23232A]">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="YouTube format">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'videos'}
              onClick={() => handleSwitchTab('videos')}
              className={`h-9 px-4 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                activeTab === 'videos'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1D1D24]'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Videos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shorts'}
              onClick={() => handleSwitchTab('shorts')}
              className={`h-9 px-4 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                activeTab === 'shorts'
                  ? 'bg-[#FF0000] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1D1D24]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Shorts
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'live'}
              onClick={() => handleSwitchTab('live')}
              className={`h-9 px-4 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                activeTab === 'live'
                  ? 'bg-[#CC0000] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1D1D24]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Live
            </button>
          </div>

          <a
            href={
              activeTab === 'shorts'
                ? 'https://www.youtube.com/shorts'
                : activeTab === 'live'
                  ? 'https://www.youtube.com/live'
                  : 'https://www.youtube.com'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="text-[12px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#FF0000] inline-flex items-center gap-1"
          >
            Open YouTube {activeTab === 'shorts' ? 'Shorts' : activeTab === 'live' ? 'Live' : 'Home'}
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Topic chips */}
        <div className="flex items-center gap-2 overflow-x-auto browser-scroll pb-4 mb-2">
          {topics.map((topic) => {
            const active = activeQuery === topic.query;
            return (
              <button
                key={topic.label}
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveQuery(topic.query);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#1E1E24] dark:text-slate-300 dark:hover:bg-[#2A2A32]'
                }`}
              >
                {topic.label}
              </button>
            );
          })}
        </div>

        {/* Embedded Player */}
        {selectedVideoId && (
          <section className="mb-8 rounded-2xl overflow-hidden bg-slate-50 dark:bg-[#17171C] border border-slate-200 dark:border-[#26262E]">
            {isShortsView ? (
              <div className="py-5 px-4 flex flex-col items-center bg-black/95">
                <div className="flex items-center justify-center gap-4 w-full">
                  <button
                    type="button"
                    disabled={selectedIndex <= 0}
                    onClick={() => playVideoAt(selectedIndex - 1)}
                    aria-label="Previous Short"
                    className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-30 text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="relative w-full max-w-[330px] aspect-[9/16] max-h-[68vh] rounded-xl overflow-hidden bg-black shadow-2xl">
                    <iframe
                      key={selectedVideoId}
                      src={`https://www.youtube-nocookie.com/embed/${selectedVideoId}?autoplay=1&rel=0&playsinline=1`}
                      title={selectedVideo?.title || selectedTitle || 'YouTube Short player'}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="w-full h-full border-0"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={selectedIndex < 0 || selectedIndex >= videos.length - 1}
                    onClick={() => playVideoAt(selectedIndex + 1)}
                    aria-label="Next Short"
                    className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-30 text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative w-full aspect-video bg-black">
                <iframe
                  key={selectedVideoId}
                  src={`https://www.youtube-nocookie.com/embed/${selectedVideoId}?autoplay=1&rel=0`}
                  title={selectedVideo?.title || selectedTitle || 'YouTube video player'}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="w-full h-full border-0"
                />
              </div>
            )}

            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {(activeTab === 'live' || selectedVideo?.isLive) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#CC0000] text-white text-[10.5px] font-semibold uppercase tracking-wide shrink-0">
                      <Radio className="w-3 h-3" />
                      Live
                    </span>
                  )}
                  <h2 className="font-display text-[17px] font-semibold text-slate-900 dark:text-white truncate">
                    {selectedVideo?.title || selectedTitle || 'Now playing'}
                  </h2>
                </div>
                {selectedVideo && (
                  <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedVideo.channel}
                    {selectedVideo.views ? ` · ${selectedVideo.views}` : ''}
                    {selectedVideo.published ? ` · ${selectedVideo.published}` : ''}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={
                    isShortsView
                      ? `https://www.youtube.com/shorts/${selectedVideoId}`
                      : `https://www.youtube.com/watch?v=${selectedVideoId}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2E2E38] text-[12px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-[#23232B]"
                >
                  Open on YouTube
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedVideoId('')}
                  aria-label="Close player"
                  className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#25252E] inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Close
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Loading skeletons */}
        {loading && (
          isShortsView ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="space-y-2 animate-pulse">
                  <div className="aspect-[9/16] rounded-xl bg-slate-200 dark:bg-[#22222A]" />
                  <div className="h-3.5 w-5/6 rounded bg-slate-200 dark:bg-[#22222A]" />
                  <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-[#1B1B22]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="space-y-2.5 animate-pulse">
                  <div className="aspect-video rounded-xl bg-slate-200 dark:bg-[#22222A]" />
                  <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-[#22222A]" />
                  <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-[#1B1B22]" />
                </div>
              ))}
            </div>
          )
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#18181F] border border-slate-200 dark:border-[#282832]">
            <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100">{error}</p>
            <a
              href={externalSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#FF0000] hover:underline"
            >
              Open search directly on YouTube
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && videos.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-display text-[17px] font-semibold text-slate-900 dark:text-slate-100">
              No {activeTab === 'shorts' ? 'Shorts' : activeTab === 'live' ? 'live streams' : 'videos'} loaded for &ldquo;{activeQuery}&rdquo;
            </p>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1">
              Try another keyword or topic above.
            </p>
          </div>
        )}

        {/* Shorts Vertical Grid */}
        {!loading && !error && videos.length > 0 && isShortsView && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-x-4 gap-y-6">
            {videos.map((v, idx) => {
              const isPlaying = v.videoId === selectedVideoId;
              return (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => playVideoAt(idx)}
                  className="group text-left flex flex-col"
                >
                  <div
                    className={`relative w-full aspect-[9/16] rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D1D24] ${
                      isPlaying ? 'ring-2 ring-[#FF0000]' : ''
                    }`}
                  >
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                      <Flame className="w-2.5 h-2.5 text-[#FF4444]" />
                      Short
                    </span>
                  </div>
                  <h3 className="mt-2 text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#FF0000] transition-colors">
                    {v.title}
                  </h3>
                  {v.views && (
                    <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                      {v.views}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Videos & Live Horizontal Grid */}
        {!loading && !error && videos.length > 0 && !isShortsView && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-7">
            {videos.map((v, idx) => {
              const isPlaying = v.videoId === selectedVideoId;
              const isLive = Boolean(v.isLive || activeTab === 'live');
              return (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => playVideoAt(idx)}
                  className="group text-left flex flex-col"
                >
                  <div
                    className={`relative w-full aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D1D24] ${
                      isPlaying ? 'ring-2 ring-[#FF0000]' : ''
                    }`}
                  >
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    {isLive ? (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#CC0000] text-white text-[10.5px] font-semibold uppercase tracking-wide inline-flex items-center gap-1">
                        <Radio className="w-3 h-3" />
                        Live
                      </span>
                    ) : v.duration ? (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono tabular-nums">
                        {v.duration}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-2.5 text-[13.5px] font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#FF0000] transition-colors">
                    {v.title}
                  </h3>
                  <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400 truncate">
                    {v.channel}
                    {v.views ? ` · ${v.views}` : ''}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
