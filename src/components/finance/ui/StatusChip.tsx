import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

type FinanceStatus =
  | 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'expired'
  | 'paid' | 'partial' | 'overdue' | 'disputed' | 'cancelled' | 'void'
  | 'approved' | 'processing' | 'completed' | 'pending'
  | 'active' | 'paused' | 'churned' | 'trialing'
  | string;

const styles: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  sent: 'bg-primary/10 text-primary border-primary/20',
  viewed: 'bg-accent/10 text-accent border-accent/20',
  accepted: 'bg-success/10 text-success border-success/20',
  approved: 'bg-success/10 text-success border-success/20',
  paid: 'bg-success/15 text-success border-success/25',
  completed: 'bg-success/10 text-success border-success/20',
  active: 'bg-success/10 text-success border-success/20',
  trialing: 'bg-accent/10 text-accent border-accent/20',
  pending: 'bg-warning/10 text-warning border-warning/20',
  partial: 'bg-warning/10 text-warning border-warning/20',
  processing: 'bg-warning/10 text-warning border-warning/20',
  paused: 'bg-warning/10 text-warning border-warning/20',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  overdue: 'bg-destructive/15 text-destructive border-destructive/25',
  disputed: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
  void: 'bg-destructive/10 text-destructive border-destructive/20',
  expired: 'bg-muted text-muted-foreground border-border',
  churned: 'bg-destructive/10 text-destructive border-destructive/20',
};

interface Props {
  status: FinanceStatus;
  className?: string;
  size?: 'sm' | 'md';
}

export default function StatusChip({ status, className, size = 'sm' }: Props) {
  const cls = styles[status] || 'bg-muted text-muted-foreground border-border';
  return (
    <Badge
      variant="outline"
      className={cn(
        'capitalize font-medium border',
        size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1',
        cls,
        className
      )}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {status?.replace(/_/g, ' ')}
    </Badge>
  );
}
