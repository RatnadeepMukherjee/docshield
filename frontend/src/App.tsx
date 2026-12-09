import { useCallback, useEffect, useRef, useState } from 'react';
import { HistoryView } from './components/HistoryView';
import { LandingPage } from './components/LandingPage';
import { ScanView } from './components/ScanView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { checkApiConnection } from './lib/api';
import {
  clearHistoryStorage,
  loadApiBase,
  loadHistory,
  loadSidebarCollapsed,
  loadTheme,
  saveApiBase,
  saveHistory,
  saveSidebarCollapsed,
  saveTheme,
} from './lib/storage';
import type {
  ApiConnectionStatus,
  NavPage,
  ScanHistoryEntry,
  ScanResponse,
  ThemeMode,
} from './types/scan';

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [activePage, setActivePage] = useState<NavPage>('scan');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadSidebarCollapsed()
  );
  const [apiBase, setApiBase] = useState<string>(() => loadApiBase());
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>('checking');
  const [history, setHistory] = useState<ScanHistoryEntry[]>(() => loadHistory());
  const [activeScan, setActiveScan] = useState<ScanHistoryEntry | null>(null);
  const sourceFilesRef = useRef<Map<string, File>>(new Map());

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const refreshConnection = useCallback(
    async (signal?: AbortSignal) => {
      setApiStatus('checking');
      const res = await checkApiConnection(apiBase, signal);
      if (!signal?.aborted) {
        setApiStatus(res.ok ? 'connected' : 'offline');
      }
    },
    [apiBase]
  );

  // Check API status on mount, whenever apiBase changes, and periodically every 30s
  useEffect(() => {
    const controller = new AbortController();
    void refreshConnection(controller.signal);

    const intervalId = window.setInterval(() => {
      void refreshConnection();
    }, 30000);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [refreshConnection]);

  const handleEnterApp = (initialPage: NavPage = 'scan') => {
    setActivePage(initialPage);
    setShowLanding(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  };

  const handleSaveApiBase = (nextUrl: string) => {
    const normalized = saveApiBase(nextUrl);
    setApiBase(normalized);
  };

  const handleRecordScan = useCallback(
    (result: ScanResponse, fileSizeBytes?: number, sourceFile?: File): ScanHistoryEntry => {
      const entry: ScanHistoryEntry = {
        ...result,
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        scannedAt: new Date().toISOString(),
        fileSizeBytes,
      };
      if (sourceFile) {
        sourceFilesRef.current.set(entry.id, sourceFile);
      }
      setHistory((prev) => {
        const next = [entry, ...prev];
        saveHistory(next);
        return next;
      });
      return entry;
    },
    []
  );

  const handleSelectHistoryEntry = (entry: ScanHistoryEntry) => {
    setActiveScan(entry);
    setActivePage('scan');
  };

  const handleClearHistory = () => {
    clearHistoryStorage();
    sourceFilesRef.current.clear();
    setHistory([]);
  };

  if (showLanding) {
    return (
      <LandingPage
        onEnterApp={handleEnterApp}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-zinc-50 text-zinc-900 dark:bg-[#0B0D10] dark:text-zinc-100">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        historyCount={history.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePage={activePage}
          apiStatus={apiStatus}
          apiBase={apiBase}
          onRefreshStatus={() => void refreshConnection()}
          onOpenSettings={() => setActivePage('settings')}
          onBackToLanding={() => setShowLanding(true)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        <main className="flex-1 p-5 sm:p-6 lg:p-8 overflow-y-auto">
          {activePage === 'scan' && (
            <ScanView
              apiBase={apiBase}
              activeScan={activeScan}
              activeSourceFile={
                activeScan ? sourceFilesRef.current.get(activeScan.id) ?? null : null
              }
              onRecordScan={handleRecordScan}
              onSelectScan={setActiveScan}
              onOpenSettings={() => setActivePage('settings')}
            />
          )}

          {activePage === 'history' && (
            <HistoryView
              entries={history}
              onSelectEntry={handleSelectHistoryEntry}
              onClearHistory={handleClearHistory}
              onGoToScan={() => {
                setActiveScan(null);
                setActivePage('scan');
              }}
            />
          )}

          {activePage === 'settings' && (
            <SettingsView
              apiBase={apiBase}
              onSaveApiBase={handleSaveApiBase}
              onStatusUpdated={(ok) => setApiStatus(ok ? 'connected' : 'offline')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
