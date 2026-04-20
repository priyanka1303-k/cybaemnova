import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useTargets, type TargetWithAchievement } from '@/hooks/useTargets';
import { formatCurrency } from '@/lib/formatters';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  target: TargetWithAchievement | null;
}

const AdjustAchievementDialog: React.FC<Props> = ({ open, onOpenChange, target }) => {
  const { adjustAchievement } = useTargets();
  const [adj, setAdj] = useState<string>(target?.manual_adjustment?.toString() || '0');
  const [reason, setReason] = useState<string>(target?.manual_adjustment_reason || '');

  React.useEffect(() => {
    setAdj(target?.manual_adjustment?.toString() || '0');
    setReason(target?.manual_adjustment_reason || '');
  }, [target]);

  if (!target) return null;

  const submit = async () => {
    await adjustAchievement.mutateAsync({
      id: target.id,
      manual_adjustment: Number(adj) || 0,
      reason,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Manual Adjustment</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="text-xs text-muted-foreground">
            Base target: <span className="font-medium text-foreground">{formatCurrency(target.target_amount)}</span><br />
            Currently achieved: <span className="font-medium text-foreground">{formatCurrency(target.achievement?.achieved_revenue || 0)}</span>
          </div>
          <div className="space-y-1.5">
            <Label>Adjustment Amount (₹)</Label>
            <Input type="number" value={adj} onChange={e => setAdj(e.target.value)} placeholder="Positive or negative" />
            <p className="text-[11px] text-muted-foreground">Added to the effective target. Use negative to reduce target.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Reason (required)</Label>
            <Textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} placeholder="e.g. Approved scope reduction" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!reason || adjustAchievement.isPending}>Save Adjustment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AdjustAchievementDialog;
