import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Ban, Megaphone, ShieldAlert, X} from 'lucide-react';
import type {
  Bookmark,
  BrowserPolicy,
  BrowserProfile,
  BrowserSettings,
  BrowserTab,
  DownloadEntry,
  HistoryEntry,
  Shortcut,
  WallpaperId,
} from './types/browser';
import {
  DEFAULT_SHORTCUTS,
  INTERNAL_PAGES,
  buildSearchUrl,
  generateId,
  getDefaultTitleForUrl,
  getQueryParam,
  getSearchQueryFromUrl,
  isDomainBlocked,
  isInternalUrl,
  isMapsInternalUrl,
  isProtectedAdminIdentifier,
  isSearchUrl,
  isYouTubeInternalUrl,
  loadActiveProfileId,
  loadBookmarks,
  loadDownloads,
  loadHistory,
  loadProfiles,
  loadSettings,
  loadShortcuts,
  normalizeAccountIdentifier,
  resolveOmniboxInput,
  saveActiveProfileId,
  saveBookmarks,
  saveDownloads,
  saveHistory,
  saveProfiles,
  saveSettings,
  saveShortcuts,
  triggerFileDownload,
} from './lib/browserUtils';
import {TabStrip} from './components/TabStrip';
import {Toolbar} from './components/Toolbar';
import {BookmarksBar} from './components/BookmarksBar';
import {NewTabPage} from './components/NewTabPage';
import {GoogleHomePage} from './components/GoogleHomePage';
import {GoogleHubPage} from './components/GoogleHubPage';
import {YouTubePage} from './components/YouTubePage';
import {GoogleMapsPage} from './components/GoogleMapsPage';
import {GoogleNewsPage} from './components/GoogleNewsPage';
import {MailHubPage} from './components/MailHubPage';
import {AccountModal} from './components/AccountModal';
import {AdminPanelPage} from './components/AdminPanelPage';
import {SearchResultsPage} from './components/SearchResultsPage';
import {ReaderView} from './components/ReaderView';
import {WebViewport} from './components/WebViewport';
import {
  BookmarksPage,
  DownloadsPage,
  HistoryPage,
  SettingsPage,
} from './components/InternalPages';

function createTab(url: string = INTERNAL_PAGES.newtab, viewMode: 'live' | 'reader' = 'live'): BrowserTab {
  return {
    id: generateId('tab'),
    url,
    title: getDefaultTitleForUrl(url),
    pinned: false,
    history: [url],
    historyIndex: 0,
    loading: false,
    viewMode,
    zoom: 100,
    reloadKey: 0,
  };
}

