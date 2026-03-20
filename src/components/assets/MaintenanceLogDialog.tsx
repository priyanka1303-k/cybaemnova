import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateMaintenanceLog } from '@/hooks/useAssets';
import { Loader2, Wrench } from 'lucide-react';
import type { Asset } from '@/hooks/useAssets';

interface MaintenanceLogDialogProps {
  asset: Asset | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MaintenanceLogDialog: React.FC<MaintenanceLogDialogProps> = ({ asset, open, onOpenChange }) => {
  const [form, setForm] = useState<Record<string, any>>({});
  const createLog = useCreateMaintenanceLog();

  if (!asset) return null;

  const handleSubmit = () => {
    createLog.mutate({
      asset_id: asset.id,
      maintenance_type: form.maintenance_type || 'repair',
      title: form.title,
      description: form.description || null,
      vendor_name: form.vendor_name || null,
      start_date: form.start_date || new Date().toISOString().split('T')[0],
      end_date: form.end_date || null,
      cost: form.cost ? parseFloat(form.cost) : 0,
      resolution: form.resolution || null,
      is_warranty_claim: form.is_warranty_claim === 'true',
    }, {
      onSuccess: () => { onOpenChange(false); setForm({}); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-sm">Service Log: {asset.name}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div><Label className="text-xs">Title *</Label><Input value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Screen replacement" /></div>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={form.maintenance_type || 'repair'} onValueChange={v => setForm(f => ({ ...f, maintenance_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="preventive">Preventive</SelectItem>
                <SelectItem value="repair">Repair</SelectItem>
                <SelectItem value="upgrade">Upgrade</SelectItem>
                <SelectItem value="inspection">Inspection</SelectItem>
                <SelectItem value="cleaning">Cleaning</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Issue Description</Label><Textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Service Date</Label><Input type="date" value={form.start_date || new Date().toISOString().split('T')[0]} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
            <div><Label className="text-xs">Completed Date</Label><Input type="date" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Cost (₹)</Label><Input type="number" value={form.cost || ''} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} /></div>
            <div><Label className="text-xs">Vendor</Label><Input value={form.vendor_name || ''} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))} /></div>
          </div>
          <div><Label className="text-xs">Resolution</Label><Textarea value={form.resolution || ''} onChange={e => setForm(f => ({ ...f, resolution: e.target.value }))} rows={2} /></div>
          <div>
            <Label className="text-xs">Warranty Claim?</Label>
            <Select value={form.is_warranty_claim || 'false'} onValueChange={v => setForm(f => ({ ...f, is_warranty_claim: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="false">No</SelectItem>
                <SelectItem value="true">Yes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSubmit} disabled={!form.title || createLog.isPending}>
            {createLog.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Wrench className="w-4 h-4 mr-1" />} Add Service Log
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MaintenanceLogDialog;
