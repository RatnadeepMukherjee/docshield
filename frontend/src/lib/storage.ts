import type { ScanHistoryEntry, ThemeMode } from '../types/scan';

export const DEFAULT_API_BASE = 'http://127.0.0.1:8000';

const STORAGE_KEYS = {
  API_BASE: 'docshield.api_base',
  THEME: 'docshield.theme',
  SIDEBAR_COLLAPSED: 'docshield.sidebar_collapsed',
  HISTORY: 'docshield.scan_history',
} as const;

const MAX_HISTORY_ENTRIES = 40;

export function normalizeApiBase(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_API_BASE;
  return trimmed.replace(/\/+$/, '');
}

export function loadApiBase(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.API_BASE);
    if (stored && stored.trim()) {
      return normalizeApiBase(stored);
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return DEFAULT_API_BASE;
}

export function saveApiBase(url: string): string {
  const normalized = normalizeApiBase(url);
  try {
    localStorage.setItem(STORAGE_KEYS.API_BASE, normalized);
  } catch {
    // Ignore storage write errors
  }
  return normalized;
}

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.THEME);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage write errors
  }
}

export function loadSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(collapsed));
  } catch {
    // Ignore storage write errors
  }
}

export function loadHistory(): ScanHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanHistoryEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.filename === 'string' &&
        typeof item.risk_score === 'number' &&
        typeof item.verdict === 'string' &&
        Array.isArray(item.findings) &&
        typeof item.sanitized_text === 'string' &&
        typeof item.scannedAt === 'string'
    );
  } catch {
    return [];
  }
}

export function saveHistory(entries: ScanHistoryEntry[]): void {
  let list = entries.slice(0, MAX_HISTORY_ENTRIES);
  while (list.length >= 0) {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list));
      return;
    } catch {
      if (list.length <= 1) return;
      list = list.slice(0, Math.floor(list.length / 2));
    }
  }
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
  } catch {
    // Ignore storage write errors
  }
}
