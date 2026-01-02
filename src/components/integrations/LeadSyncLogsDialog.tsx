import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { LeadSyncLog } from '@/hooks/useLeadIntegrations';
import { ScrollArea } from '@/components/ui/scroll-area';

interface LeadSyncLogsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  logs: LeadSyncLog[];
  integrationName?: string;
  onRefresh: () => void;
  isLoading: boolean;
}

const LeadSyncLogsDialog: React.FC<LeadSyncLogsDialogProps> = ({
  open,
  onOpenChange,
  logs,
  integrationName,
  onRefresh,
  isLoading,
}) => {
  const filteredLogs = integrationName 
    ? logs.filter(l => l.integration_name === integrationName)
    : logs;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>
              {integrationName ? `${integrationName} Sync Logs` : 'All Lead Sync Logs'}
            </DialogTitle>
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Lead ID</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm">
                    {format(new Date(log.created_at), 'MMM d, h:mm a')}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{log.integration_name}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(log.status)}
                      <span className="capitalize">{log.status}</span>
                      {log.is_duplicate && <Badge variant="secondary" className="text-xs">Duplicate</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {log.lead_id?.slice(0, 8) || log.external_lead_id || '-'}
                  </TableCell>
                  <TableCell className="text-xs text-red-500 max-w-[200px] truncate">
                    {log.error_message || '-'}
                  </TableCell>
                </TableRow>
              ))}
              {filteredLogs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No sync logs found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default LeadSyncLogsDialog;
