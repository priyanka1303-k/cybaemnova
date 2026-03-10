import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TrendingUp, TrendingDown, Minus, Zap } from 'lucide-react';
import { differenceInDays } from 'date-fns';

interface DealMomentumBadgeProps {
  /** Deal creation date */
  createdAt: string;
  /** Last updated/activity date */
  updatedAt: string;
  /** Payment status */
  paymentStatus: string;
  /** Whether the deal has been converted/closed */
  isConverted?: boolean;
  /** Compact mode */
  compact?: boolean;
}

type MomentumLevel = 'accelerating' | 'on_track' | 'slowing' | 'stalled' | 'at_risk';

const getMomentum = (
  daysSinceCreated: number,
  daysSinceUpdate: number,
  paymentStatus: string,
): MomentumLevel => {
  // Won deals
  if (paymentStatus === 'paid') return 'accelerating';
  
  // Very recent update
  if (daysSinceUpdate <= 2) return 'accelerating';
  
  // Updated within a week
  if (daysSinceUpdate <= 5) return 'on_track';
  
  // Starting to slow
  if (daysSinceUpdate <= 10) return 'slowing';
  
  // Stalled
  if (daysSinceUpdate <= 20) return 'stalled';
  
  // At risk
  return 'at_risk';
};

const MOMENTUM_CONFIG: Record<MomentumLevel, { label: string; icon: React.ElementType; className: string }> = {
  accelerating: {
    label: 'Accelerating',
    icon: Zap,
    className: 'bg-green-500/10 text-green-700 border-green-200',
  },
  on_track: {
    label: 'On Track',
    icon: TrendingUp,
    className: 'bg-primary/10 text-primary border-primary/20',
  },
  slowing: {
    label: 'Slowing',
    icon: Minus,
    className: 'bg-amber-500/10 text-amber-700 border-amber-200',
  },
  stalled: {
    label: 'Stalled',
    icon: TrendingDown,
    className: 'bg-orange-500/10 text-orange-700 border-orange-200',
  },
  at_risk: {
    label: 'At Risk',
    icon: TrendingDown,
    className: 'bg-destructive/10 text-destructive border-destructive/20',
  },
};

export const DealMomentumBadge: React.FC<DealMomentumBadgeProps> = ({
  createdAt,
  updatedAt,
  paymentStatus,
  compact = false,
}) => {
  const daysSinceCreated = differenceInDays(new Date(), new Date(createdAt));
  const daysSinceUpdate = differenceInDays(new Date(), new Date(updatedAt));
  const momentum = getMomentum(daysSinceCreated, daysSinceUpdate, paymentStatus);
  const config = MOMENTUM_CONFIG[momentum];
  const Icon = config.icon;

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${config.className}`}>
              <Icon className="w-2.5 h-2.5 mr-0.5" />
              {config.label}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">
              Created {daysSinceCreated}d ago • Last activity {daysSinceUpdate}d ago
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Badge variant="outline" className={`text-xs px-2 py-0.5 ${config.className}`}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
      <span className="ml-1 opacity-60">({daysSinceUpdate}d idle)</span>
    </Badge>
  );
};