export default function App() {
  const [settings, setSettings] = useState<BrowserSettings>(() => loadSettings());
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => loadBookmarks());
  const [shortcuts, setShortcuts] = useState<Shortcut[]>(() => loadShortcuts());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [downloads, setDownloads] = useState<DownloadEntry[]>(() => loadDownloads());
  const [profiles, setProfiles] = useState<BrowserProfile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => loadActiveProfileId());
  const [showAccountModal, setShowAccountModal] = useState(false);
  // Admin session token lives strictly in memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [policy, setPolicy] = useState<BrowserPolicy | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createTab(INTERNAL_PAGES.newtab)]);
  const [activeTabId, setActiveTabId] = useState<string>(() => '');
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );
  const omniboxRef = useRef<HTMLInputElement | null>(null);

  // Initialize activeTabId once tabs are ready
  const effectiveActiveTabId = useMemo(() => {
    if (activeTabId && tabs.some((t) => t.id === activeTabId)) return activeTabId;
    return tabs[0]?.id ?? '';
  }, [activeTabId, tabs]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === effectiveActiveTabId) ?? tabs[0],
    [tabs, effectiveActiveTabId],
  );

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0],
    [profiles, activeProfileId],
  );

  const activeBan = useMemo(() => {
    if (!policy?.bannedAccounts?.length || !activeProfile) return null;
    if (
      isProtectedAdminIdentifier(activeProfile.id) ||
      isProtectedAdminIdentifier(activeProfile.name) ||
      isProtectedAdminIdentifier(activeProfile.email)
    ) {
      return null;
    }
    const nameNorm = normalizeAccountIdentifier(activeProfile.name);
    const emailNorm = normalizeAccountIdentifier(activeProfile.email);
    return (
      policy.bannedAccounts.find((b) => {
        const banNorm = normalizeAccountIdentifier(b.identifier);
        return banNorm === nameNorm || (Boolean(emailNorm) && banNorm === emailNorm);
      }) ?? null
    );
  }, [policy, activeProfile]);

  // Track system dark preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveDark =
    settings.theme === 'dark' || (settings.theme === 'system' && systemDark);

  // Sync theme & accent attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (effectiveDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', settings.accent);
  }, [effectiveDark, settings.accent]);

  // Persist user data
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveBookmarks(bookmarks), [bookmarks]);
  useEffect(() => saveShortcuts(shortcuts), [shortcuts]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveDownloads(downloads), [downloads]);
  useEffect(() => saveProfiles(profiles), [profiles]);
  useEffect(() => saveActiveProfileId(activeProfileId), [activeProfileId]);

  // Fetch global browser policy from server
  useEffect(() => {
    let active = true;
    fetch('/api/browser-policy')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BrowserPolicy | null) => {
        if (active && data) setPolicy(data);
      })
      .catch(() => {
        // Ignore transient fetch issues
      });
    return () => {
      active = false;
    };
  }, []);

  // Record page title in browser window title
  useEffect(() => {
    if (!activeTab) return;
    if (activeTab.url === INTERNAL_PAGES.newtab) {
      document.title = 'dimitrisandr16 browser';
    } else {
      document.title = `${activeTab.title} — dimitrisandr16 browser`;
    }
  }, [activeTab]);

  const recordHistory = useCallback((url: string, title: string) => {
    if (url === INTERNAL_PAGES.newtab || url === INTERNAL_PAGES.history) return;
    setHistory((prev) => {
      const top = prev[0];
      if (top && top.url === url && Date.now() - top.visitedAt < 4000) return prev;
      return [
        {
          id: generateId('his'),
          url,
          title: title || getDefaultTitleForUrl(url),
          visitedAt: Date.now(),
        },
        ...prev,
      ].slice(0, 300);
    });
  }, []);

  const navigateTab = useCallback(
    (tabId: string, rawInput: string, options?: {readerMode?: boolean}) => {
      const targetUrl = resolveOmniboxInput(rawInput);
      const nextTitle = getDefaultTitleForUrl(targetUrl);
      const viewMode = options?.readerMode && !isInternalUrl(targetUrl) ? 'reader' : 'live';

      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== tabId) return tab;
          const nextHistory = tab.history.slice(0, tab.historyIndex + 1);
          if (nextHistory[nextHistory.length - 1] !== targetUrl) {
            nextHistory.push(targetUrl);
          }
          return {
            ...tab,
            url: targetUrl,
            title: nextTitle,
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
            viewMode,
            reloadKey: tab.reloadKey + 1,
            loading: !isInternalUrl(targetUrl) || isSearchUrl(targetUrl),
          };
        }),
      );
      recordHistory(targetUrl, nextTitle);
    },
    [recordHistory],
  );

  const openInNewTab = useCallback(
    (rawUrl: string = INTERNAL_PAGES.newtab, options?: {readerMode?: boolean}) => {
      const resolved = resolveOmniboxInput(rawUrl);
      const tab = createTab(
        resolved,
        options?.readerMode && !isInternalUrl(resolved) ? 'reader' : 'live',
      );
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(tab.id);
      recordHistory(resolved, tab.title);
    },
    [recordHistory],
  );

  const closeTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length <= 1) {
          const fresh = createTab(INTERNAL_PAGES.newtab);
          setActiveTabId(fresh.id);
          return [fresh];
        }
        const idx = prev.findIndex((t) => t.id === tabId);
        const next = prev.filter((t) => t.id !== tabId);
        if (tabId === effectiveActiveTabId) {
          const fallback = next[Math.min(idx, next.length - 1)] ?? next[0];
          setActiveTabId(fallback.id);
        }
        return next;
      });
    },
    [effectiveActiveTabId],
  );

  const goBack = useCallback(() => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== effectiveActiveTabId || tab.historyIndex <= 0) return tab;
        const nextIndex = tab.historyIndex - 1;
        const nextUrl = tab.history[nextIndex];
        return {
          ...tab,
          url: nextUrl,
          title: getDefaultTitleForUrl(nextUrl),
          historyIndex: nextIndex,
          reloadKey: tab.reloadKey + 1,
        };
      }),
    );
  }, [effectiveActiveTabId]);

  const goForward = useCallback(() => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== effectiveActiveTabId || tab.historyIndex >= tab.history.length - 1) {
          return tab;
        }
        const nextIndex = tab.historyIndex + 1;
        const nextUrl = tab.history[nextIndex];
        return {
          ...tab,
          url: nextUrl,
          title: getDefaultTitleForUrl(nextUrl),
          historyIndex: nextIndex,
          reloadKey: tab.reloadKey + 1,
        };
      }),
    );
  }, [effectiveActiveTabId]);

  const reloadActiveTab = useCallback(() => {
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === effectiveActiveTabId
          ? {...tab, reloadKey: tab.reloadKey + 1, loading: !isInternalUrl(tab.url) || isSearchUrl(tab.url)}
          : tab,
      ),
    );
  }, [effectiveActiveTabId]);

  const stopActiveTab = useCallback(() => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === effectiveActiveTabId ? {...tab, loading: false} : tab)),
    );
  }, [effectiveActiveTabId]);

  const togglePin = useCallback((tabId: string) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? {...t, pinned: !t.pinned} : t)));
  }, []);

  const duplicateTab = useCallback((tabId: string) => {
    setTabs((prev) => {
      const source = prev.find((t) => t.id === tabId);
      if (!source) return prev;
      const copy: BrowserTab = {
        ...source,
        id: generateId('tab'),
        pinned: false,
      };
      setActiveTabId(copy.id);
      return [...prev, copy];
    });
  }, []);

  const closeOtherTabs = useCallback((tabId: string) => {
    setTabs((prev) => prev.filter((t) => t.id === tabId || t.pinned));
    setActiveTabId(tabId);
  }, []);

  const isCurrentBookmarked = useMemo(() => {
    if (!activeTab) return false;
    return bookmarks.some((b) => b.url === activeTab.url);
  }, [activeTab, bookmarks]);

  const toggleBookmarkForActiveTab = useCallback(() => {
    if (!activeTab || activeTab.url === INTERNAL_PAGES.newtab || isSearchUrl(activeTab.url)) {
      return;
    }
    setBookmarks((prev) => {
      const exists = prev.find((b) => b.url === activeTab.url);
      if (exists) return prev.filter((b) => b.url !== activeTab.url);
      return [
        {
          id: generateId('bm'),
          title: activeTab.title || getDefaultTitleForUrl(activeTab.url),
          url: activeTab.url,
          folder: 'General',
          createdAt: Date.now(),
        },
        ...prev,
      ];
    });
  }, [activeTab]);

  const updateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: effectiveDark ? 'light' : 'dark',
    }));
  }, [effectiveDark]);

  const handleAddProfile = useCallback((name: string, email: string, color: string) => {
    const profile: BrowserProfile = {
      id: generateId('prof'),
      name,
      email,
      color,
    };
    setProfiles((prev) => [...prev, profile]);
    setActiveProfileId(profile.id);
  }, []);

  const handleUpdateProfile = useCallback(
    (id: string, patch: Partial<Pick<BrowserProfile, 'name' | 'email' | 'color' | 'avatarUrl'>>) => {
      setProfiles((prev) => prev.map((p) => (p.id === id ? {...p, ...patch} : p)));
    },
    [],
  );

  const handleRemoveProfile = useCallback(
    (id: string) => {
      setProfiles((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((p) => p.id !== id);
        if (activeProfileId === id) {
          setActiveProfileId(next[0].id);
        }
        return next;
      });
    },
    [activeProfileId],
  );

  const addDownloadRecord = useCallback(
    (filename: string, content: string, mimeType: string, sourceUrl: string) => {
      triggerFileDownload(filename, content, mimeType);
      const sizeBytes = new Blob([content], {type: mimeType}).size;
      setDownloads((prev) => [
        {
          id: generateId('dl'),
          filename,
          sourceUrl,
          mimeType,
          sizeBytes,
          createdAt: Date.now(),
          content,
        },
        ...prev,
      ]);
    },
    [],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'l') {
        e.preventDefault();
        omniboxRef.current?.focus();
        omniboxRef.current?.select();
      } else if (mod && key === 't') {
        e.preventDefault();
        openInNewTab(INTERNAL_PAGES.newtab);
      } else if (mod && key === 'w') {
        e.preventDefault();
        if (activeTab) closeTab(activeTab.id);
      } else if (mod && key === 'r') {
        e.preventDefault();
        reloadActiveTab();
      } else if (mod && key === 'd') {
        e.preventDefault();
        toggleBookmarkForActiveTab();
      } else if (mod && key === 'h') {
        e.preventDefault();
        if (activeTab) navigateTab(activeTab.id, INTERNAL_PAGES.history);
      } else if (mod && key === 'b') {
        e.preventDefault();
        updateSettings({showBookmarksBar: !settings.showBookmarksBar});
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        goForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    closeTab,
    goBack,
    goForward,
    navigateTab,
    openInNewTab,
    reloadActiveTab,
    settings.showBookmarksBar,
    toggleBookmarkForActiveTab,
    updateSettings,
  ]);

  if (!activeTab) return null;

  const setTabLoading = (tabId: string, loading: boolean) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId && t.loading !== loading ? {...t, loading} : t)));
  };

  const setTabTitle = (tabId: string, title: string) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? {...t, title} : t)));
  };

  const renderViewport = () => {
    const lower = activeTab.url.toLowerCase();

    if (lower === INTERNAL_PAGES.newtab) {
      return (
        <NewTabPage
          settings={settings}
          shortcuts={shortcuts}
          onNavigate={(url) => navigateTab(activeTab.id, url)}
          onAddShortcut={(title, url) =>
            setShortcuts((prev) => [...prev, {id: generateId('sc'), title, url}])
          }
          onRemoveShortcut={(id) =>
            setShortcuts((prev) => prev.filter((s) => s.id !== id))
          }
          onChangeWallpaper={(wallpaper: WallpaperId) => updateSettings({wallpaper})}
        />
      );
    }

    if (lower === INTERNAL_PAGES.google) {
      return (
        <GoogleHomePage
          onSearch={(url) => navigateTab(activeTab.id, url)}
        />
      );
    }

    if (lower === INTERNAL_PAGES.googleApps) {
      if (policy && !policy.allowGoogleHub) {
        return (
          <div className="w-full h-full flex items-center justify-center p-6 bg-white dark:bg-[#12141A]">
            <div className="max-w-md text-center space-y-3">
              <ShieldAlert className="w-8 h-8 mx-auto text-amber-500" />
              <h2 className="font-display text-[20px] font-semibold text-slate-900 dark:text-slate-100">
                Hub disabled by administrator
              </h2>
              <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
                The Google &amp; YouTube Sites directory is currently turned off in Admin Panel policies.
              </p>
              <button
                type="button"
                onClick={() => navigateTab(activeTab.id, INTERNAL_PAGES.newtab)}
                className="mt-2 h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium"
              >
                Return to New Tab
              </button>
            </div>
          </div>
        );
      }
      return (
        <GoogleHubPage
          onNavigate={(url) => navigateTab(activeTab.id, url)}
        />
      );
    }

    if (isYouTubeInternalUrl(activeTab.url)) {
      return (
        <YouTubePage
          initialQuery={getQueryParam(activeTab.url, 'q')}
          initialVideoId={getQueryParam(activeTab.url, 'v')}
          initialTab={getQueryParam(activeTab.url, 'tab')}
          reloadKey={activeTab.reloadKey}
          onNavigate={(url) => navigateTab(activeTab.id, url)}
          onLoadingChange={(loading) => setTabLoading(activeTab.id, loading)}
        />
      );
    }

    if (isMapsInternalUrl(activeTab.url)) {
      return (
        <GoogleMapsPage
          initialQuery={getQueryParam(activeTab.url, 'q')}
        />
      );
    }

    if (lower === INTERNAL_PAGES.news) {
      return (
        <GoogleNewsPage
          reloadKey={activeTab.reloadKey}
          onOpenUrl={(url, readerMode) => navigateTab(activeTab.id, url, {readerMode})}
          onLoadingChange={(loading) => setTabLoading(activeTab.id, loading)}
        />
      );
    }

    if (lower === INTERNAL_PAGES.mail) {
      return (
        <MailHubPage
          profiles={profiles}
          activeProfileId={activeProfile.id}
          onSelectProfile={setActiveProfileId}
          onAddProfile={handleAddProfile}
          onRemoveProfile={handleRemoveProfile}
        />
      );
    }

    if (isSearchUrl(activeTab.url)) {
      const q = getSearchQueryFromUrl(activeTab.url);
      return (
        <SearchResultsPage
          query={q}
          defaultEngine={policy?.defaultSearchEngine ?? settings.searchEngine}
          reloadKey={activeTab.reloadKey}
          onSearchAgain={(nextQuery) => navigateTab(activeTab.id, buildSearchUrl(nextQuery))}
          onOpenUrl={(url, readerMode) => navigateTab(activeTab.id, url, {readerMode})}
          onLoadingChange={(loading) => setTabLoading(activeTab.id, loading)}
        />
      );
    }

    if (lower === INTERNAL_PAGES.bookmarks) {
      return (
        <BookmarksPage
          bookmarks={bookmarks}
          onNavigate={(url) => navigateTab(activeTab.id, url)}
          onAddBookmark={(title, url, folder) =>
            setBookmarks((prev) => [
              {id: generateId('bm'), title, url, folder, createdAt: Date.now()},
              ...prev,
            ])
          }
          onDeleteBookmark={(id) =>
            setBookmarks((prev) => prev.filter((b) => b.id !== id))
          }
          onImportBookmarks={(items) =>
            setBookmarks((prev) => {
              const seen = new Set(prev.map((b) => b.url));
              const fresh = items.filter((i) => !seen.has(i.url));
              return [...fresh, ...prev];
            })
          }
          onExportBookmarks={() =>
            addDownloadRecord(
              'dimitrisandr16-bookmarks.json',
              JSON.stringify(bookmarks, null, 2),
              'application/json',
              INTERNAL_PAGES.bookmarks,
            )
          }
        />
      );
    }

    if (lower === INTERNAL_PAGES.history) {
      return (
        <HistoryPage
          history={history}
          onNavigate={(url) => navigateTab(activeTab.id, url)}
          onDeleteEntry={(id) => setHistory((prev) => prev.filter((h) => h.id !== id))}
          onClearHistory={() => setHistory([])}
        />
      );
    }

    if (lower === INTERNAL_PAGES.downloads) {
      return (
        <DownloadsPage
          downloads={downloads}
          onDeleteDownload={(id) => setDownloads((prev) => prev.filter((d) => d.id !== id))}
          onClearDownloads={() => setDownloads([])}
        />
      );
    }

    if (lower === INTERNAL_PAGES.settings) {
      return (
        <SettingsPage
          settings={settings}
          onUpdateSettings={updateSettings}
          onClearAllData={() => {
            setHistory([]);
            setDownloads([]);
            setShortcuts(DEFAULT_SHORTCUTS);
          }}
        />
      );
    }

    if (lower === INTERNAL_PAGES.admin) {
      return (
        <AdminPanelPage
          adminToken={adminToken}
          activeProfile={activeProfile}
          profiles={profiles}
          tabsCount={tabs.length}
          bookmarksCount={bookmarks.length}
          historyCount={history.length}
          downloadsCount={downloads.length}
          onTokenChange={setAdminToken}
          onPolicyUpdated={(nextPolicy) => setPolicy(nextPolicy)}
          onRemoveProfile={handleRemoveProfile}
          onExportSnapshot={() =>
            addDownloadRecord(
              'dimitrisandr16-snapshot.json',
              JSON.stringify(
                {
                  exportedAt: new Date().toISOString(),
                  profiles,
                  bookmarks,
                  historyCount: history.length,
                  downloadsCount: downloads.length,
                  settings,
                },
                null,
                2,
              ),
              'application/json',
              INTERNAL_PAGES.admin,
            )
          }
        />
      );
    }

    // Enforce admin policy for external sites and blocked domains
    if (policy && !policy.allowExternalSites) {
      return (
        <div className="w-full h-full flex items-center justify-center p-6 bg-white dark:bg-[#12141A]">
          <div className="max-w-md text-center space-y-3">
            <ShieldAlert className="w-9 h-9 mx-auto text-amber-500" />
            <h2 className="font-display text-[20px] font-semibold text-slate-900 dark:text-slate-100">
              External browsing disabled
            </h2>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
              The administrator has restricted browsing to built-in pages only.
            </p>
            <button
              type="button"
              onClick={() => navigateTab(activeTab.id, INTERNAL_PAGES.newtab)}
              className="mt-2 h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium"
            >
              Return to New Tab
            </button>
          </div>
        </div>
      );
    }

    const blockedRule = policy ? isDomainBlocked(activeTab.url, policy.blockedDomains) : null;
    if (blockedRule) {
      return (
        <div className="w-full h-full flex items-center justify-center p-6 bg-white dark:bg-[#12141A]">
          <div className="max-w-md text-center space-y-3">
            <ShieldAlert className="w-9 h-9 mx-auto text-rose-500" />
            <h2 className="font-display text-[20px] font-semibold text-slate-900 dark:text-slate-100">
              Site blocked by administrator
            </h2>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
              Access to <span className="font-mono font-medium text-slate-700 dark:text-slate-200">{blockedRule}</span> is blocked by dimitrisandr16 browser policy.
            </p>
            <button
              type="button"
              onClick={() => navigateTab(activeTab.id, INTERNAL_PAGES.newtab)}
              className="mt-2 h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium"
            >
              Return to New Tab
            </button>
          </div>
        </div>
      );
    }

    if (activeTab.viewMode === 'reader' && (!policy || policy.allowReaderMode)) {
      return (
        <ReaderView
          url={activeTab.url}
          fontSize={settings.readerFontSize}
          serif={settings.readerSerif}
          reloadKey={activeTab.reloadKey}
          onChangeFontSize={(readerFontSize) => updateSettings({readerFontSize})}
          onToggleSerif={() => updateSettings({readerSerif: !settings.readerSerif})}
          onSwitchToLive={() =>
            setTabs((prev) =>
              prev.map((t) => (t.id === activeTab.id ? {...t, viewMode: 'live'} : t)),
            )
          }
          onOpenUrl={(url, readerMode) => navigateTab(activeTab.id, url, {readerMode})}
          onTitleResolved={(title) => setTabTitle(activeTab.id, title)}
          onLoadingChange={(loading) => setTabLoading(activeTab.id, loading)}
          onSaveArticle={(filename, content, sourceUrl) =>
            addDownloadRecord(filename, content, 'text/plain;charset=utf-8', sourceUrl)
          }
        />
      );
    }

    return (
      <WebViewport
        url={activeTab.url}
        zoom={activeTab.zoom}
        reloadKey={activeTab.reloadKey}
        onSwitchToReader={() => {
          if (policy && !policy.allowReaderMode) return;
          setTabs((prev) =>
            prev.map((t) => (t.id === activeTab.id ? {...t, viewMode: 'reader'} : t)),
          );
        }}
        onLoadingChange={(loading) => setTabLoading(activeTab.id, loading)}
      />
    );
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#EDEFF3] dark:bg-[#0E1015] text-slate-900 dark:text-slate-100">
      <TabStrip
        tabs={tabs}
        activeTabId={activeTab.id}
        compact={settings.compactTabs}
        onSelectTab={setActiveTabId}
        onCloseTab={closeTab}
        onNewTab={() => openInNewTab(INTERNAL_PAGES.newtab)}
        onTogglePin={togglePin}
        onDuplicateTab={duplicateTab}
        onCloseOtherTabs={closeOtherTabs}
      />

      <Toolbar
        activeTab={activeTab}
        omniboxRef={omniboxRef}
        bookmarks={bookmarks}
        history={history}
        downloadsCount={downloads.length}
        isBookmarked={isCurrentBookmarked}
        effectiveDark={effectiveDark}
        themeMode={settings.theme}
        activeProfile={activeProfile}
        onBack={goBack}
        onForward={goForward}
        onReload={reloadActiveTab}
        onStop={stopActiveTab}
        onHome={() => navigateTab(activeTab.id, settings.homepage)}
        onNavigate={(input) => navigateTab(activeTab.id, input)}
        onToggleBookmark={toggleBookmarkForActiveTab}
        onToggleReaderMode={() =>
          setTabs((prev) =>
            prev.map((t) =>
              t.id === activeTab.id
                ? {...t, viewMode: t.viewMode === 'reader' ? 'live' : 'reader'}
                : t,
            ),
          )
        }
        onZoomChange={(zoom) =>
          setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? {...t, zoom} : t)))
        }
        onOpenInternal={(url) => navigateTab(activeTab.id, url)}
        onNewTab={() => openInNewTab(INTERNAL_PAGES.newtab)}
        onToggleTheme={toggleTheme}
        onOpenAccounts={() => setShowAccountModal(true)}
      />

      {settings.showBookmarksBar && (
        <BookmarksBar
          bookmarks={bookmarks}
          onNavigate={(url) => navigateTab(activeTab.id, url)}
          onOpenInNewTab={(url) => openInNewTab(url)}
        />
      )}

      {policy?.announcements
        ?.filter((a) => a.active && !dismissedIds.includes(a.id))
        .slice(0, 2)
        .map((ann) => {
          const style =
            ann.severity === 'urgent'
              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200/90 dark:border-rose-900/70 text-rose-900 dark:text-rose-200'
              : ann.severity === 'warning'
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200/90 dark:border-amber-900/70 text-amber-900 dark:text-amber-200'
                : 'bg-blue-50 dark:bg-blue-950/50 border-blue-200/80 dark:border-blue-900/60 text-blue-900 dark:text-blue-200';
          return (
            <div
              key={ann.id}
              className={`px-4 py-1.5 border-b flex items-center justify-between gap-3 text-[12.5px] ${style}`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                <strong className="font-semibold shrink-0">{ann.title}:</strong>
                <span className="truncate">{ann.message}</span>
              </span>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, ann.id])}
                aria-label="Dismiss announcement"
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}

      <main className="relative flex-1 min-h-0 overflow-hidden bg-white dark:bg-[#12141A]">
        {activeBan && activeTab.url.toLowerCase() !== INTERNAL_PAGES.admin ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-white dark:bg-[#12141A]">
            <div className="max-w-md w-full p-7 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 text-center space-y-3">
              <span className="w-12 h-12 mx-auto rounded-full bg-rose-100 dark:bg-rose-950/70 flex items-center justify-center">
                <Ban className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </span>
              <h2 className="font-display text-[22px] font-semibold text-slate-900 dark:text-slate-100">
                Account banned
              </h2>
              <p className="text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                The account <strong className="font-mono">{activeProfile.email || activeProfile.name}</strong> has been suspended by the administrator.
              </p>
              <p className="text-[12.5px] text-rose-700 dark:text-rose-300 font-medium">
                Reason: {activeBan.reason}
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAccountModal(true)}
                  className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium"
                >
                  Switch account
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab(activeTab.id, INTERNAL_PAGES.admin)}
                  className="h-9 px-4 rounded-lg border border-slate-300 dark:border-[#343A4A] text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E232E]"
                >
                  Admin login
                </button>
              </div>
            </div>
          </div>
        ) : (
          renderViewport()
        )}
      </main>

      {showAccountModal && (
        <AccountModal
          profiles={profiles}
          activeProfileId={activeProfile.id}
          onSelectProfile={setActiveProfileId}
          onAddProfile={handleAddProfile}
          onUpdateProfile={handleUpdateProfile}
          onRemoveProfile={handleRemoveProfile}
          onOpenMail={() => navigateTab(activeTab.id, INTERNAL_PAGES.mail)}
          onOpenAdmin={() => navigateTab(activeTab.id, INTERNAL_PAGES.admin)}
          onClose={() => setShowAccountModal(false)}
        />
      )}
    </div>
  );
}
