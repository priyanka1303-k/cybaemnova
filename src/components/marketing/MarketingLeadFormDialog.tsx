import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMarketingLeads, LEAD_SOURCE_OPTIONS } from '@/hooks/useMarketingLeads';
import { MarketingCampaign } from '@/hooks/useMarketingCampaigns';
import { Loader2 } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaigns: MarketingCampaign[];
}

const MarketingLeadFormDialog: React.FC<Props> = ({ open, onOpenChange, campaigns }) => {
  const { createLead } = useMarketingLeads();
  const [form, setForm] = useState({
    lead_name: '', email: '', phone: '', company_name: '', designation: '',
    lead_source: 'website', campaign_id: '', utm_source: '', utm_medium: '',
    utm_campaign: '', notes: '',
  });

  const handleSubmit = () => {
    createLead.mutate({
      ...form,
      campaign_id: form.campaign_id || null,
    } as any, {
      onSuccess: () => {
        onOpenChange(false);
        setForm({ lead_name: '', email: '', phone: '', company_name: '', designation: '', lead_source: 'website', campaign_id: '', utm_source: '', utm_medium: '', utm_campaign: '', notes: '' });
      },
    });
  };

  const set = (key: string, val: string) => setForm(p => ({ ...p, [key]: val }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Add Marketing Lead</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Name *</Label><Input value={form.lead_name} onChange={e => set('lead_name', e.target.value)} /></div>
            <div><Label>Email</Label><Input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Phone</Label><Input value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div><Label>Company</Label><Input value={form.company_name} onChange={e => set('company_name', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Designation</Label><Input value={form.designation} onChange={e => set('designation', e.target.value)} /></div>
            <div>
              <Label>Source</Label>
              <Select value={form.lead_source} onValueChange={v => set('lead_source', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAD_SOURCE_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Campaign</Label>
            <Select value={form.campaign_id} onValueChange={v => set('campaign_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select campaign (optional)" /></SelectTrigger>
              <SelectContent>
                {campaigns.map(c => <SelectItem key={c.id} value={c.id}>{c.campaign_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label className="text-xs">UTM Source</Label><Input value={form.utm_source} onChange={e => set('utm_source', e.target.value)} className="text-xs" /></div>
            <div><Label className="text-xs">UTM Medium</Label><Input value={form.utm_medium} onChange={e => set('utm_medium', e.target.value)} className="text-xs" /></div>
            <div><Label className="text-xs">UTM Campaign</Label><Input value={form.utm_campaign} onChange={e => set('utm_campaign', e.target.value)} className="text-xs" /></div>
          </div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!form.lead_name || createLead.isPending}>
            {createLead.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            Add Lead
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MarketingLeadFormDialog;
