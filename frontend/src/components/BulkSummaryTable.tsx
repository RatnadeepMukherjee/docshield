import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Download,
  FileDown,
  Loader2,
  Settings,
} from 'lucide-react';
import { downloadSanitized } from '../lib/api';
import {
  formatBytes,
  getDetectorMeta,
  getRiskTier,
  type BatchScanItem,
  type ScanHistoryEntry,
} from '../types/scan';
import { DetectorIcon } from './DetectorIcon';
import { VerdictBadge } from './VerdictBadge';

type BulkFilter = 'all' | 'clean' | 'suspicious' | 'likely_malicious' | 'error';
type BulkSortField = 'filename' | 'risk_score' | 'findings' | 'status';
type SortDir = 'asc' | 'desc';

interface BulkSummaryTableProps {
  items: BatchScanItem[];
  apiBase: string;
  onInspectResult: (entry: ScanHistoryEntry) => void;
  onOpenSettings: () => void;
}

function buildDownloadFilename(original: string): string {
  const dotIdx = original.lastIndexOf('.');
  const base = dotIdx > 0 ? original.slice(0, dotIdx) : original;
  return `${base || 'document'}_sanitized.txt`;
}

function downloadSanitizedTxt(filename: string, text: string, e: React.MouseEvent) {
  e.stopPropagation();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildDownloadFilename(filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function BulkSummaryTable({
  items,
  apiBase,
  onInspectResult,
  onOpenSettings,
}: BulkSummaryTableProps) {
  const [filter, setFilter] = useState<BulkFilter>('all');
  const [sortField, setSortField] = useState<BulkSortField>('risk_score');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [downloadingIds, setDownloadingIds] = useState<Record<string, boolean>>({});
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const stats = useMemo(() => {
    let scanning = 0;
    let completed = 0;
    let errors = 0;
    let clean = 0;
    let suspicious = 0;
    let likelyMalicious = 0;
    let totalFindings = 0;
    let maxScore = 0;

    for (const item of items) {
      if (item.status === 'scanning') scanning += 1;
      else if (item.status === 'error') errors += 1;
      else if (item.status === 'completed' && item.result) {
        completed += 1;
        totalFindings += item.result.findings.length;
        if (item.result.risk_score > maxScore) maxScore = item.result.risk_score;
        if (item.result.verdict === 'clean') clean += 1;
        else if (item.result.verdict === 'suspicious') suspicious += 1;
        else likelyMalicious += 1;
      }
    }

    return {
      total: items.length,
      scanning,
      completed,
      errors,
      clean,
      suspicious,
      likelyMalicious,
      totalFindings,
      maxScore,
    };
  }, [items]);

  const filteredAndSorted = useMemo(() => {
    const filtered = items.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'error') return item.status === 'error';
      if (item.status !== 'completed' || !item.result) return false;
      return item.result.verdict === filter;
    });

    const copy = [...filtered];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'filename') {
        cmp = a.filename.localeCompare(b.filename);
      } else if (sortField === 'risk_score') {
        const aScore = a.result?.risk_score ?? -1;
        const bScore = b.result?.risk_score ?? -1;
        cmp = aScore - bScore;
      } else if (sortField === 'findings') {
        const aCount = a.result?.findings.length ?? -1;
        const bCount = b.result?.findings.length ?? -1;
        cmp = aCount - bCount;
      } else {
        const rank = (item: BatchScanItem) =>
          item.status === 'error'
            ? 3
            : item.status === 'scanning'
              ? 0
              : item.result?.verdict === 'likely_malicious'
                ? 4
                : item.result?.verdict === 'suspicious'
                  ? 2
                  : 1;
        cmp = rank(a) - rank(b);
      }
      if (cmp === 0) {
        cmp = a.filename.localeCompare(b.filename);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return copy;
  }, [items, filter, sortField, sortDir]);

  const handleSort = (field: BulkSortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'filename' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field: BulkSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
    );
  };

  const progressPct =
    stats.total > 0 ? Math.round(((stats.completed + stats.errors) / stats.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Batch summary KPI strip */}
      <section
        aria-label="Bulk scan overview"
        className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Bulk Scan Summary
              </h2>
              <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {stats.completed + stats.errors} / {stats.total} processed
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {stats.scanning > 0
                ? `Scanning ${stats.scanning} remaining ${stats.scanning === 1 ? 'document' : 'documents'} in parallel. Click any completed row to inspect full findings and sanitized text.`
                : 'All documents processed. Click any completed row to inspect detailed findings and sanitized output.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div className="space-y-0.5">
              <span className="text-zinc-500 dark:text-zinc-400 block">Clean</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {stats.clean}
              </span>
            </div>
            <div className="space-y-0.5">
              <span className="text-zinc-500 dark:text-zinc-400 block">Suspicious</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {stats.suspicious}
              </span>
            </div>
            <div className="space-y-0.5">
              <span className="text-zinc-500 dark:text-zinc-400 block">Likely malicious</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-red-600 dark:text-red-400">
                {stats.likelyMalicious}
              </span>
            </div>
            <div className="space-y-0.5">
              <span className="text-zinc-500 dark:text-zinc-400 block">Total findings</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {stats.totalFindings}
              </span>
            </div>
            {stats.errors > 0 && (
              <div className="space-y-0.5">
                <span className="text-zinc-500 dark:text-zinc-400 block">Failed</span>
                <span className="font-mono text-sm font-semibold tabular-nums text-red-600 dark:text-red-400">
                  {stats.errors}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Progress track */}
        <div
          className="relative h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Bulk scan progress"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${
              stats.scanning > 0 ? 'bg-indigo-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
          {stats.scanning > 0 && (
            <div className="animate-scan-indeterminate absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-indigo-400/80 to-transparent pointer-events-none" />
          )}
        </div>
      </section>

      {/* Filter & Bulk Results Table */}
      {downloadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300"
        >
          <span>{downloadError}</span>
          <button
            type="button"
            onClick={() => setDownloadError(null)}
            className="font-medium underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          >
            Dismiss
          </button>
        </div>
      )}

      <section
        aria-label="Bulk scan results table"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <div
            className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-x-auto"
            role="group"
            aria-label="Filter bulk results"
          >
            {(
              [
                { id: 'all', label: `All (${stats.total})` },
                { id: 'clean', label: `Clean (${stats.clean})` },
                { id: 'suspicious', label: `Suspicious (${stats.suspicious})` },
                { id: 'likely_malicious', label: `Likely malicious (${stats.likelyMalicious})` },
                ...(stats.errors > 0
                  ? [{ id: 'error' as const, label: `Failed (${stats.errors})` }]
                  : []),
              ] as { id: BulkFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={filter === tab.id}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  filter === tab.id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            Showing {filteredAndSorted.length} of {items.length}
          </span>
        </div>

        {filteredAndSorted.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              No documents match this filter
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Show all documents
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50/90 dark:bg-[#161B22] border-b border-zinc-200 dark:border-zinc-800">
                <tr className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th scope="col" className="py-2.5 pl-4 pr-3">
                    <button
                      type="button"
                      onClick={() => handleSort('filename')}
                      className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                    >
                      <span>Document</span>
                      {renderSortIcon('filename')}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                    >
                      <span>Verdict / Status</span>
                      {renderSortIcon('status')}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('risk_score')}
                      className="inline-flex items-center justify-end gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded ml-auto"
                    >
                      <span>Risk Score</span>
                      {renderSortIcon('risk_score')}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('findings')}
                      className="inline-flex items-center justify-end gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded ml-auto"
                    >
                      <span>Findings</span>
                      {renderSortIcon('findings')}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3">Detectors Triggered</th>
                  <th scope="col" className="py-2.5 pl-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
                {filteredAndSorted.map((item) => {
                  if (item.status === 'scanning') {
                    return (
                      <tr key={item.localId} className="align-middle">
                        <td className="py-3 pl-4 pr-3 max-w-[260px]">
                          <p
                            className="font-medium text-zinc-900 dark:text-zinc-100 truncate"
                            title={item.filename}
                          >
                            {item.filename}
                          </p>
                          <p className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                            {formatBytes(item.fileSizeBytes)}
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            <span>Scanning...</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="h-4 w-12 rounded skeleton-shimmer ml-auto" />
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="h-4 w-8 rounded skeleton-shimmer ml-auto" />
                        </td>
                        <td className="py-3 px-3">
                          <div className="h-4 w-28 rounded skeleton-shimmer" />
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right">
                          <span className="text-xs text-zinc-400">Pending</span>
                        </td>
                      </tr>
                    );
                  }

                  if (item.status === 'error' || !item.result) {
                    return (
                      <tr key={item.localId} className="bg-red-500/[0.03] align-top">
                        <td className="py-3 pl-4 pr-3 max-w-[260px]">
                          <p
                            className="font-medium text-zinc-900 dark:text-zinc-100 truncate"
                            title={item.filename}
                          >
                            {item.filename}
                          </p>
                          <p className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                            {formatBytes(item.fileSizeBytes)}
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-red-500/25 bg-red-500/10 text-xs font-medium text-red-700 dark:text-red-400">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Failed</span>
                          </span>
                        </td>
                        <td
                          colSpan={3}
                          className="py-3 px-3 text-xs text-red-700 dark:text-red-300 leading-relaxed"
                        >
                          {item.error || 'Document could not be scanned.'}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                          {item.isNetworkError ? (
                            <button
                              type="button"
                              onClick={onOpenSettings}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                            >
                              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Settings</span>
                            </button>
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  const entry = item.result;
                  const tier = getRiskTier(entry.risk_score);
                  const scoreColor =
                    tier === 'low'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : tier === 'medium'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400';
                  const barColor =
                    tier === 'low'
                      ? 'bg-emerald-500'
                      : tier === 'medium'
                        ? 'bg-amber-500'
                        : 'bg-red-500';

                  const uniqueDetectors = Array.from(
                    new Set(entry.findings.map((f) => f.detector))
                  );

                  return (
                    <tr
                      key={item.localId}
                      onClick={() => onInspectResult(entry)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onInspectResult(entry);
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
                        <p className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                          {formatBytes(item.fileSizeBytes)}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <VerdictBadge
                          verdict={entry.verdict}
                          riskScore={entry.risk_score}
                          size="sm"
                        />
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <div
                            className="w-12 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden hidden sm:block"
                            aria-hidden="true"
                          >
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.max(4, entry.risk_score)}%` }}
                            />
                          </div>
                          <span className={`font-mono text-xs font-semibold tabular-nums ${scoreColor}`}>
                            {entry.risk_score} / 100
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-right font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                        {entry.findings.length}
                      </td>

                      <td className="py-3 px-3">
                        {uniqueDetectors.length === 0 ? (
                          <span className="text-xs text-zinc-400 dark:text-zinc-500">
                            None
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                            {uniqueDetectors.slice(0, 3).map((det) => (
                              <span
                                key={det}
                                className="inline-flex items-center gap-1"
                                title={getDetectorMeta(det).label}
                              >
                                <DetectorIcon
                                  detector={det}
                                  className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400"
                                />
                                <span className="hidden md:inline">{getDetectorMeta(det).label}</span>
                              </span>
                            ))}
                            {uniqueDetectors.length > 3 && (
                              <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                +{uniqueDetectors.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 pl-3 pr-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {entry.sanitized_text && (
                            <button
                              type="button"
                              onClick={(e) =>
                                downloadSanitizedTxt(entry.filename, entry.sanitized_text, e)
                              }
                              title={`Download sanitized .txt (${entry.filename})`}
                              aria-label={`Download sanitized .txt (${entry.filename})`}
                              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {item.sourceFile && (
                            <button
                              type="button"
                              disabled={Boolean(downloadingIds[item.localId])}
                              onClick={(e) => {
                                e.stopPropagation();
                                const file = item.sourceFile;
                                if (!file) return;
                                setDownloadError(null);
                                setDownloadingIds((prev) => ({
                                  ...prev,
                                  [item.localId]: true,
                                }));
                                void downloadSanitized(file, apiBase)
                                  .catch((err) => {
                                    setDownloadError(
                                      err instanceof Error
                                        ? `${entry.filename}: ${err.message}`
                                        : `${entry.filename}: Download failed`
                                    );
                                  })
                                  .finally(() => {
                                    setDownloadingIds((prev) => ({
                                      ...prev,
                                      [item.localId]: false,
                                    }));
                                  });
                              }}
                              title={`Download sanitized (.pdf) for ${entry.filename}`}
                              aria-label={`Download sanitized (.pdf) for ${entry.filename}`}
                              className="p-1.5 rounded-md text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                              {downloadingIds[item.localId] ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          )}
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform ml-1">
                            <span>Inspect</span>
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
