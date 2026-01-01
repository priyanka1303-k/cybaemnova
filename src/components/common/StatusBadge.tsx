import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  variant: 'success' | 'warning' | 'destructive' | 'primary' | 'muted';
  className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant, className }) => {
  const variantClasses = {
    success: 'badge-success',
    warning: 'badge-warning',
    destructive: 'badge-destructive',
    primary: 'badge-primary',
    muted: 'badge-muted',
  };

  return (
    <Badge variant="outline" className={cn(variantClasses[variant], className)}>
      {status}
    </Badge>
  );
};

export default StatusBadge;
