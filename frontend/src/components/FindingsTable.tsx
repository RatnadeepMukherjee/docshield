import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Layers,
  List,
  ShieldCheck,
} from 'lucide-react';
import { getDetectorMeta, type ScanFinding } from '../types/scan';
import { DetectorIcon } from './DetectorIcon';

type SortField = 'severity' | 'detector' | 'detail';
type SortDirection = 'asc' | 'desc';

interface FindingsTableProps {
  findings: ScanFinding[];
  riskScore: number;
  activeDetectorFilter: string | null;
  onClearFilter: () => void;
}

function getSeverityScaleMax(findings: ScanFinding[], riskScore: number): number {
  if (findings.length === 0) return 100;
  const maxVal = Math.max(...findings.map((f) => f.severity));
  if (maxVal <= 1) return 1;
  if (maxVal <= 10 && riskScore > 20) return 10;
  return 100;
}

function SeverityBar({ severity, scaleMax }: { severity: number; scaleMax: number }) {
  const pct = Math.max(0, Math.min(100, (severity / scaleMax) * 100));
  const barColor =
    pct < 25
      ? 'bg-emerald-500'
      : pct < 60
        ? 'bg-amber-500'
        : 'bg-red-500';
  const textColor =
    pct < 25
      ? 'text-emerald-700 dark:text-emerald-400'
      : pct < 60
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400';

  const displayValue = Number.isInteger(severity) ? String(severity) : severity.toFixed(2);

  return (
    <div className="flex items-center gap-2.5">
      <div
        className="w-16 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden shrink-0"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${severity > 0 ? Math.max(8, pct) : 0}%` }}
        />
      </div>
      <span className={`text-xs font-mono tabular-nums font-medium w-9 text-right ${textColor}`}>
        {displayValue}
      </span>
    </div>
  );
}

export function FindingsTable({
  findings,
  riskScore,
  activeDetectorFilter,
  onClearFilter,
}: FindingsTableProps) {
  const [grouped, setGrouped] = useState(true);
  const [sortField, setSortField] = useState<SortField>('severity');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const filteredFindings = useMemo(() => {
    if (!activeDetectorFilter) return findings;
    return findings.filter((f) => f.detector === activeDetectorFilter);
  }, [findings, activeDetectorFilter]);

  const scaleMax = useMemo(
    () => getSeverityScaleMax(findings, riskScore),
    [findings, riskScore]
  );

  const sortedFindings = useMemo(() => {
    const copy = [...filteredFindings];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'severity') {
        cmp = a.severity - b.severity;
      } else if (sortField === 'detector') {
        cmp = getDetectorMeta(a.detector).label.localeCompare(getDetectorMeta(b.detector).label);
      } else {
        cmp = a.detail.localeCompare(b.detail);
      }
      if (cmp === 0) {
        cmp = b.severity - a.severity;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filteredFindings, sortField, sortDir]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, ScanFinding[]>();
    for (const item of sortedFindings) {
      const list = map.get(item.detector);
      if (list) {
        list.push(item);
      } else {
        map.set(item.detector, [item]);
      }
    }

    const groups = Array.from(map.entries()).map(([detector, items]) => ({
      detector,
      meta: getDetectorMeta(detector),
      items,
      maxSeverity: Math.max(...items.map((i) => i.severity)),
    }));

    groups.sort((a, b) => {
      if (sortField === 'detector') {
        const cmp = a.meta.label.localeCompare(b.meta.label);
        return sortDir === 'asc' ? cmp : -cmp;
      }
      if (sortField === 'severity') {
        const cmp = a.maxSeverity - b.maxSeverity;
        return sortDir === 'asc' ? cmp : -cmp;
      }
      return b.items.length - a.items.length;
    });

    return groups;
  }, [sortedFindings, sortField, sortDir]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'severity' ? 'desc' : 'asc');
    }
  };

  const toggleGroupCollapse = (detector: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [detector]: !prev[detector],
    }));
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
    );
  };

  return (
    <section
      aria-label="Threat findings"
      className="flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs overflow-hidden"
    >
      {/* Header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Findings
          </h2>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            {filteredFindings.length}
            {activeDetectorFilter ? ` of ${findings.length}` : ''}
          </span>
          {activeDetectorFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              Clear filter ({getDetectorMeta(activeDetectorFilter).label})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Group vs Flat segmented toggle */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              onClick={() => setGrouped(true)}
              aria-pressed={grouped}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                grouped
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Grouped</span>
            </button>
            <button
              type="button"
              onClick={() => setGrouped(false)}
              aria-pressed={!grouped}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                !grouped
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All rows</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {findings.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-14 px-6">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No threats detected
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
            All prompt injection detectors ran cleanly with zero suspicious patterns or hidden content found.
          </p>
        </div>
      ) : filteredFindings.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-12 px-6">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No findings for {getDetectorMeta(activeDetectorFilter || '').label}
          </p>
          <button
            type="button"
            onClick={onClearFilter}
            className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Show all findings
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-zinc-50/95 dark:bg-[#161B22]/95 backdrop-blur-xs border-b border-zinc-200 dark:border-zinc-800">
              <tr className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <th scope="col" className="py-2.5 pl-4 pr-3 w-[190px]">
                  <button
                    type="button"
                    onClick={() => handleSort('detector')}
                    className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >
                    <span>Detector</span>
                    {renderSortIcon('detector')}
                  </button>
                </th>
                <th scope="col" className="py-2.5 px-3 w-[140px]">
                  <button
                    type="button"
                    onClick={() => handleSort('severity')}
                    className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >
                    <span>Severity</span>
                    {renderSortIcon('severity')}
                  </button>
                </th>
                <th scope="col" className="py-2.5 pl-3 pr-4">
                  <button
                    type="button"
                    onClick={() => handleSort('detail')}
                    className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >
                    <span>Detail</span>
                    {renderSortIcon('detail')}
                  </button>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
              {grouped
                ? groupedSections.map((group) => {
                    const isCollapsed = Boolean(collapsedGroups[group.detector]);
                    return (
                      <GroupRows
                        key={group.detector}
                        group={group}
                        isCollapsed={isCollapsed}
                        scaleMax={scaleMax}
                        onToggle={() => toggleGroupCollapse(group.detector)}
                      />
                    );
                  })
                : sortedFindings.map((finding, idx) => {
                    const meta = getDetectorMeta(finding.detector);
                    return (
                      <tr
                        key={`${finding.detector}-${idx}`}
                        className="hover:bg-zinc-50/80 dark:hover:bg-white/[0.02] transition-colors align-top"
                      >
                        <td className="py-3 pl-4 pr-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="p-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shrink-0">
                              <DetectorIcon detector={finding.detector} className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                              {meta.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <SeverityBar severity={finding.severity} scaleMax={scaleMax} />
                        </td>
                        <td className="py-3 pl-3 pr-4">
                          <p className="font-mono text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 break-words">
                            {finding.detail}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface GroupRowsProps {
  group: {
    detector: string;
    meta: ReturnType<typeof getDetectorMeta>;
    items: ScanFinding[];
    maxSeverity: number;
  };
  isCollapsed: boolean;
  scaleMax: number;
  onToggle: () => void;
}

function GroupRows({ group, isCollapsed, scaleMax, onToggle }: GroupRowsProps) {
  return (
    <>
      <tr className="bg-zinc-50/70 dark:bg-zinc-900/50">
        <td colSpan={3} className="p-0">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!isCollapsed}
            className="w-full flex items-center justify-between gap-3 px-4 py-2 text-left hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          >
            <div className="flex items-center gap-2 min-w-0">
              {isCollapsed ? (
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
              )}
              <DetectorIcon
                detector={group.detector}
                className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0"
              />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {group.meta.label}
              </span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500 hidden sm:inline truncate">
                · {group.meta.description}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>
                {group.items.length} {group.items.length === 1 ? 'finding' : 'findings'}
              </span>
              <span>·</span>
              <span>max {Number.isInteger(group.maxSeverity) ? group.maxSeverity : group.maxSeverity.toFixed(2)}</span>
            </div>
          </button>
        </td>
      </tr>

      {!isCollapsed &&
        group.items.map((finding, idx) => (
          <tr
            key={`${group.detector}-${idx}`}
            className="hover:bg-zinc-50/80 dark:hover:bg-white/[0.02] transition-colors align-top"
          >
            <td className="py-2.5 pl-9 pr-3 whitespace-nowrap">
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                {finding.detector}
              </span>
            </td>
            <td className="py-2.5 px-3 whitespace-nowrap">
              <SeverityBar severity={finding.severity} scaleMax={scaleMax} />
            </td>
            <td className="py-2.5 pl-3 pr-4">
              <p className="font-mono text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 break-words">
                {finding.detail}
              </p>
            </td>
          </tr>
        ))}
    </>
  );
}
