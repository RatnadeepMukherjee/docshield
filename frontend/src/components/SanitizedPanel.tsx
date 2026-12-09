import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { downloadSanitized} from '../lib/api';

interface SanitizedPanelProps {
  filename: string;
  sanitizedText: string;
  apiBase: string;
  sourceFile?: File | null;
}

const REMOVED_TOKEN_REGEX = /(\[removed[^\]]*\])/gi;

function buildDownloadFilename(original: string): string {
  const dotIdx = original.lastIndexOf('.');
  const base = dotIdx > 0 ? original.slice(0, dotIdx) : original;
  return `${base || 'document'}_sanitized.txt`;
}

export function SanitizedPanel({
  filename,
  sanitizedText,
  apiBase,
  sourceFile,
}: SanitizedPanelProps) {
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    setPdfError(null);
    setDownloadingPdf(false);
  }, [filename, sourceFile]);

  const { segments, removedCount } = useMemo(() => {
    if (!sanitizedText) {
      return { segments: [] as { text: string; isRemoved: boolean }[], removedCount: 0 };
    }
    const parts = sanitizedText.split(REMOVED_TOKEN_REGEX);
    let count = 0;
    const mapped = parts
      .filter((part) => part.length > 0)
      .map((part) => {
        const isRemoved = /^\[removed[^\]]*\]$/i.test(part);
        if (isRemoved) count += 1;
        return { text: part, isRemoved };
      });
    return { segments: mapped, removedCount: count };
  }, [sanitizedText]);

  const handleCopy = async () => {
    if (!sanitizedText) return;
    try {
      await navigator.clipboard.writeText(sanitizedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = sanitizedText;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([sanitizedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildDownloadFilename(filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    if (!sourceFile || downloadingPdf) return;
    setPdfError(null);
    setDownloadingPdf(true);
    try {
      await downloadSanitized(sourceFile, apiBase);
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : 'Failed to download sanitized file.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <section
      aria-label="Sanitized output"
      className="flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            Sanitized output
          </h2>
          {removedCount > 0 && (
            <span className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400">
              · {removedCount} {removedCount === 1 ? 'redaction' : 'redactions'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!sanitizedText}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            disabled={!sanitizedText}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download .txt</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={!sourceFile || downloadingPdf}
            title={
              sourceFile
                ? 'Download sanitized file via POST /sanitize'
                : 'Re-upload the original document in this session to download sanitized (.pdf)'
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {downloadingPdf ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Downloading...</span>
              </>
            ) : (
              <>
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download sanitized (.pdf)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Download error banner */}
      {pdfError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-red-500/25 bg-red-500/10 text-xs text-red-700 dark:text-red-300"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pdfError}</span>
          </span>
          <button
            type="button"
            onClick={() => setPdfError(null)}
            aria-label="Dismiss download error"
            className="p-0.5 rounded hover:bg-red-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Content */}
      {!sanitizedText ? (
        <div className="flex flex-col items-center justify-center text-center py-14 px-6">
          <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-3">
            <FileText className="w-5 h-5 text-zinc-400" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No sanitized text returned
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
            The document produced empty text output after sanitization.
          </p>
        </div>
      ) : (
        <div className="p-4 max-h-[540px] overflow-y-auto bg-zinc-50/50 dark:bg-[#0B0D10]/60">
          <pre className="font-mono text-xs leading-6 text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words">
            {segments.map((seg, idx) =>
              seg.isRemoved ? (
                <mark
                  key={idx}
                  className="inline bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 rounded px-1 py-0.5 font-medium"
                >
                  {seg.text}
                </mark>
              ) : (
                <span key={idx}>{seg.text}</span>
              )
            )}
          </pre>
        </div>
      )}
    </section>
  );
}
