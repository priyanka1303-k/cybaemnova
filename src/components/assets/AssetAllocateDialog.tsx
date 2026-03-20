import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateAllocation } from '@/hooks/useAssets';
import { Loader2, UserPlus } from 'lucide-react';
import type { Asset } from '@/hooks/useAssets';

interface AssetAllocateDialogProps {
  asset: Asset | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AssetAllocateDialog: React.FC<AssetAllocateDialogProps> = ({ asset, open, onOpenChange }) => {
  const [form, setForm] = useState<Record<string, any>>({});
  const createAllocation = useCreateAllocation();

  if (!asset) return null;

  const handleSubmit = () => {
    createAllocation.mutate({
      asset_id: asset.id,
      allocation_type: form.allocation_type || 'employee',
      allocation_date: form.allocation_date || new Date().toISOString().split('T')[0],
      expected_return_date: form.expected_return_date || null,
      condition_at_allocation: form.condition || 'good',
      notes: form.notes || null,
    }, {
      onSuccess: () => { onOpenChange(false); setForm({}); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm">Allocate: {asset.name}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div>
            <Label className="text-xs">Allocation Type</Label>
            <Select value={form.allocation_type || 'employee'} onValueChange={v => setForm(f => ({ ...f, allocation_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="employee">Employee</SelectItem>
                <SelectItem value="client">Client</SelectItem>
                <SelectItem value="department">Department</SelectItem>
                <SelectItem value="project">Project</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Allocation Date</Label><Input type="date" value={form.allocation_date || new Date().toISOString().split('T')[0]} onChange={e => setForm(f => ({ ...f, allocation_date: e.target.value }))} /></div>
            <div><Label className="text-xs">Expected Return</Label><Input type="date" value={form.expected_return_date || ''} onChange={e => setForm(f => ({ ...f, expected_return_date: e.target.value }))} /></div>
          </div>
          <div>
            <Label className="text-xs">Condition</Label>
            <Select value={form.condition || 'good'} onValueChange={v => setForm(f => ({ ...f, condition: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
                <SelectItem value="poor">Poor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Notes</Label><Textarea value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
          <Button onClick={handleSubmit} disabled={createAllocation.isPending}>
            {createAllocation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <UserPlus className="w-4 h-4 mr-1" />} Allocate Asset
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssetAllocateDialog;
