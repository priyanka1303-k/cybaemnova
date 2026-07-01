import React, { useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useMarketingCampaigns, MarketingCampaign } from '@/hooks/useMarketingCampaigns';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: MarketingCampaign;
}

const ScheduleCampaignDialog: React.FC<Props> = ({ open, onOpenChange, campaign }) => {
  const { scheduleCampaign } = useMarketingCampaigns();
  const [startDate, setStartDate] = useState(campaign.start_date || '');
  const [endDate, setEndDate] = useState(campaign.end_date || '');

  const submit = async () => {
    if (!startDate) return;
    await scheduleCampaign.mutateAsync({
      id: campaign.id,
      start_date: startDate,
      end_date: endDate || null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule campaign</DialogTitle>
          <DialogDescription>
            Set start and end dates for "{campaign.campaign_name}". Saving will activate the campaign.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="start">Start date</Label>
            <Input id="start" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="end">End date (optional)</Label>
            <Input id="end" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!startDate || scheduleCampaign.isPending}>
            {scheduleCampaign.isPending ? 'Saving...' : 'Schedule & Activate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ScheduleCampaignDialog;
