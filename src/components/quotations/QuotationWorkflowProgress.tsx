import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { CheckCircle2, Circle, ArrowRight, FileText, Eye, Send, MessageSquare, Handshake, ThumbsUp, XCircle, Clock } from 'lucide-react';
import { QuotationStatus } from '@/hooks/useQuotations';
import { formatDate } from '@/lib/formatters';

interface WorkflowStage {
  key: QuotationStatus;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  { key: 'draft', label: 'Draft', icon: <FileText className="w-4 h-4" />, description: 'Quotation is being prepared' },
  { key: 'in_review', label: 'Internal Review', icon: <Eye className="w-4 h-4" />, description: 'Under internal review and approval' },
  { key: 'pending_approval', label: 'Pending Approval', icon: <Clock className="w-4 h-4" />, description: 'Awaiting manager approval' },
  { key: 'sent_to_client', label: 'Sent to Client', icon: <Send className="w-4 h-4" />, description: 'Quotation sent to client' },
  { key: 'revised', label: 'Negotiation', icon: <MessageSquare className="w-4 h-4" />, description: 'Client requested changes or negotiation' },
  { key: 'approved', label: 'Approved', icon: <ThumbsUp className="w-4 h-4" />, description: 'Client approved the quotation' },
];

const TERMINAL_STAGES: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  rejected: { label: 'Rejected', icon: <XCircle className="w-4 h-4" />, className: 'bg-destructive/10 text-destructive border-destructive/30' },
  expired: { label: 'Expired', icon: <Clock className="w-4 h-4" />, className: 'bg-muted text-muted-foreground border-muted-foreground/30' },
};

const STATUS_ORDER: Record<string, number> = {
  draft: 0,
  in_review: 1,
  pending_approval: 2,
  sent: 3,
  sent_to_client: 3,
  revised: 4,
  approved: 5,
};

interface QuotationWorkflowProgressProps {
  status: QuotationStatus;
  approvalStatus?: string;
  createdAt?: string;
  updatedAt?: string;
  compact?: boolean;
}

const QuotationWorkflowProgress: React.FC<QuotationWorkflowProgressProps> = ({
  status,
  approvalStatus,
  createdAt,
  updatedAt,
  compact = false,
}) => {
  const isTerminal = status === 'rejected' || status === 'expired';
  const currentIndex = STATUS_ORDER[status] ?? -1;
  const effectiveStatus = status === 'sent' ? 'sent_to_client' : status;

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        {WORKFLOW_STAGES.map((stage, idx) => {
          const isCompleted = currentIndex > idx;
          const isCurrent = stage.key === effectiveStatus || (status === 'sent' && stage.key === 'sent_to_client');
          return (
            <TooltipProvider key={stage.key}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-0.5">
                    <div className={cn(
                      'w-2.5 h-2.5 rounded-full transition-colors',
                      isCompleted ? 'bg-primary' : isCurrent ? 'bg-primary ring-2 ring-primary/30' : 'bg-muted-foreground/20'
                    )} />
                    {idx < WORKFLOW_STAGES.length - 1 && (
                      <div className={cn('w-3 h-0.5', isCompleted ? 'bg-primary' : 'bg-muted-foreground/20')} />
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent><p>{stage.label}</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}
        {isTerminal && (
          <Badge variant="outline" className={cn('ml-2 text-xs', TERMINAL_STAGES[status]?.className)}>
            {TERMINAL_STAGES[status]?.icon}
            <span className="ml-1">{TERMINAL_STAGES[status]?.label}</span>
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Handshake className="w-5 h-5" />
            Workflow Progress
          </CardTitle>
          {updatedAt && (
            <span className="text-xs text-muted-foreground">Last updated: {formatDate(updatedAt)}</span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isTerminal && (
          <div className={cn('flex items-center gap-2 p-3 rounded-lg border mb-4', TERMINAL_STAGES[status]?.className)}>
            {TERMINAL_STAGES[status]?.icon}
            <span className="font-medium">{TERMINAL_STAGES[status]?.label}</span>
            {updatedAt && <span className="text-xs ml-auto">on {formatDate(updatedAt)}</span>}
          </div>
        )}

        <div className="flex items-center justify-between">
          {WORKFLOW_STAGES.map((stage, idx) => {
            const isCompleted = currentIndex > idx;
            const isCurrent = stage.key === effectiveStatus || (status === 'sent' && stage.key === 'sent_to_client');

            return (
              <React.Fragment key={stage.key}>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex flex-col items-center gap-1.5 min-w-0">
                        <div className={cn(
                          'w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all',
                          isCompleted
                            ? 'bg-primary border-primary text-primary-foreground'
                            : isCurrent
                              ? 'border-primary bg-primary/10 text-primary ring-4 ring-primary/20'
                              : 'border-muted-foreground/30 text-muted-foreground/50'
                        )}>
                          {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : stage.icon}
                        </div>
                        <span className={cn(
                          'text-[10px] text-center leading-tight max-w-[70px]',
                          isCurrent ? 'font-semibold text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
                        )}>
                          {stage.label}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent><p>{stage.description}</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                {idx < WORKFLOW_STAGES.length - 1 && (
                  <div className={cn(
                    'flex-1 h-0.5 mx-1 mt-[-16px]',
                    isCompleted ? 'bg-primary' : 'bg-muted-foreground/20'
                  )} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Progress percentage */}
        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Stage {Math.min(currentIndex + 1, WORKFLOW_STAGES.length)} of {WORKFLOW_STAGES.length}
          </span>
          <span>{Math.round(((currentIndex + 1) / WORKFLOW_STAGES.length) * 100)}% complete</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuotationWorkflowProgress;
