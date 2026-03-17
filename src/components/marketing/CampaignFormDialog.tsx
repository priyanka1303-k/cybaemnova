import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMarketingCampaigns, CAMPAIGN_CHANNELS, CAMPAIGN_STATUS_OPTIONS, MarketingCampaign } from '@/hooks/useMarketingCampaigns';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: MarketingCampaign | null;
}

const CampaignFormDialog: React.FC<Props> = ({ open, onOpenChange, campaign }) => {
  const { createCampaign, updateCampaign } = useMarketingCampaigns();
  const { user } = useAuth();
  const isEdit = !!campaign;

  const [form, setForm] = useState({
    campaign_name: '',
    channel: 'google_ads',
    budget: 0,
    spent: 0,
    start_date: '',
    end_date: '',
    target_audience: '',
    status: 'draft' as MarketingCampaign['status'],
    description: '',
    leads_generated: 0,
    prospects_created: 0,
    deals_converted: 0,
  });

  useEffect(() => {
    if (campaign) {
      setForm({
        campaign_name: campaign.campaign_name,
        channel: campaign.channel,
        budget: Number(campaign.budget),
        spent: Number(campaign.spent),
        start_date: campaign.start_date || '',
        end_date: campaign.end_date || '',
        target_audience: campaign.target_audience || '',
        status: campaign.status,
        description: campaign.description || '',
        leads_generated: campaign.leads_generated,
        prospects_created: campaign.prospects_created,
        deals_converted: campaign.deals_converted,
      });
    } else {
      setForm({
        campaign_name: '', channel: 'google_ads', budget: 0, spent: 0,
        start_date: '', end_date: '', target_audience: '', status: 'draft',
        description: '', leads_generated: 0, prospects_created: 0, deals_converted: 0,
      });
    }
  }, [campaign, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      campaign_owner: user?.id,
      cost_per_lead: form.leads_generated > 0 ? form.spent / form.leads_generated : 0,
      conversion_rate: form.leads_generated > 0 ? (form.deals_converted / form.leads_generated) * 100 : 0,
    };

    if (isEdit) {
      await updateCampaign.mutateAsync({ id: campaign!.id, ...payload });
    } else {
      await createCampaign.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  const isPending = createCampaign.isPending || updateCampaign.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Campaign' : 'Create Campaign'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Campaign Name *</Label>
            <Input required value={form.campaign_name} onChange={e => setForm(f => ({ ...f, campaign_name: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Channel</Label>
              <Select value={form.channel} onValueChange={v => setForm(f => ({ ...f, channel: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CAMPAIGN_CHANNELS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as MarketingCampaign['status'] }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CAMPAIGN_STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Budget (₹)</Label>
              <Input type="number" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>Spent (₹)</Label>
              <Input type="number" value={form.spent} onChange={e => setForm(f => ({ ...f, spent: Number(e.target.value) }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
            </div>
            <div>
              <Label>End Date</Label>
              <Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
            </div>
          </div>
          <div>
            <Label>Target Audience</Label>
            <Input value={form.target_audience} onChange={e => setForm(f => ({ ...f, target_audience: e.target.value }))} placeholder="e.g. SMBs in India, Tech startups" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Leads Generated</Label>
              <Input type="number" value={form.leads_generated} onChange={e => setForm(f => ({ ...f, leads_generated: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>Prospects Created</Label>
              <Input type="number" value={form.prospects_created} onChange={e => setForm(f => ({ ...f, prospects_created: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>Deals Converted</Label>
              <Input type="number" value={form.deals_converted} onChange={e => setForm(f => ({ ...f, deals_converted: Number(e.target.value) }))} />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEdit ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CampaignFormDialog;
