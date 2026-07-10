import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Download, Inbox, AlertTriangle, CheckCircle2, Clock, PlayCircle, RefreshCw } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

type ExportJob = {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  row_count: number | null;
  file_path: string | null;
  download_url: string | null;
  error: string | null;
  filters: any;
  created_at: string;
  completed_at: string | null;
  expires_at: string | null;
};

interface Props {
  open: boolean;
  onClose: () => void;
  currentFilters: Record<string, any>;
  userEmail: string;
}

const statusMeta: Record<string, { icon: any; color: string; label: string }> = {
  pending:   { icon: Clock,        color: 'text-slate-500',  label: 'Pending' },
  running:   { icon: PlayCircle,   color: 'text-blue-500',   label: 'Running' },
  completed: { icon: CheckCircle2, color: 'text-emerald-600', label: 'Completed' },
  failed:    { icon: AlertTriangle,color: 'text-red-600',    label: 'Failed' },
};

const InventoryExportJobsDialog: React.FC<Props> = ({ open, onClose, currentFilters, userEmail }) => {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();

  const jobsQ = useQuery({
    queryKey: ['inv-export-jobs', tenant?.id],
    enabled: open && !!tenant?.id,
    refetchInterval: open ? 4000 : false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_export_jobs')
        .select('id, status, row_count, file_path, download_url, error, filters, created_at, completed_at, expires_at')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data || []) as ExportJob[];
    },
  });

  const trigger = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('inventory-export-async', {
        body: { filters: currentFilters, user_email: userEmail },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inv-export-jobs'] });
      toast({ title: 'Export queued', description: 'You will get an email when the file is ready.' });
    },
    onError: (e: any) => toast({ title: 'Could not queue export', description: e?.message, variant: 'destructive' }),
  });

  const jobs = jobsQ.data || [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-4 w-4 text-primary" /> Background CSV exports
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/30">
          <div className="text-xs text-muted-foreground">
            Queue a large export using your current filters. Handles up to 500,000 rows and emails <span className="font-medium text-foreground">{userEmail}</span> when done.
          </div>
          <Button onClick={() => trigger.mutate()} disabled={trigger.isPending} className="gap-2 shrink-0">
            {trigger.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
            Start export
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-xs font-medium text-muted-foreground">Recent jobs</div>
          <Button variant="ghost" size="sm" onClick={() => jobsQ.refetch()} className="gap-1 h-7 text-xs">
            <RefreshCw className="h-3 w-3" /> Refresh
          </Button>
        </div>

        <ScrollArea className="h-[360px] border rounded-lg">
          {jobsQ.isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
              <Inbox className="h-8 w-8 opacity-50" />
              <span className="text-sm">No exports yet.</span>
            </div>
          ) : (
            <ul className="divide-y">
              {jobs.map(j => {
                const meta = statusMeta[j.status] || statusMeta.pending;
                const Icon = meta.icon;
                const expired = j.expires_at && new Date(j.expires_at) < new Date();
                return (
                  <li key={j.id} className="p-3 flex items-start gap-3">
                    <Icon className={`h-4 w-4 mt-0.5 ${meta.color} ${j.status === 'running' ? 'animate-pulse' : ''}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-[10px]">{meta.label}</Badge>
                        {j.row_count != null && <span className="text-xs text-muted-foreground">{j.row_count.toLocaleString()} rows</span>}
                        <span className="text-[11px] text-muted-foreground" title={format(new Date(j.created_at), 'PPpp')}>
                          Queued {formatDistanceToNow(new Date(j.created_at), { addSuffix: true })}
                        </span>
                      </div>
                      {j.error && <div className="text-xs text-red-600 mt-1 truncate" title={j.error}>{j.error}</div>}
                      {j.filters && Object.keys(j.filters).length > 0 && (
                        <div className="text-[11px] text-muted-foreground mt-1 truncate">
                          Filters: {Object.entries(j.filters).filter(([, v]) => v && v !== 'all').map(([k, v]) => `${k}=${v}`).join(', ') || '—'}
                        </div>
                      )}
                    </div>
                    {j.status === 'completed' && j.download_url && !expired ? (
                      <Button asChild size="sm" variant="outline" className="gap-1 shrink-0">
                        <a href={j.download_url} target="_blank" rel="noopener noreferrer" download>
                          <Download className="h-3.5 w-3.5" /> Download
                        </a>
                      </Button>
                    ) : expired ? (
                      <Badge variant="outline" className="text-[10px] shrink-0">Expired</Badge>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InventoryExportJobsDialog;
