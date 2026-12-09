import { getRiskTier } from '../types/scan';

interface RiskGaugeProps {
  score: number;
  size?: number;
}

export function RiskGauge({ score, size = 88 }: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const tier = getRiskTier(clamped);

  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeClass =
    tier === 'low'
      ? 'stroke-emerald-500'
      : tier === 'medium'
        ? 'stroke-amber-500'
        : 'stroke-red-500';

  const textClass =
    tier === 'low'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tier === 'medium'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  const tierLabel =
    tier === 'low' ? 'Low risk' : tier === 'medium' ? 'Medium risk' : 'High risk';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Risk score ${clamped} out of 100 (${tierLabel})`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-zinc-200 dark:stroke-zinc-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className={`${strokeClass} transition-[stroke-dashoffset] duration-500 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className={`text-xl font-semibold font-mono tabular-nums ${textClass}`}>
          {clamped}
        </span>
        <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
          / 100
        </span>
      </div>
    </div>
  );
}
