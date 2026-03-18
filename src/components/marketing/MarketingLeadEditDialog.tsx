import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMarketingLeads, MarketingLead, LEAD_SOURCE_OPTIONS, LEAD_STATUS_OPTIONS } from '@/hooks/useMarketingLeads';
import { MarketingCampaign } from '@/hooks/useMarketingCampaigns';
import { Loader2 } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: MarketingLead;
  campaigns: MarketingCampaign[];
}

const MarketingLeadEditDialog: React.FC<Props> = ({ open, onOpenChange, lead, campaigns }) => {
  const { updateLead } = useMarketingLeads();
  const [form, setForm] = useState({
    lead_name: '', email: '', phone: '', company_name: '', designation: '',
    lead_source: 'website', campaign_id: '', status: 'new',
    utm_source: '', utm_medium: '', utm_campaign: '',
    lead_score: 0, notes: '',
  });

  useEffect(() => {
    if (lead && open) {
      setForm({
        lead_name: lead.lead_name || '',
        email: lead.email || '',
        phone: lead.phone || '',
        company_name: lead.company_name || '',
        designation: lead.designation || '',
        lead_source: lead.lead_source || 'website',
        campaign_id: lead.campaign_id || '',
        status: lead.status || 'new',
        utm_source: lead.utm_source || '',
        utm_medium: lead.utm_medium || '',
        utm_campaign: lead.utm_campaign || '',
        lead_score: lead.lead_score || 0,
        notes: lead.notes || '',
      });
    }
  }, [lead, open]);

  const handleSubmit = () => {
    updateLead.mutate({
      id: lead.id,
      lead_name: form.lead_name,
      email: form.email || null,
      phone: form.phone || null,
      company_name: form.company_name || null,
      designation: form.designation || null,
      lead_source: form.lead_source,
      campaign_id: form.campaign_id || null,
      status: form.status as MarketingLead['status'],
      utm_source: form.utm_source || null,
      utm_medium: form.utm_medium || null,
      utm_campaign: form.utm_campaign || null,
      lead_score: form.lead_score,
      notes: form.notes || null,
    }, {
      onSuccess: () => onOpenChange(false),
    });
  };

  const set = (key: string, val: string | number) => setForm(p => ({ ...p, [key]: val }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Marketing Lead</DialogTitle></DialogHeader>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => set('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAD_STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Lead Score</Label>
              <Input type="number" min={0} max={100} value={form.lead_score} onChange={e => set('lead_score', parseInt(e.target.value) || 0)} />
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
          <Button onClick={handleSubmit} disabled={!form.lead_name || updateLead.isPending}>
            {updateLead.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MarketingLeadEditDialog;
