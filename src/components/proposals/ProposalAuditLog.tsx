import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface ProposalAuditLogProps {
  proposalId: string | null;
}

const actionLabels: Record<string, { label: string; color: string }> = {
  created: { label: 'Created', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  updated: { label: 'Updated', color: 'bg-muted text-muted-foreground' },
  submitted_for_approval: { label: 'Submitted for Approval', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  approval_approved: { label: 'Approved', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' },
  approval_rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  esign_sent: { label: 'Sent for Signature', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  esign_viewed: { label: 'Signature Viewed', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
  esign_signed: { label: 'Signed', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' },
  esign_declined: { label: 'Signature Declined', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  status_changed: { label: 'Status Changed', color: 'bg-muted text-muted-foreground' },
};

const ProposalAuditLog: React.FC<ProposalAuditLogProps> = ({ proposalId }) => {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['proposal-audit-log', proposalId],
    queryFn: async () => {
      if (!proposalId) return [];
      const { data, error } = await supabase
        .from('proposal_audit_log')
        .select('*')
        .eq('proposal_id', proposalId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!proposalId,
  });

  if (!proposalId) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground text-sm">
          Save the proposal first to view audit logs.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          Audit Trail
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : logs.length > 0 ? (
          <ScrollArea className="max-h-[400px]">
            <div className="space-y-2">
              {logs.map((log: any) => {
                const cfg = actionLabels[log.action] || { label: log.action, color: 'bg-muted text-muted-foreground' };
                return (
                  <div key={log.id} className="flex items-start gap-3 p-2 border-b last:border-b-0">
                    <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`text-[10px] ${cfg.color}`}>{cfg.label}</Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {format(new Date(log.created_at), 'dd MMM yyyy, hh:mm a')}
                        </span>
                      </div>
                      {log.details && typeof log.details === 'object' && Object.keys(log.details).length > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                          {JSON.stringify(log.details).slice(0, 100)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        ) : (
          <p className="text-xs text-muted-foreground text-center py-4">No activity recorded yet.</p>
        )}
      </CardContent>
    </Card>
  );
};

export default ProposalAuditLog;
