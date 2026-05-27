import React from 'react';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  variant: 'success' | 'warning' | 'destructive' | 'primary' | 'muted';
  className?: string;
  /** Visual style: 'pill' (default — soft tinted with leading dot) or 'solid' */
  tone?: 'pill' | 'solid';
}

const variantClasses: Record<NonNullable<StatusBadgeProps['variant']>, string> = {
  success: 'badge-success',
  warning: 'badge-warning',
  destructive: 'badge-destructive',
  primary: 'badge-primary',
  muted: 'badge-muted',
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant, className, tone = 'pill' }) => {
  return (
    <span
      className={cn(
        tone === 'solid' ? 'badge-pill-solid' : 'badge-pill',
        variantClasses[variant],
        className
      )}
    >
      {status?.replace(/_/g, ' ')}
    </span>
  );
};

export default StatusBadge;
