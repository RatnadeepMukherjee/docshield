import { Moon, RefreshCw, Sun, Wifi, WifiOff } from 'lucide-react';
import type { ApiConnectionStatus, NavPage, ThemeMode } from '../types/scan';

interface TopBarProps {
  activePage: NavPage;
  apiStatus: ApiConnectionStatus;
  apiBase: string;
  onRefreshStatus: () => void;
  onOpenSettings: () => void;
  onBackToLanding?: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const PAGE_LABELS: Record<NavPage, string> = {
  scan: 'Scan Document',
  history: 'Scan History',
  settings: 'Settings',
};

export function TopBar({
  activePage,
  apiStatus,
  apiBase,
  onRefreshStatus,
  onOpenSettings,
  onBackToLanding,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const statusText =
    apiStatus === 'connected'
      ? 'API Connected'
      : apiStatus === 'offline'
        ? 'API Offline'
        : 'Checking API';

  const statusDotClass =
    apiStatus === 'connected'
      ? 'bg-emerald-500'
      : apiStatus === 'offline'
        ? 'bg-red-500'
        : 'bg-amber-500';

  const statusTextClass =
    apiStatus === 'connected'
      ? 'text-emerald-700 dark:text-emerald-400'
      : apiStatus === 'offline'
        ? 'text-red-700 dark:text-red-400'
        : 'text-amber-700 dark:text-amber-400';

  return (
    <header className="h-14 shrink-0 flex items-center justify-between gap-4 px-5 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#0F1216]/90 backdrop-blur-sm">
      {/* Left: App name + current view breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        {onBackToLanding ? (
          <button
            type="button"
            onClick={onBackToLanding}
            title="Return to overview"
            className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            DocShield
          </button>
        ) : (
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            DocShield
          </span>
        )}
        <span className="text-zinc-300 dark:text-zinc-700 select-none" aria-hidden="true">
          /
        </span>
        <h1 className="text-sm font-medium text-zinc-600 dark:text-zinc-400 truncate">
          {PAGE_LABELS[activePage]}
        </h1>
      </div>

      {/* Right: Live API status + light/dark toggle */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-2.5 py-1.5">
          <button
            type="button"
            onClick={onOpenSettings}
            title={`API endpoint: ${apiBase}/docs (Click to configure)`}
            className="flex items-center gap-2 text-xs font-medium rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`}
              aria-hidden="true"
            />
            {apiStatus === 'connected' ? (
              <Wifi className={`w-3.5 h-3.5 shrink-0 ${statusTextClass}`} aria-hidden="true" />
            ) : apiStatus === 'offline' ? (
              <WifiOff className={`w-3.5 h-3.5 shrink-0 ${statusTextClass}`} aria-hidden="true" />
            ) : null}
            <span className={`whitespace-nowrap ${statusTextClass}`}>{statusText}</span>
          </button>
          <button
            type="button"
            onClick={onRefreshStatus}
            aria-label="Re-check API connection"
            title="Re-check API connection"
            className="ml-1 p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${apiStatus === 'checking' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
