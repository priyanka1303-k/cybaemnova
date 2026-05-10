import { usePendingApprovals, useDecideApproval } from '@/m/hooks/useTechnicianData';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { Check, X, Shield, Lock, Key, ShoppingCart, FileQuestion, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { logMobileAudit } from '@/m/lib/audit';

const TYPE_META: Record<string, { icon: any; label: string; policy: string; color: string; }> = {
  vpn:         { icon: Shield,      label: 'VPN access',      policy: 'Verify identity, asset compliance, role need-to-know.', color: 'bg-blue-100 text-blue-700' },
  firewall:    { icon: Lock,        label: 'Firewall change', policy: 'Confirm change ticket exists, peer-review required.',   color: 'bg-orange-100 text-orange-700' },
  access:      { icon: Key,         label: 'Access request',  policy: 'Manager approval & least-privilege check required.',     color: 'bg-purple-100 text-purple-700' },
  procurement: { icon: ShoppingCart,label: 'Procurement',     policy: 'Budget code & vendor verification required.',            color: 'bg-emerald-100 text-emerald-700' },
  other:       { icon: FileQuestion,label: 'Other',           policy: 'Review attached context before deciding.',                color: 'bg-slate-100 text-slate-700' },
};

export default function MApprovals() {
  const { data = [], isLoading } = usePendingApprovals();
  const decide = useDecideApproval();
  const { toast } = useToast();
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const handle = async (id: string, status: 'approved' | 'rejected', type: string) => {
    if (status === 'rejected' && reasonFor !== id) { setReasonFor(id); return; }
    await decide.mutateAsync({ id, status, reason: reason || undefined });
    await logMobileAudit({ action: `approval.${status}`, entityType: 'approval', entityId: id, metadata: { type, reason } });
    setReasonFor(null); setReason('');
    toast({ title: status === 'approved' ? 'Approved' : 'Rejected' });
  };

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-bold">Approvals</h1>
      {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
      {!isLoading && data.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No pending approvals</div>}

      {data.map((a: any) => {
        const type = (a.approval_type || a.request_type || 'other') as keyof typeof TYPE_META;
        const meta = TYPE_META[type] || TYPE_META.other;
        const Icon = meta.icon;
        return (
          <Card key={a.id} className="p-3 space-y-2">
            <div className="flex items-center justify-between">
              <Badge className={meta.color}><Icon className="size-3 mr-1"/>{meta.label}</Badge>
              <span className="text-[10px] text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
            </div>
            <div className="font-semibold text-sm">{a.title}</div>
            {a.description && <p className="text-sm text-muted-foreground">{a.description}</p>}
            {(a.policy_notes || meta.policy) && (
              <div className="flex items-start gap-1.5 text-[11px] text-indigo-900 bg-indigo-50 rounded p-2">
                <Info className="size-3 mt-0.5 shrink-0"/>
                <span>{a.policy_notes || meta.policy}</span>
              </div>
            )}
            {reasonFor === a.id && (
              <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejection (optional)"/>
            )}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => handle(a.id, 'rejected', type)}>
                <X className="size-4 mr-1"/>{reasonFor === a.id ? 'Confirm reject' : 'Reject'}
              </Button>
              <Button size="sm" className="flex-1" onClick={() => handle(a.id, 'approved', type)}>
                <Check className="size-4 mr-1"/>Approve
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
