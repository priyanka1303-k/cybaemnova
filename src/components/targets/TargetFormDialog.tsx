import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useTargets, useAssignableUsers, PERIOD_LABELS, TYPE_LABELS, BASIS_LABELS, type Target, type TargetPeriod, type TargetType, type RevenueBasis } from '@/hooks/useTargets';
import { addMonths, endOfMonth, endOfQuarter, endOfYear, format, startOfMonth, startOfQuarter, startOfYear } from 'date-fns';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Target | null;
  defaultUserId?: string;
}

const computePeriodDates = (period: TargetPeriod, anchor: Date = new Date()) => {
  switch (period) {
    case 'monthly': return { start: startOfMonth(anchor), end: endOfMonth(anchor) };
    case 'quarterly': return { start: startOfQuarter(anchor), end: endOfQuarter(anchor) };
    case 'half_yearly': {
      const m = anchor.getMonth();
      const start = new Date(anchor.getFullYear(), m < 6 ? 0 : 6, 1);
      const end = endOfMonth(addMonths(start, 5));
      return { start, end };
    }
    case 'yearly': return { start: startOfYear(anchor), end: endOfYear(anchor) };
    case 'custom': return { start: anchor, end: endOfMonth(anchor) };
  }
};

const TargetFormDialog: React.FC<Props> = ({ open, onOpenChange, initial, defaultUserId }) => {
  const { createTarget, updateTarget } = useTargets();
  const { data: users } = useAssignableUsers();

  const isEdit = !!initial;
  const [userId, setUserId] = useState(initial?.user_id || defaultUserId || '');
  const [targetType, setTargetType] = useState<TargetType>(initial?.target_type || 'revenue');
  const [period, setPeriod] = useState<TargetPeriod>(initial?.target_period || 'monthly');
  const [revenueBasis, setRevenueBasis] = useState<RevenueBasis>(initial?.revenue_basis || 'eligible');
  const [amount, setAmount] = useState<string>(initial?.target_amount?.toString() || '');
  const [dealCount, setDealCount] = useState<string>(initial?.deal_count_target?.toString() || '');
  const [start, setStart] = useState<string>(initial?.target_start_date || format(computePeriodDates('monthly').start, 'yyyy-MM-dd'));
  const [end, setEnd] = useState<string>(initial?.target_end_date || format(computePeriodDates('monthly').end, 'yyyy-MM-dd'));
  const [carryForward, setCarryForward] = useState<boolean>(initial?.carry_forward_enabled || false);
  const [notes, setNotes] = useState<string>(initial?.notes || '');

  useEffect(() => {
    if (!isEdit && period !== 'custom') {
      const d = computePeriodDates(period);
      setStart(format(d.start, 'yyyy-MM-dd'));
      setEnd(format(d.end, 'yyyy-MM-dd'));
    }
  }, [period, isEdit]);

  const valid = useMemo(() => {
    return userId && Number(amount) > 0 && start && end && new Date(end) >= new Date(start);
  }, [userId, amount, start, end]);

  const submit = async () => {
    const payload: Partial<Target> = {
      user_id: userId,
      target_type: targetType,
      target_period: period,
      revenue_basis: revenueBasis,
      target_amount: Number(amount),
      deal_count_target: dealCount ? Number(dealCount) : null,
      target_start_date: start,
      target_end_date: end,
      carry_forward_enabled: carryForward,
      notes: notes || null,
      is_active: true,
    };
    if (isEdit && initial) {
      await updateTarget.mutateAsync({ id: initial.id, ...payload });
    } else {
      await createTarget.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Target' : 'Assign New Target'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5 col-span-2">
            <Label>User</Label>
            <Select value={userId} onValueChange={setUserId} disabled={isEdit}>
              <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
              <SelectContent>
                {users?.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Target Type</Label>
            <Select value={targetType} onValueChange={(v) => setTargetType(v as TargetType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Period</Label>
            <Select value={period} onValueChange={(v) => setPeriod(v as TargetPeriod)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PERIOD_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Target Amount {targetType === 'deal_count' ? '(count)' : '(₹)'}</Label>
            <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" />
          </div>

          <div className="space-y-1.5">
            <Label>Optional Deal Count Target</Label>
            <Input type="number" value={dealCount} onChange={e => setDealCount(e.target.value)} placeholder="e.g. 10" />
          </div>

          <div className="space-y-1.5">
            <Label>Start Date</Label>
            <Input type="date" value={start} onChange={e => setStart(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>End Date</Label>
            <Input type="date" value={end} onChange={e => setEnd(e.target.value)} />
          </div>

          <div className="space-y-1.5 col-span-2">
            <Label>Revenue Basis</Label>
            <Select value={revenueBasis} onValueChange={(v) => setRevenueBasis(v as RevenueBasis)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(BASIS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              Determines how achieved revenue is calculated from deals.
            </p>
          </div>

          <div className="flex items-center justify-between col-span-2 rounded-lg border p-3">
            <div>
              <Label className="cursor-pointer">Carry forward unmet amount</Label>
              <p className="text-[11px] text-muted-foreground">Roll deficit into next period.</p>
            </div>
            <Switch checked={carryForward} onCheckedChange={setCarryForward} />
          </div>

          <div className="space-y-1.5 col-span-2">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Optional context" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!valid || createTarget.isPending || updateTarget.isPending}>
            {isEdit ? 'Save Changes' : 'Assign Target'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TargetFormDialog;
