import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

type StatTone = 'neutral' | 'accent' | 'warning' | 'danger' | 'success';

const STAT_TONE: Record<
  StatTone,
  { value: string; strip: string; glow: string; iconBg: string; iconText: string }
> = {
  neutral: {
    value: 'text-ink-900',
    strip: 'from-ink-400 to-ink-300',
    glow: 'group-hover:shadow-[0_10px_40px_-12px_rgba(92,106,130,0.35)]',
    iconBg: 'bg-ink-100',
    iconText: 'text-ink-600',
  },
  accent: {
    value: 'text-brand-700',
    strip: 'from-brand-500 to-brand-400',
    glow: 'group-hover:shadow-[0_10px_40px_-12px_rgba(51,102,242,0.45)]',
    iconBg: 'bg-brand-50',
    iconText: 'text-brand-600',
  },
  warning: {
    value: 'text-warn-700',
    strip: 'from-warn-500 to-warn-400',
    glow: 'group-hover:shadow-[0_10px_40px_-12px_rgba(246,139,0,0.45)]',
    iconBg: 'bg-warn-50',
    iconText: 'text-warn-600',
  },
  danger: {
    value: 'text-danger-700',
    strip: 'from-danger-500 to-danger-400',
    glow: 'group-hover:shadow-[0_10px_40px_-12px_rgba(226,58,77,0.45)]',
    iconBg: 'bg-danger-50',
    iconText: 'text-danger-600',
  },
  success: {
    value: 'text-accent-700',
    strip: 'from-accent-500 to-accent-400',
    glow: 'group-hover:shadow-[0_10px_40px_-12px_rgba(22,160,109,0.45)]',
    iconBg: 'bg-accent-50',
    iconText: 'text-accent-600',
  },
};

export function StatCard({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: StatTone;
}) {
  const cfg = STAT_TONE[tone] ?? STAT_TONE.neutral;

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-200 ${cfg.glow}`}
    >
      {/* Top accent strip */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${cfg.strip} opacity-80`}
      />

      {/* Subtle corner glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full ${cfg.iconBg} opacity-40 blur-2xl transition-opacity duration-500 group-hover:opacity-70`}
      />

      <p className="relative text-sm font-medium text-ink-500">{label}</p>
      <p
        className={`relative mt-2 font-display text-3xl font-bold tracking-tight tabular-nums ${cfg.value}`}
      >
        {value}
      </p>
      {hint && <p className="relative mt-1.5 text-xs text-ink-400">{hint}</p>}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-200 bg-danger-50/80 px-4 py-3 text-sm text-danger-800 shadow-soft animate-fade-up"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-100 text-danger-600">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="font-medium">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="group inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-danger-300 bg-white px-3 py-1.5 text-xs font-semibold text-danger-800 transition-all duration-200 hover:-translate-y-0.5 hover:border-danger-400 hover:bg-danger-100 active:scale-95 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-180"
            aria-hidden="true"
          />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface px-6 py-14 text-center shadow-soft">
      {/* Soft radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(51,102,242,0.10),transparent_70%)]"
      />

      {/* Layered icon */}
      <div className="relative animate-fade-up">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-brand-100/60 blur-xl"
        />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-gradient-to-b from-white to-ink-50 text-ink-500 shadow-soft">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </div>
      </div>

      <h3 className="relative mt-5 font-display text-lg font-semibold tracking-tight text-ink-900 animate-fade-up stagger-1">
        {title}
      </h3>
      <p className="relative mt-2 max-w-md text-sm leading-relaxed text-ink-500 text-pretty animate-fade-up stagger-2">
        {description}
      </p>
      {action && (
        <div className="relative mt-6 animate-fade-up stagger-3">{action}</div>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft"
      aria-busy="true"
      aria-label="Loading data"
    >
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 px-5 py-4 animate-fade-in"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex flex-1 items-center gap-3">
              <div className="shimmer h-9 w-9 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="shimmer h-4 w-2/5 max-w-[220px]" />
                <div className="shimmer h-3 w-1/4 max-w-[140px]" />
              </div>
            </div>
            <div className="shimmer h-7 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}