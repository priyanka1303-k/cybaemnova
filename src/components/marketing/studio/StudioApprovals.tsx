import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CheckCircle2, XCircle, Clock, ShieldAlert, ImageIcon } from 'lucide-react';
import { format } from 'date-fns';
import { useMarketingApprovals, useBulkApproveAssets } from './useStudioData';
import { useAuth } from '@/contexts/AuthContext';
import { isAdminRole } from '@/types/crm';

const StudioApprovals: React.FC = () => {
  const { role, roles } = useAuth();
  const effectiveRoles = (roles?.length ? roles : (role ? [role] : [])) as string[];
  const canApprove = effectiveRoles.some(r => isAdminRole(r));

  const { data: pending = [], isLoading } = useMarketingApprovals();
  const bulk = useBulkApproveAssets();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');

  const allSelected = useMemo(
    () => pending.length > 0 && pending.every(a => selected.has(a.id)),
    [pending, selected]
  );

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pending.map(p => p.id)));

  const doApprove = () => {
    if (!selected.size) return;
    bulk.mutate({ ids: Array.from(selected), approve: true }, {
      onSuccess: () => setSelected(new Set()),
    });
  };
  const doReject = () => {
    if (!selected.size) return;
    bulk.mutate({ ids: Array.from(selected), approve: false, reason }, {
      onSuccess: () => { setSelected(new Set()); setRejectOpen(false); setReason(''); },
    });
  };

  if (!canApprove) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <ShieldAlert className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">Approval queue is restricted</p>
          <p className="text-xs text-muted-foreground mt-1">Only admins can approve marketing creatives.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-2"><Clock className="h-4 w-4" /> Pending Approvals</h3>
          <p className="text-xs text-muted-foreground">{pending.length} creative(s) awaiting your decision</p>
        </div>
        <div className="flex items-center gap-2">
          {pending.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <Checkbox checked={allSelected} onCheckedChange={toggleAll} /> Select all
            </label>
          )}
          <Badge variant="secondary">{selected.size} selected</Badge>
          <Button variant="outline" size="sm" disabled={!selected.size || bulk.isPending}
            className="border-red-300 text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
            onClick={() => setRejectOpen(true)}>
            <XCircle className="h-3.5 w-3.5 mr-1" /> Reject Selected
          </Button>
          <Button size="sm" disabled={!selected.size || bulk.isPending}
            className="bg-emerald-600 hover:bg-emerald-700" onClick={doApprove}>
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve Selected
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">Loading…</div>
      ) : pending.length === 0 ? (
        <Card><CardContent className="py-16 flex flex-col items-center text-muted-foreground">
          <CheckCircle2 className="h-10 w-10 mb-2 text-emerald-500" />
          <p className="text-sm">All caught up — no pending creatives.</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {pending.map((a) => {
            const isSel = selected.has(a.id);
            return (
              <Card key={a.id} className={isSel ? 'ring-2 ring-primary' : ''}>
                <div className="relative aspect-video bg-muted/30 overflow-hidden">
                  {a.image_url ? (
                    <img src={a.image_url} alt={a.title ?? ''} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><ImageIcon className="h-8 w-8 text-muted-foreground" /></div>
                  )}
                  <div className="absolute top-2 left-2 bg-background/90 backdrop-blur rounded p-1">
                    <Checkbox checked={isSel} onCheckedChange={() => toggle(a.id)} />
                  </div>
                  <Badge variant="secondary" className="absolute top-2 right-2 text-[10px]">Pending</Badge>
                </div>
                <CardContent className="p-3 space-y-1.5">
                  <div className="text-sm font-medium line-clamp-1">{a.title || a.prompt}</div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.prompt}</p>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{a.platform || a.asset_type}</span>
                    <span>{format(new Date(a.created_at), 'PP')}</span>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1 border-red-300 text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                      disabled={bulk.isPending}
                      onClick={() => { setSelected(new Set([a.id])); setRejectOpen(true); }}>
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                    </Button>
                    <Button size="sm" className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                      disabled={bulk.isPending}
                      onClick={() => bulk.mutate({ ids: [a.id], approve: true })}>
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {selected.size} creative(s)</DialogTitle>
          </DialogHeader>
          <Textarea placeholder="Reason for rejection (optional)" value={reason} onChange={(e) => setReason(e.target.value)} rows={4} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button onClick={doReject} disabled={bulk.isPending} className="bg-red-600 hover:bg-red-700">Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudioApprovals;
