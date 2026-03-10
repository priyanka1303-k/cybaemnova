import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Clock, AlertTriangle } from 'lucide-react';
import { differenceInDays, differenceInHours } from 'date-fns';

interface LeadAgingBadgeProps {
  /** Last meaningful activity date (updated_at, last call, last comment, etc.) */
  lastActivityDate: string;
  /** Lead creation date */
  createdAt: string;
  /** Compact mode for table cells */
  compact?: boolean;
}

type AgingLevel = 'fresh' | 'warm' | 'aging' | 'stale' | 'critical';

const getAgingLevel = (daysSinceActivity: number): AgingLevel => {
  if (daysSinceActivity <= 1) return 'fresh';
  if (daysSinceActivity <= 3) return 'warm';
  if (daysSinceActivity <= 7) return 'aging';
  if (daysSinceActivity <= 14) return 'stale';
  return 'critical';
};

const AGING_CONFIG: Record<AgingLevel, { label: string; className: string; icon: boolean }> = {
  fresh: {
    label: 'Active',
    className: 'bg-green-500/10 text-green-700 border-green-200',
    icon: false,
  },
  warm: {
    label: '2-3 days',
    className: 'bg-green-500/10 text-green-600 border-green-200',
    icon: false,
  },
  aging: {
    label: '4-7 days',
    className: 'bg-amber-500/10 text-amber-700 border-amber-200',
    icon: false,
  },
  stale: {
    label: '8-14 days',
    className: 'bg-orange-500/10 text-orange-700 border-orange-200',
    icon: true,
  },
  critical: {
    label: '14+ days',
    className: 'bg-destructive/10 text-destructive border-destructive/20',
    icon: true,
  },
};

export const LeadAgingBadge: React.FC<LeadAgingBadgeProps> = ({
  lastActivityDate,
  createdAt,
  compact = false,
}) => {
  const activityDate = new Date(lastActivityDate || createdAt);
  const daysSince = differenceInDays(new Date(), activityDate);
  const hoursSince = differenceInHours(new Date(), activityDate);
  const level = getAgingLevel(daysSince);
  const config = AGING_CONFIG[level];

  const timeLabel = daysSince === 0 
    ? `${hoursSince}h ago` 
    : `${daysSince}d ago`;

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${config.className}`}>
              {config.icon && <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />}
              {timeLabel}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">Last activity: {config.label} idle</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Badge variant="outline" className={`text-xs px-2 py-0.5 ${config.className}`}>
        {config.icon && <AlertTriangle className="w-3 h-3 mr-1" />}
        <Clock className="w-3 h-3 mr-1" />
        {timeLabel} — {config.label}
      </Badge>
    </div>
  );
};

/** Utility: get aging color for use in other components */
export const getAgingColor = (lastActivityDate: string): string => {
  const daysSince = differenceInDays(new Date(), new Date(lastActivityDate));
  const level = getAgingLevel(daysSince);
  switch (level) {
    case 'fresh':
    case 'warm':
      return 'text-green-600';
    case 'aging':
      return 'text-amber-600';
    case 'stale':
      return 'text-orange-600';
    case 'critical':
      return 'text-destructive';
  }
};
