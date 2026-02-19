import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RefreshCw, CheckCircle2, XCircle, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { IntegrationLog } from '@/hooks/useIntegrationCenter';
import { formatDistanceToNow } from 'date-fns';
import { useIntegrationLogs } from '@/hooks/useIntegrationCenter';
import { useQueryClient } from '@tanstack/react-query';

const STATUS_BADGE: Record<string, React.ReactNode> = {
  success: <Badge className="bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle2 className="h-3 w-3 mr-1" />Success</Badge>,
  failed: <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>,
  pending: <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>,
  retrying: <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20"><AlertCircle className="h-3 w-3 mr-1" />Retrying</Badge>,
};

interface IntegrationLogsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integrationId?: string;
  integrationName?: string;
}

const IntegrationLogsDialog: React.FC<IntegrationLogsDialogProps> = ({
  open,
  onOpenChange,
  integrationId,
  integrationName,
}) => {
  const queryClient = useQueryClient();
  const { data: logs = [], isLoading } = useIntegrationLogs(integrationId);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['integration-logs', integrationId] });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>
              {integrationName ? `${integrationName} - Activity Logs` : 'Integration Activity Logs'}
            </DialogTitle>
            <Button variant="outline" size="sm" onClick={refresh}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
              <Clock className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No activity logs yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {STATUS_BADGE[log.status]}
                      <Badge variant="outline" className="text-xs capitalize">{log.event_type}</Badge>
                      {log.integration?.name && (
                        <span className="text-xs font-medium text-foreground">{log.integration.name}</span>
                      )}
                      {log.entity_type && (
                        <span className="text-xs text-muted-foreground">→ {log.entity_type}</span>
                      )}
                    </div>
                    {log.error_message && (
                      <p className="text-xs text-destructive mt-1 truncate">{log.error_message}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span>{formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}</span>
                      {log.duration_ms && <span>{log.duration_ms}ms</span>}
                      {log.ip_address && <span>IP: {log.ip_address}</span>}
                    </div>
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

export default IntegrationLogsDialog;
