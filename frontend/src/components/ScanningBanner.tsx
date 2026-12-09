import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  KNOWN_DETECTORS,
  formatBytes,
  getDetectorMeta,
} from '../types/scan';
import { DetectorIcon } from './DetectorIcon';

interface ScanningBannerProps {
  filename: string;
  fileSizeBytes: number;
  onCancel: () => void;
}

export function ScanningBanner({
  filename,
  fileSizeBytes,
  onCancel,
}: ScanningBannerProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 100);

    const stageTimer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % KNOWN_DETECTORS.length);
    }, 650);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(stageTimer);
    };
  }, [filename]);

  const elapsedSeconds = (elapsedMs / 1000).toFixed(1);

  return (
    <section
      aria-label="Document scanning progress"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#12161C] shadow-xs overflow-hidden"
    >
      <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {/* Animated Document Scanner Graphic */}
          <div
            className="relative w-14 h-16 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#0B0D10] p-2 shrink-0 overflow-hidden"
            aria-hidden="true"
          >
            {/* Folded document corner */}
            <div className="absolute top-0 right-0 w-3 h-3 bg-zinc-200/80 dark:bg-zinc-800 rounded-bl-sm" />

            {/* Stylized document text lines */}
            <div className="space-y-1.5 pt-1">
              <div className="h-1 w-7 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              <div className="h-1 w-full rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-1 w-9 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-1 w-full rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-1 w-8 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-1 w-6 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            </div>

            {/* Sweeping laser scan beam */}
            <div className="animate-scan-beam absolute inset-x-0 top-1 pointer-events-none">
              <div className="h-4 bg-gradient-to-b from-transparent via-indigo-500/20 to-indigo-500/35" />
              <div className="h-[2px] bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.85)]" />
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2">
              <Loader2
                className="w-4 h-4 text-indigo-500 animate-spin shrink-0"
                aria-hidden="true"
              />
              <p
                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate"
                title={filename}
              >
                Scanning {filename}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              <span>{formatBytes(fileSizeBytes)}</span>
              <span aria-hidden="true">·</span>
              <span>Elapsed {elapsedSeconds}s</span>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                Checking {getDetectorMeta(KNOWN_DETECTORS[activeStageIdx]).label}
              </span>
            </div>

            {/* Compact 5-detector active pills strip */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1" aria-hidden="true">
              {KNOWN_DETECTORS.map((detector, idx) => {
                const isActive = idx === activeStageIdx;
                return (
                  <span
                    key={detector}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors duration-200 ${
                      isActive
                        ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-500'
                    }`}
                  >
                    <DetectorIcon detector={detector} className="w-3 h-3" />
                    <span className="hidden md:inline">
                      {getDetectorMeta(detector).label}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="self-start sm:self-center px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Cancel
        </button>
      </div>

      {/* Smooth indeterminate bottom scanner track */}
      <div className="relative h-1 w-full bg-zinc-100 dark:bg-zinc-800/80 overflow-hidden">
        <div className="animate-scan-indeterminate absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-indigo-500 to-transparent" />
      </div>
    </section>
  );
}
