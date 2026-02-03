import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { History, User, Clock } from 'lucide-react';
import { useQuotationAudit } from '@/hooks/useQuotations';
import { formatDate } from '@/lib/formatters';

interface QuotationAuditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotationId: string | null;
}

const ACTION_COLORS: Record<string, string> = {
  created: 'bg-green-100 text-green-700',
  updated: 'bg-blue-100 text-blue-700',
  assigned: 'bg-purple-100 text-purple-700',
  shared: 'bg-amber-100 text-amber-700',
  status_changed: 'bg-gray-100 text-gray-700',
};

const QuotationAuditDialog: React.FC<QuotationAuditDialogProps> = ({
  open,
  onOpenChange,
  quotationId,
}) => {
  const { auditLogs, isLoading } = useQuotationAudit(quotationId || undefined);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Quotation Audit Log
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[400px]">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-muted rounded" />
                </div>
              ))}
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <History className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No audit history available</p>
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg border"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className={ACTION_COLORS[log.action_type] || 'bg-gray-100 text-gray-700'}>
                        {log.action_type.replace('_', ' ').toUpperCase()}
                      </Badge>
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {formatDate(log.created_at)}
                      </span>
                    </div>
                    {log.actor && (
                      <div className="flex items-center gap-1 text-sm">
                        <User className="w-3 h-3" />
                        <span>{log.actor.full_name || log.actor.email}</span>
                      </div>
                    )}
                    {log.notes && (
                      <p className="text-sm text-muted-foreground">{log.notes}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default QuotationAuditDialog;
