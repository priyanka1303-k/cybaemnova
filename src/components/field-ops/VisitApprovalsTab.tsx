import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useFieldService } from '@/hooks/useFieldService';
import { useVisitApprovals } from '@/hooks/useVisitApprovals';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';
import { CheckCircle2, XCircle, Clock, ShieldAlert, Building2, User as UserIcon, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';
import type { ModuleType } from './ModuleFilterBar';
import VisitApprovalBadge from './VisitApprovalBadge';

interface Props { moduleFilter: ModuleType }

export const VisitApprovalsTab: React.FC<Props> = ({ moduleFilter }) => {
  const { visits } = useFieldService();
  const { approve } = useVisitApprovals();
  const { role } = useAuth();
  const canApprove = isManagerRole(role);

  const [action, setAction] = useState<{ visitId: string; approve: boolean } | null>(null);
  const [notes, setNotes] = useState('');

  const pending = useMemo(() => {
    let list = visits.filter(v => v.approval_status === 'pending');
    if (moduleFilter !== 'all') list = list.filter(v => v.module_type === moduleFilter);
    return list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [visits, moduleFilter]);

  if (!canApprove) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <ShieldAlert className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">Approval queue is restricted</p>
          <p className="text-xs text-muted-foreground mt-1">Only managers and admins can approve visit requests.</p>
        </CardContent>
      </Card>
    );
  }

  const submit = () => {
    if (!action) return;
    approve.mutate({ visitId: action.visitId, approve: action.approve, notes }, {
      onSuccess: () => { setAction(null); setNotes(''); },
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-2"><Clock className="h-4 w-4" /> Pending Approvals</h3>
          <p className="text-xs text-muted-foreground">{pending.length} visit(s) awaiting your decision</p>
        </div>
      </div>

      {pending.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-emerald-500" /> All caught up — no pending approvals.
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {pending.map(v => (
            <Card key={v.id} className="border-amber-200/60 dark:border-amber-800/40">
              <CardContent className="p-4 flex flex-col md:flex-row gap-3 md:items-center">
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold truncate">{v.visit_title || 'Untitled Visit'}</span>
                    {v.module_type && <Badge variant="outline" className="text-[10px] capitalize">{v.module_type}</Badge>}
                    <Badge variant="secondary" className="text-[10px] capitalize">{v.visit_type}</Badge>
                    <VisitApprovalBadge status={v.approval_status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{v.client_name || v.reference_label || 'No client'}</span>
                    <span className="flex items-center gap-1"><UserIcon className="h-3 w-3" />{v.engineer_name || 'Unassigned'}</span>
                    <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{format(new Date(v.visit_date), 'PP')}{v.scheduled_time ? ` · ${format(new Date(v.scheduled_time), 'p')}` : ''}</span>
                  </div>
                  {v.problem_description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{v.problem_description}</p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                    onClick={() => { setAction({ visitId: v.id, approve: false }); setNotes(''); }}>
                    <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                  </Button>
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => { setAction({ visitId: v.id, approve: true }); setNotes(''); }}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!action} onOpenChange={(o) => !o && setAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{action?.approve ? 'Approve Visit' : 'Reject Visit'}</DialogTitle>
          </DialogHeader>
          <Textarea placeholder={action?.approve ? 'Optional approval notes…' : 'Reason for rejection (recommended)'}
            value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAction(null)}>Cancel</Button>
            <Button onClick={submit} disabled={approve.isPending}
              className={action?.approve ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}>
              {action?.approve ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VisitApprovalsTab;
