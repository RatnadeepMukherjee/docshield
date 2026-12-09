import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  FileUp,
  RotateCcw,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { ApiError, scanDocument, validateFileClient } from '../lib/api';
import {
  ACCEPTED_EXTENSIONS,
  KNOWN_DETECTORS,
  formatBytes,
  getDetectorMeta,
  getVerdictMeta,
  type BatchScanItem,
  type ScanHistoryEntry,
  type ScanResponse,
} from '../types/scan';
import { BulkSummaryTable } from './BulkSummaryTable';
import { DetectorIcon } from './DetectorIcon';
import { FindingsTable } from './FindingsTable';
import { RiskGauge } from './RiskGauge';
import { SanitizedPanel } from './SanitizedPanel';
import { ScanningBanner } from './ScanningBanner';
import { VerdictBadge } from './VerdictBadge';

interface ScanViewProps {
  apiBase: string;
  activeScan: ScanHistoryEntry | null;
  activeSourceFile: File | null;
  onRecordScan: (
    result: ScanResponse,
    fileSizeBytes?: number,
    sourceFile?: File
  ) => ScanHistoryEntry;
  onSelectScan: (entry: ScanHistoryEntry | null) => void;
  onOpenSettings: () => void;
}

function makeLocalId(index: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ScanView({
  apiBase,
  activeScan,
  activeSourceFile,
  onRecordScan,
  onSelectScan,
  onOpenSettings,
}: ScanViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const singleAbortRef = useRef<AbortController | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [scanningFile, setScanningFile] = useState<{ name: string; size: number } | null>(null);
  const [batchItems, setBatchItems] = useState<BatchScanItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [activeDetectorFilter, setActiveDetectorFilter] = useState<string | null>(null);

  const processSingleFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsNetworkError(false);
      setActiveDetectorFilter(null);
      setBatchItems([]);

      const validationError = validateFileClient(file);
      if (validationError) {
        setErrorMsg(validationError);
        return;
      }

      batchAbortRef.current?.abort();
      singleAbortRef.current?.abort();
      const controller = new AbortController();
      singleAbortRef.current = controller;

      setScanningFile({ name: file.name, size: file.size });

      try {
        const result = await scanDocument(apiBase, file, controller.signal);
        setScanningFile(null);
        const entry = onRecordScan(result, file.size, file);
        onSelectScan(entry);
      } catch (err) {
        setScanningFile(null);
        if (err instanceof ApiError) {
          if (err.code === 'ABORTED') return;
          setIsNetworkError(err.code === 'NETWORK');
          setErrorMsg(err.message);
        } else {
          setErrorMsg('An unexpected error occurred while scanning the document.');
        }
      }
    },
    [apiBase, onRecordScan, onSelectScan]
  );

  const processMultipleFiles = useCallback(
    async (files: File[]) => {
      setErrorMsg(null);
      setIsNetworkError(false);
      setActiveDetectorFilter(null);
      setScanningFile(null);
      onSelectScan(null);

      singleAbortRef.current?.abort();
      batchAbortRef.current?.abort();
      const controller = new AbortController();
      batchAbortRef.current = controller;

      const jobs = files.map((file, idx) => {
        const localId = makeLocalId(idx);
        const validationError = validateFileClient(file);
        const initialItem: BatchScanItem = validationError
          ? {
              localId,
              filename: file.name,
              fileSizeBytes: file.size,
              status: 'error',
              error: validationError,
            }
          : {
              localId,
              filename: file.name,
              fileSizeBytes: file.size,
              status: 'scanning',
              sourceFile: file,
            };
        return { file, localId, validationError, initialItem };
      });

      setBatchItems(jobs.map((j) => j.initialItem));

      const validJobs = jobs.filter((j) => !j.validationError);
      if (validJobs.length === 0) return;

      await Promise.allSettled(
        validJobs.map(async (job) => {
          try {
            const result = await scanDocument(apiBase, job.file, controller.signal);
            const entry = onRecordScan(result, job.file.size, job.file);
            setBatchItems((prev) =>
              prev.map((item) =>
                item.localId === job.localId
                  ? { ...item, status: 'completed', result: entry }
                  : item
              )
            );
          } catch (err) {
            let message = 'An unexpected error occurred while scanning this document.';
            let networkErr = false;
            if (err instanceof ApiError) {
              message = err.code === 'ABORTED' ? 'Scan cancelled.' : err.message;
              networkErr = err.code === 'NETWORK';
            }
            setBatchItems((prev) =>
              prev.map((item) =>
                item.localId === job.localId
                  ? {
                      ...item,
                      status: 'error',
                      error: message,
                      isNetworkError: networkErr,
                    }
                  : item
              )
            );
          }
        })
      );
    },
    [apiBase, onRecordScan, onSelectScan]
  );

  const handleFilesSelected = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;
      if (files.length === 1) {
        void processSingleFile(files[0]);
      } else {
        void processMultipleFiles(files);
      }
    },
    [processMultipleFiles, processSingleFile]
  );

  const handleCancelSingleScan = () => {
    singleAbortRef.current?.abort();
    setScanningFile(null);
  };

  const handleCancelBatchScan = () => {
    batchAbortRef.current?.abort();
  };

  const handleResetToUpload = () => {
    singleAbortRef.current?.abort();
    batchAbortRef.current?.abort();
    setScanningFile(null);
    setBatchItems([]);
    setActiveDetectorFilter(null);
    setErrorMsg(null);
    setIsNetworkError(false);
    onSelectScan(null);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const isBatchScanning = useMemo(
    () => batchItems.some((item) => item.status === 'scanning'),
    [batchItems]
  );

  // Build detector summary counts (all 5 known + any extra returned by API)
  const detectorSummary = useMemo(() => {
    if (!activeScan) return [];
    const counts = new Map<string, number>();
    for (const key of KNOWN_DETECTORS) {
      counts.set(key, 0);
    }
    for (const f of activeScan.findings) {
      counts.set(f.detector, (counts.get(f.detector) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([detector, count]) => ({
      detector,
      meta: getDetectorMeta(detector),
      count,
    }));
  }, [activeScan]);

  const verdictMeta = activeScan
    ? getVerdictMeta(activeScan.verdict, activeScan.risk_score)
    : null;

  const showBulkSummary = !scanningFile && !activeScan && batchItems.length > 0;
  const showUploadZone = !scanningFile && !activeScan && batchItems.length === 0;

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPTED_EXTENSIONS.join(',')}
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Upload one or more documents to scan"
      />

      {/* Inline error banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-300"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5 min-w-0">
              <p className="text-sm font-medium">Scan could not be completed</p>
              <p className="text-xs leading-relaxed opacity-90">{errorMsg}</p>
              {isNetworkError && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Check API URL in Settings</span>
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setIsNetworkError(false);
            }}
            aria-label="Dismiss error"
            className="p-1 rounded-lg hover:bg-red-500/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* State 1: Single-file scanning animation & skeleton */}
      {scanningFile && (
        <div className="space-y-5" aria-live="polite" aria-busy="true">
          <ScanningBanner
            filename={scanningFile.name}
            fileSizeBytes={scanningFile.size}
            onCancel={handleCancelSingleScan}
          />

          <div className="p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] flex items-center gap-6">
            <div className="w-[88px] h-[88px] rounded-full skeleton-shimmer shrink-0" />
            <div className="flex-1 space-y-3">
              <div className="h-5 w-56 rounded skeleton-shimmer" />
              <div className="h-4 w-80 max-w-full rounded skeleton-shimmer" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {KNOWN_DETECTORS.map((d) => (
              <div
                key={d}
                className="h-[68px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-3.5 space-y-2"
              >
                <div className="h-3 w-24 rounded skeleton-shimmer" />
                <div className="h-5 w-10 rounded skeleton-shimmer" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 h-72 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-4 space-y-3">
              <div className="h-4 w-32 rounded skeleton-shimmer" />
              <div className="h-9 w-full rounded skeleton-shimmer" />
              <div className="h-9 w-full rounded skeleton-shimmer" />
              <div className="h-9 w-full rounded skeleton-shimmer" />
            </div>
            <div className="xl:col-span-5 h-72 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] p-4 space-y-3">
              <div className="h-4 w-36 rounded skeleton-shimmer" />
              <div className="h-4 w-full rounded skeleton-shimmer" />
              <div className="h-4 w-5/6 rounded skeleton-shimmer" />
              <div className="h-4 w-4/6 rounded skeleton-shimmer" />
            </div>
          </div>
        </div>
      )}

      {/* State 2: Bulk results summary view */}
      {showBulkSummary && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetToUpload}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New scan</span>
            </button>

            <div className="flex items-center gap-2">
              {isBatchScanning && (
                <button
                  type="button"
                  onClick={handleCancelBatchScan}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  Cancel remaining
                </button>
              )}
              <button
                type="button"
                onClick={openFilePicker}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors shadow-xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D10]"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Scan new files</span>
              </button>
            </div>
          </div>

          <BulkSummaryTable
            items={batchItems}
            apiBase={apiBase}
            onInspectResult={(entry) => {
              setActiveDetectorFilter(null);
              onSelectScan(entry);
            }}
            onOpenSettings={onOpenSettings}
          />
        </div>
      )}

      {/* State 3: Detailed single scan results (or drill-down from bulk) */}
      {!scanningFile && activeScan && verdictMeta && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
              {batchItems.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDetectorFilter(null);
                      onSelectScan(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Back to bulk summary ({batchItems.length} files)</span>
                  </button>
                  <span aria-hidden="true">·</span>
                </>
              ) : null}

              <button
                type="button"
                onClick={handleResetToUpload}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
              >
                {batchItems.length === 0 && (
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>New scan</span>
              </button>

              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{new Date(activeScan.scannedAt).toLocaleString()}</span>
              </span>

              {typeof activeScan.fileSizeBytes === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatBytes(activeScan.fileSizeBytes)}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors shadow-xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D10]"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Scan files</span>
            </button>
          </div>

          {/* Results header */}
          <section
            aria-label="Scan summary"
            className="p-5 sm:p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <RiskGauge score={activeScan.risk_score} />

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2
                    className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-full"
                    title={activeScan.filename}
                  >
                    {activeScan.filename}
                  </h2>
                  <VerdictBadge verdict={activeScan.verdict} riskScore={activeScan.risk_score} />
                </div>

                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {verdictMeta.explanation}
                </p>
              </div>

              <div className="flex sm:flex-col sm:items-end justify-between gap-1 pt-3 sm:pt-0 border-t sm:border-t-0 border-zinc-200 dark:border-zinc-800 shrink-0">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Total findings</span>
                <span className="text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                  {activeScan.findings.length}
                </span>
              </div>
            </div>
          </section>

          {/* Summary strip with counts per detector */}
          <section aria-label="Detector summary counts">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {detectorSummary.map(({ detector, meta, count }) => {
                const isSelected = activeDetectorFilter === detector;
                const hasFindings = count > 0;
                return (
                  <button
                    key={detector}
                    type="button"
                    onClick={() =>
                      setActiveDetectorFilter((prev) => (prev === detector ? null : detector))
                    }
                    aria-pressed={isSelected}
                    title={meta.description}
                    className={`flex flex-col justify-between p-3.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/15'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 truncate">
                        {meta.label}
                      </span>
                      <DetectorIcon
                        detector={detector}
                        className={`w-4 h-4 shrink-0 ${
                          hasFindings
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span
                        className={`text-xl font-semibold font-mono tabular-nums ${
                          hasFindings
                            ? 'text-zinc-900 dark:text-zinc-100'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {count}
                      </span>
                      {isSelected && (
                        <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                          Filtered
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Side-by-side Findings table and Sanitized output */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7">
              <FindingsTable
                findings={activeScan.findings}
                riskScore={activeScan.risk_score}
                activeDetectorFilter={activeDetectorFilter}
                onClearFilter={() => setActiveDetectorFilter(null)}
              />
            </div>

            <div className="xl:col-span-5">
              <SanitizedPanel
                filename={activeScan.filename}
                sanitizedText={activeScan.sanitized_text}
                apiBase={apiBase}
                sourceFile={activeSourceFile}
              />
            </div>
          </div>
        </div>
      )}

      {/* State 4: Initial upload dropzone */}
      {showUploadZone && (
        <div className="max-w-3xl mx-auto pt-4 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Scan documents for prompt injection
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Inspect one or multiple untrusted documents simultaneously for hidden text, instruction overrides, invisible Unicode, encoded payloads, and exfiltration links.
            </p>
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label="Upload one or more documents for scanning. Drag and drop files here or press Enter to browse."
            onClick={openFilePicker}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openFilePicker();
              }
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`group relative flex flex-col items-center justify-center text-center rounded-xl border-2 border-dashed px-6 py-16 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-zinc-300 dark:border-zinc-700/80 bg-white dark:bg-[#12161C] hover:border-indigo-400 dark:hover:border-indigo-500/70 hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 border transition-colors ${
                isDragging
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
              }`}
            >
              <FileUp className="w-6 h-6" aria-hidden="true" />
            </div>

            <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
              {isDragging ? 'Drop documents to scan' : 'Drag and drop documents here'}
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              or{' '}
              <span className="text-indigo-600 dark:text-indigo-400 font-medium underline underline-offset-2">
                browse files
              </span>{' '}
              (single or multiple documents)
            </p>

            {/* Accepted file type chips & size limit */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {ACCEPTED_EXTENSIONS.map((ext) => (
                <span
                  key={ext}
                  className="px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-900 font-mono text-xs text-zinc-600 dark:text-zinc-300"
                >
                  {ext}
                </span>
              ))}
              <span className="text-xs text-zinc-400 dark:text-zinc-500 px-1">·</span>
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                Max 5 MB per file
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 px-1">
            <span>
              Endpoint:{' '}
              <code className="font-mono text-zinc-700 dark:text-zinc-300">{apiBase}/scan</code>
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Configure endpoint</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
