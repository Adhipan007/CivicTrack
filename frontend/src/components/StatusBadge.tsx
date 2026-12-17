import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock,
  HelpCircle,
  Lock,
  UserCheck,
} from 'lucide-react';
import {
  PRIORITY_LABELS,
  ReportPriority,
  ReportStatus,
  STATUS_LABELS,
} from '../shared/civicDomain';

type StatusStyle = {
  classes: string;
  dot: string;
  ring: string;
  Icon: React.ElementType;
  pulse?: boolean;
};

const STATUS_STYLES: Record<ReportStatus, StatusStyle> = {
  OPEN: {
    classes: 'bg-brand-50 text-brand-700 border-brand-200/80',
    dot: 'bg-brand-500',
    ring: 'ring-brand-500/20',
    Icon: CircleDot,
    pulse: true,
  },
  ASSIGNED: {
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    dot: 'bg-indigo-500',
    ring: 'ring-indigo-500/20',
    Icon: UserCheck,
    pulse: true,
  },
  IN_PROGRESS: {
    classes: 'bg-warn-50 text-warn-700 border-warn-200/80',
    dot: 'bg-warn-500',
    ring: 'ring-warn-500/20',
    Icon: Clock,
    pulse: true,
  },
  AWAITING_INFORMATION: {
    classes: 'bg-orange-50 text-orange-700 border-orange-200/80',
    dot: 'bg-orange-500',
    ring: 'ring-orange-500/20',
    Icon: HelpCircle,
    pulse: true,
  },
  RESOLVED: {
    classes: 'bg-accent-50 text-accent-700 border-accent-200/80',
    dot: 'bg-accent-500',
    ring: 'ring-accent-500/20',
    Icon: CheckCircle2,
  },
  CLOSED: {
    classes: 'bg-ink-100 text-ink-700 border-ink-200/80',
    dot: 'bg-ink-400',
    ring: 'ring-ink-400/20',
    Icon: Lock,
  },
};

type PriorityStyle = {
  classes: string;
  bar: string;
  Icon: React.ElementType;
};

const PRIORITY_STYLES: Record<ReportPriority, PriorityStyle> = {
  LOW: {
    classes: 'bg-ink-50 text-ink-600 border-ink-200/80',
    bar: 'bg-ink-400',
    Icon: CircleDot,
  },
  MEDIUM: {
    classes: 'bg-sky-50 text-sky-700 border-sky-200/80',
    bar: 'bg-sky-500',
    Icon: AlertCircle,
  },
  HIGH: {
    classes: 'bg-warn-50 text-warn-700 border-warn-200/80',
    bar: 'bg-warn-500',
    Icon: AlertTriangle,
  },
  URGENT: {
    classes: 'bg-danger-50 text-danger-700 border-danger-200/80',
    bar: 'bg-danger-500',
    Icon: AlertTriangle,
  },
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.OPEN;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${cfg.classes}`}
    >
      <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
        {cfg.pulse && (
          <span
            className={`absolute inset-0 rounded-full opacity-70 ${cfg.dot} animate-ping`}
            style={{ animationDuration: '1.8s' }}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${cfg.dot} ring-2 ${cfg.ring}`} />
      </span>
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ReportPriority }) {
  const cfg = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.MEDIUM;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${cfg.classes}`}
    >
      <span className={`h-3 w-1 rounded-full shrink-0 ${cfg.bar}`} aria-hidden="true" />
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

export function OverdueFlag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-danger-200/80 bg-danger-50 px-2 py-1 text-xs font-semibold text-danger-700 whitespace-nowrap shrink-0">
      <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
        <span
          className="absolute inset-0 rounded-full bg-danger-500 opacity-70 animate-ping"
          style={{ animationDuration: '1.6s' }}
        />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-danger-500" />
      </span>
      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Overdue</span>
    </span>
  );
}