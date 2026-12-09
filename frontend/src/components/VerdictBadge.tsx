import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getVerdictMeta, type Verdict } from '../types/scan';

interface VerdictBadgeProps {
  verdict: Verdict;
  riskScore: number;
  size?: 'sm' | 'md';
}

export function VerdictBadge({ verdict, riskScore, size = 'md' }: VerdictBadgeProps) {
  const meta = getVerdictMeta(verdict, riskScore);

  const toneClasses =
    meta.tone === 'clean'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
      : meta.tone === 'suspicious'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
        : 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/25';

  const sizeClasses =
    size === 'sm' ? 'px-2 py-0.5 text-xs gap-1.5' : 'px-2.5 py-1 text-xs font-medium gap-1.5';

  const iconClass = size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border whitespace-nowrap shrink-0 ${toneClasses} ${sizeClasses}`}
    >
      {meta.tone === 'clean' && <ShieldCheck className={iconClass} aria-hidden="true" />}
      {meta.tone === 'suspicious' && <AlertTriangle className={iconClass} aria-hidden="true" />}
      {meta.tone === 'malicious' && <ShieldAlert className={iconClass} aria-hidden="true" />}
      <span>{meta.label}</span>
    </span>
  );
}
