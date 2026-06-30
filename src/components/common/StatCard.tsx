import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  /**
   * Pastel chip color. Each variant maps to a soft tinted icon background
   * (matching the NOVA reference dashboard).
   */
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'destructive' | 'info' | 'purple' | 'amber';
  className?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon: Icon,
  trend,
  variant = 'default',
  className,
}) => {
  // Pastel icon-chip palette — soft tinted background with saturated icon.
  const iconStyles: Record<string, string> = {
    default:     'bg-muted text-muted-foreground',
    primary:     'bg-blue-50 text-blue-600',
    info:        'bg-sky-50 text-sky-600',
    success:     'bg-emerald-50 text-emerald-600',
    warning:     'bg-amber-50 text-amber-600',
    amber:       'bg-amber-50 text-amber-600',
    destructive: 'bg-rose-50 text-rose-600',
    purple:      'bg-violet-50 text-violet-600',
  };

  return (
    <div className={cn('stat-card', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="stat-label">{label}</p>
          <p className="stat-value mt-1">{value}</p>
          {trend && (
            <p className={cn(
              'text-[11px] mt-1.5 font-medium flex items-center gap-1',
              trend.isPositive ? 'text-emerald-600' : 'text-rose-600'
            )}>
              <span>{trend.isPositive ? '▲' : '▼'} {Math.abs(trend.value)}%</span>
              <span className="text-muted-foreground font-normal">vs last month</span>
            </p>
          )}
        </div>
        <div className={cn(
          'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
          iconStyles[variant] ?? iconStyles.default
        )}>
          <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
