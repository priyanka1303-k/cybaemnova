import React from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'escalated' | string;

const CFG: Record<string, { label: string; cls: string; Icon: any }> = {
  pending: { label: 'Pending Approval', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-amber-300/50', Icon: Clock },
  approved: { label: 'Approved', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-300/50', Icon: CheckCircle2 },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-red-300/50', Icon: XCircle },
  escalated: { label: 'Escalated', cls: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 border-purple-300/50', Icon: AlertTriangle },
};

export const VisitApprovalBadge: React.FC<{ status?: ApprovalStatus | null; className?: string }> = ({ status, className }) => {
  const cfg = CFG[status || 'pending'] || CFG.pending;
  const Icon = cfg.Icon;
  return (
    <Badge variant="outline" className={`text-[10px] gap-1 ${cfg.cls} ${className || ''}`}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </Badge>
  );
};

export default VisitApprovalBadge;
