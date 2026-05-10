import { usePendingApprovals, useDecideApproval } from '@/m/hooks/useTechnicianData';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function MApprovals() {
  const { data = [], isLoading } = usePendingApprovals();
  const decide = useDecideApproval();
  const { toast } = useToast();
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const handle = async (id: string, status: 'approved' | 'rejected') => {
    if (status === 'rejected' && reasonFor !== id) { setReasonFor(id); return; }
    await decide.mutateAsync({ id, status, reason: reason || undefined });
    setReasonFor(null); setReason('');
    toast({ title: status === 'approved' ? 'Approved' : 'Rejected' });
  };

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-bold">Approvals</h1>
      {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
      {!isLoading && data.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No pending approvals</div>}

      {data.map((a: any) => (
        <Card key={a.id} className="p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground">{a.request_type}</span>
            <span className="text-[10px] text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
          </div>
          <div className="font-semibold">{a.title}</div>
          {a.description && <p className="text-sm text-muted-foreground">{a.description}</p>}
          {reasonFor === a.id && (
            <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejection (optional)"/>
          )}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={() => handle(a.id, 'rejected')}>
              <X className="size-4 mr-1"/>{reasonFor === a.id ? 'Confirm reject' : 'Reject'}
            </Button>
            <Button size="sm" className="flex-1" onClick={() => handle(a.id, 'approved')}>
              <Check className="size-4 mr-1"/>Approve
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
