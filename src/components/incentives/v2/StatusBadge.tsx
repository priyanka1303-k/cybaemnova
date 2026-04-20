import React from 'react';
import { Badge } from '@/components/ui/badge';
import type { PayoutStatus } from '@/hooks/useIncentivesV2';

const map: Record<PayoutStatus, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-muted text-muted-foreground' },
  calculated: { label: 'Calculated', cls: 'bg-muted text-muted-foreground' },
  pending_manager: { label: 'Pending Manager', cls: 'bg-warning/15 text-warning' },
  pending_admin: { label: 'Pending Admin', cls: 'bg-primary/15 text-primary' },
  approved: { label: 'Approved', cls: 'bg-success/15 text-success' },
  paid: { label: 'Paid', cls: 'bg-success text-success-foreground' },
  rejected: { label: 'Rejected', cls: 'bg-destructive/15 text-destructive' },
};

export const StatusBadge: React.FC<{ status: PayoutStatus }> = ({ status }) => {
  const m = map[status] ?? map.draft;
  return <Badge className={`${m.cls} border-0 text-[10px] font-medium`}>{m.label}</Badge>;
};

export default StatusBadge;
