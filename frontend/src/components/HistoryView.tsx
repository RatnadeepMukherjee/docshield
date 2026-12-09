import { useMemo, useState } from 'react';
import {
  ChevronRight,
  FileSearch,
  History as HistoryIcon,
  Search,
  Trash2,
} from 'lucide-react';
import {
  formatBytes,
  getRiskTier,
  type ScanHistoryEntry,
  type Verdict,
} from '../types/scan';
import { VerdictBadge } from './VerdictBadge';

interface HistoryViewProps {
  entries: ScanHistoryEntry[];
  onSelectEntry: (entry: ScanHistoryEntry) => void;
  onClearHistory: () => void;
  onGoToScan: () => void;
}

type VerdictFilter = 'all' | Verdict;

export function HistoryView({
  entries,
  onSelectEntry,
  onClearHistory,
  onGoToScan,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');
  const [confirmingClear, setConfirmingClear] = useState(false);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (verdictFilter !== 'all' && entry.verdict !== verdictFilter) return false;
      if (q && !entry.filename.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, searchQuery, verdictFilter]);

  const handleConfirmClear = () => {
    onClearHistory();
    setConfirmingClear(false);
    setSearchQuery('');
    setVerdictFilter('all');
  };

  if (entries.length === 0) {
    return (
      <div className="max-w-2xl mx-auto pt-12">
        <div className="flex flex-col items-center justify-center text-center p-12 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C]">
          <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center mb-4">
            <HistoryIcon className="w-5 h-5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            No scans in history
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 max-w-sm">
            Documents scanned during this session are saved locally in your browser so you can reopen results at any time.
          </p>
          <button
            type="button"
            onClick={onGoToScan}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <FileSearch className="w-4 h-4" aria-hidden="true" />
            <span>Scan a document</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Scan History
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            {entries.length} {entries.length === 1 ? 'document' : 'documents'} stored locally · Click any row to reopen results
          </p>
        </div>

        <div className="flex items-center gap-2">
          {confirmingClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-500/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear history</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by filename..."
            aria-label="Filter history by filename"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div
          className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-x-auto"
          role="group"
          aria-label="Filter by verdict"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'clean', label: 'Clean' },
              { id: 'suspicious', label: 'Suspicious' },
              { id: 'likely_malicious', label: 'Likely malicious' },
            ] as { id: VerdictFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setVerdictFilter(tab.id)}
              aria-pressed={verdictFilter === tab.id}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                verdictFilter === tab.id
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* History table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              No matching scans
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Adjust your filename query or verdict filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50/80 dark:bg-[#161B22] border-b border-zinc-200 dark:border-zinc-800">
                <tr className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th scope="col" className="py-2.5 pl-4 pr-3">Filename</th>
                  <th scope="col" className="py-2.5 px-3">Scanned</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Score</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Findings</th>
                  <th scope="col" className="py-2.5 px-3">Verdict</th>
                  <th scope="col" className="py-2.5 pl-3 pr-4 w-8">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
                {filteredEntries.map((entry) => {
                  const tier = getRiskTier(entry.risk_score);
                  const scoreColor =
                    tier === 'low'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : tier === 'medium'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400';

                  return (
                    <tr
                      key={entry.id}
                      onClick={() => onSelectEntry(entry)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectEntry(entry);
                        }
                      }}
                      className="group cursor-pointer hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                    >
                      <td className="py-3 pl-4 pr-3 max-w-[260px]">
                        <p
                          className="font-medium text-zinc-900 dark:text-zinc-100 truncate"
                          title={entry.filename}
                        >
                          {entry.filename}
                        </p>
                        {typeof entry.fileSizeBytes === 'number' && (
                          <p className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                            {formatBytes(entry.fileSizeBytes)}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {new Date(entry.scannedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-right">
                        <span className={`font-mono text-xs font-semibold tabular-nums ${scoreColor}`}>
                          {entry.risk_score} / 100
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-right font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                        {entry.findings.length}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <VerdictBadge verdict={entry.verdict} riskScore={entry.risk_score} size="sm" />
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <ChevronRight
                          className="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors inline-block"
                          aria-hidden="true"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
