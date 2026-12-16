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

const STATUS_STYLES: Record<ReportStatus, { classes: string; Icon: React.ElementType }> = {
  OPEN: {
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    Icon: CircleDot,
  },
  ASSIGNED: {
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Icon: UserCheck,
  },
  IN_PROGRESS: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Clock,
  },
  AWAITING_INFORMATION: {
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
    Icon: HelpCircle,
  },
  RESOLVED: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: CheckCircle2,
  },
  CLOSED: {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Lock,
  },
};

const PRIORITY_STYLES: Record<ReportPriority, { classes: string; Icon: React.ElementType }> = {
  LOW: {
    classes: 'bg-slate-50 text-slate-600 border-slate-200',
    Icon: CircleDot,
  },
  MEDIUM: {
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    Icon: AlertCircle,
  },
  HIGH: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  URGENT: {
    classes: 'bg-red-50 text-red-700 border-red-200',
    Icon: AlertTriangle,
  },
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.OPEN;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ReportPriority }) {
  const cfg = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.MEDIUM;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

export function OverdueFlag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 whitespace-nowrap shrink-0">
      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Overdue</span>
    </span>
  );
}
