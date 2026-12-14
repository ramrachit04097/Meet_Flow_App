import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  PlayCircle,
  XCircle,
} from 'lucide-react';

type BadgeVariant =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'OVERDUE'
  | 'APPROVED'
  | 'REJECTED'
  | 'UPCOMING'
  | 'CANCELLED'
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW';

interface StatusBadgeProps {
  status: BadgeVariant;
  compact?: boolean;
}

const configMap: Record<
  BadgeVariant,
  { label: string; classes: string; icon?: React.ReactNode }
> = {
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-[#E9F9EF] text-[#15803D] border-[#C6F0D6]',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#20C55E] shrink-0" />,
  },
  APPROVED: {
    label: 'Approved',
    classes: 'bg-[#E9F9EF] text-[#15803D] border-[#C6F0D6]',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#20C55E] shrink-0" />,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-[#F2ECFF] text-[#4B19B8] border-[#DFD2FA]',
    icon: <PlayCircle className="w-3.5 h-3.5 text-[#4B19B8] shrink-0" />,
  },
  UPCOMING: {
    label: 'Upcoming',
    classes: 'bg-[#F2ECFF] text-[#4B19B8] border-[#DFD2FA]',
    icon: <Clock className="w-3.5 h-3.5 text-[#4B19B8] shrink-0" />,
  },
  PENDING: {
    label: 'Pending',
    classes: 'bg-[#F4F3F9] text-[#4D4766] border-[#E2DFEE]',
    icon: <Clock className="w-3.5 h-3.5 text-[#6E6A85] shrink-0" />,
  },
  OVERDUE: {
    label: 'Overdue',
    classes: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    icon: <AlertCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />,
  },
  REJECTED: {
    label: 'Declined',
    classes: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    icon: <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />,
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'bg-[#F4F3F9] text-[#6E6A85] border-[#E2DFEE]',
    icon: <XCircle className="w-3.5 h-3.5 text-[#6E6A85] shrink-0" />,
  },
  HIGH: {
    label: 'High Priority',
    classes: 'bg-[#F2ECFF] text-[#4B19B8] border-[#D8C7FA]',
  },
  MEDIUM: {
    label: 'Medium',
    classes: 'bg-[#F4F3F9] text-[#3B3459] border-[#E2DFEE]',
  },
  LOW: {
    label: 'Low',
    classes: 'bg-[#F7F7FB] text-[#6E6A85] border-[#EAE8F3]',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, compact = false }) => {
  const cfg = configMap[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${cfg.classes}`}
    >
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
};
