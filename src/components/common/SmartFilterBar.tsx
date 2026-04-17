import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, X, Flame, Clock, TrendingUp, AlertTriangle, Target, UserX, Ban } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SmartFilter {
  id: string;
  label: string;
  icon: React.ElementType;
  color: string;
  filterFn: () => void;
  count?: number;
}

interface SmartFilterBarProps {
  filters: SmartFilter[];
  className?: string;
}

export const SmartFilterBar: React.FC<SmartFilterBarProps> = ({ filters, className }) => {
  const [dismissed, setDismissed] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  if (dismissed || filters.length === 0) return null;

  return (
    <div className={cn(
      'flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/10 overflow-x-auto',
      className
    )}>
      <div className="flex items-center gap-1.5 shrink-0">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-medium text-primary">Smart Filters</span>
      </div>
      <div className="h-4 w-px bg-border shrink-0" />
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {filters.map(f => {
          const Icon = f.icon;
          const isActive = activeId === f.id;
          return (
            <Button
              key={f.id}
              variant={isActive ? 'default' : 'outline'}
              size="xs"
              className={cn(
                'gap-1.5 shrink-0 transition-all duration-150',
                isActive && 'shadow-sm'
              )}
              onClick={() => {
                setActiveId(isActive ? null : f.id);
                f.filterFn();
              }}
            >
              <Icon className="h-3 w-3" />
              {f.label}
              {f.count !== undefined && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px] ml-0.5">
                  {f.count}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 ml-auto"
        onClick={() => setDismissed(true)}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
};

// Pre-built filter configs for common modules
export const getLeadSmartFilters = (
  counts: { hot?: number; overdue?: number; today?: number; unassigned?: number; non_relevant?: number; duplicates?: number },
  onFilter: (type: string) => void
): SmartFilter[] => [
  {
    id: 'hot',
    label: 'Hot Leads',
    icon: Flame,
    color: 'text-destructive',
    count: counts.hot,
    filterFn: () => onFilter('hot'),
  },
  {
    id: 'unassigned',
    label: 'Unassigned',
    icon: UserX,
    color: 'text-warning',
    count: counts.unassigned,
    filterFn: () => onFilter('unassigned'),
  },
  {
    id: 'overdue',
    label: 'Overdue Follow-ups',
    icon: Clock,
    color: 'text-warning',
    count: counts.overdue,
    filterFn: () => onFilter('overdue'),
  },
  {
    id: 'today',
    label: 'Due Today',
    icon: Target,
    color: 'text-primary',
    count: counts.today,
    filterFn: () => onFilter('today'),
  },
  {
    id: 'customer_not_responding',
    label: 'Not Responding',
    icon: Ban,
    color: 'text-muted-foreground',
    count: counts.non_relevant,
    filterFn: () => onFilter('customer_not_responding'),
  },
  {
    id: 'duplicates',
    label: 'Duplicates',
    icon: AlertTriangle,
    color: 'text-destructive',
    count: counts.duplicates,
    filterFn: () => onFilter('duplicates'),
  },
];

export const getDealSmartFilters = (
  counts: { highValue?: number; stalled?: number; atRisk?: number; duplicates?: number },
  onFilter: (type: string) => void
): SmartFilter[] => [
  {
    id: 'high_value',
    label: 'High Value Deals',
    icon: TrendingUp,
    color: 'text-success',
    count: counts.highValue,
    filterFn: () => onFilter('high_value'),
  },
  {
    id: 'stalled',
    label: 'Stalled Deals',
    icon: Clock,
    color: 'text-warning',
    count: counts.stalled,
    filterFn: () => onFilter('stalled'),
  },
  {
    id: 'at_risk',
    label: 'At Risk',
    icon: AlertTriangle,
    color: 'text-destructive',
    count: counts.atRisk,
    filterFn: () => onFilter('at_risk'),
  },
  {
    id: 'duplicates',
    label: 'Duplicates',
    icon: AlertTriangle,
    color: 'text-destructive',
    count: counts.duplicates,
    filterFn: () => onFilter('duplicates'),
  },
];

export const getTaskSmartFilters = (
  counts: { overdue?: number; today?: number; highPriority?: number },
  onFilter: (type: string) => void
): SmartFilter[] => [
  {
    id: 'overdue',
    label: 'Overdue',
    icon: AlertTriangle,
    color: 'text-destructive',
    count: counts.overdue,
    filterFn: () => onFilter('overdue'),
  },
  {
    id: 'today',
    label: 'Due Today',
    icon: Clock,
    color: 'text-warning',
    count: counts.today,
    filterFn: () => onFilter('today'),
  },
  {
    id: 'high_priority',
    label: 'High Priority',
    icon: Flame,
    color: 'text-destructive',
    count: counts.highPriority,
    filterFn: () => onFilter('high_priority'),
  },
];

export const getProspectSmartFilters = (
  counts: { hot?: number; callNow?: number; newThisWeek?: number },
  onFilter: (type: string) => void
): SmartFilter[] => [
  {
    id: 'hot',
    label: 'Hot Prospects',
    icon: Flame,
    color: 'text-destructive',
    count: counts.hot,
    filterFn: () => onFilter('hot'),
  },
  {
    id: 'call_now',
    label: 'Call Immediately',
    icon: Target,
    color: 'text-warning',
    count: counts.callNow,
    filterFn: () => onFilter('call_now'),
  },
  {
    id: 'new_week',
    label: 'New This Week',
    icon: TrendingUp,
    color: 'text-success',
    count: counts.newThisWeek,
    filterFn: () => onFilter('new_week'),
  },
];
