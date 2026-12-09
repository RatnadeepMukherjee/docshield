import {
  FileSearch,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
} from 'lucide-react';
import type { NavPage } from '../types/scan';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  historyCount: number;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof FileSearch }[] = [
  { id: 'scan', label: 'Scan', icon: FileSearch },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  historyCount,
}: SidebarProps) {
  return (
    <aside
      aria-label="Primary Navigation"
      className={`flex flex-col shrink-0 border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0F1216] transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[68px]' : 'w-[228px]'
      }`}
    >
      {/* Brand header */}
      <div
        className={`h-14 flex items-center border-b border-zinc-200 dark:border-zinc-800/80 px-3 ${
          collapsed ? 'justify-center' : 'justify-between gap-2 px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="flex items-center gap-2.5 rounded-lg py-1 px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          title="DocShield"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 text-white shadow-sm shrink-0">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="font-semibold text-[15px] tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              DocShield
            </span>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            aria-expanded={!collapsed}
            title="Collapse sidebar"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav className="flex-1 p-2.5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2'
              } ${
                isActive
                  ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/90 dark:text-zinc-50 border border-zinc-200/80 dark:border-zinc-700/70'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                  aria-hidden="true"
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>

              {!collapsed && item.id === 'history' && historyCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {historyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Expand toggle footer when collapsed */}
      {collapsed && (
        <div className="p-2.5 border-t border-zinc-200 dark:border-zinc-800/80 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            aria-expanded={!collapsed}
            title="Expand sidebar"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
