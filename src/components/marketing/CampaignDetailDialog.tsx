import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { MarketingCampaign, CAMPAIGN_CHANNELS } from '@/hooks/useMarketingCampaigns';
import { format } from 'date-fns';
import { IndianRupee, Users, Target, TrendingUp } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: MarketingCampaign;
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-green-500/15 text-green-700 dark:text-green-400',
  paused: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  completed: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  cancelled: 'bg-red-500/15 text-red-700 dark:text-red-400',
};

const CampaignDetailDialog: React.FC<Props> = ({ open, onOpenChange, campaign }) => {
  const channelLabel = CAMPAIGN_CHANNELS.find(c => c.value === campaign.channel)?.label || campaign.channel;
  const budgetUsed = Number(campaign.budget) > 0 ? (Number(campaign.spent) / Number(campaign.budget)) * 100 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {campaign.campaign_name}
            <Badge className={`text-xs ${statusColors[campaign.status]}`}>{campaign.status}</Badge>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-muted/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="w-3.5 h-3.5" /> Leads Generated</div>
              <p className="text-xl font-bold text-foreground">{campaign.leads_generated}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Target className="w-3.5 h-3.5" /> Prospects</div>
              <p className="text-xl font-bold text-foreground">{campaign.prospects_created}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><TrendingUp className="w-3.5 h-3.5" /> Deals Converted</div>
              <p className="text-xl font-bold text-foreground">{campaign.deals_converted}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><IndianRupee className="w-3.5 h-3.5" /> Cost per Lead</div>
              <p className="text-xl font-bold text-foreground">₹{Number(campaign.cost_per_lead).toLocaleString()}</p>
            </div>
          </div>

          {/* Budget */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Budget Usage</span>
              <span className="font-medium">₹{Number(campaign.spent).toLocaleString()} / ₹{Number(campaign.budget).toLocaleString()}</span>
            </div>
            <Progress value={Math.min(budgetUsed, 100)} className="h-2" />
          </div>

          {/* Details */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Channel:</span> <span className="font-medium">{channelLabel}</span></div>
            <div><span className="text-muted-foreground">Conv. Rate:</span> <span className="font-medium">{Number(campaign.conversion_rate).toFixed(1)}%</span></div>
            <div><span className="text-muted-foreground">Start:</span> <span className="font-medium">{campaign.start_date ? format(new Date(campaign.start_date), 'dd MMM yyyy') : '—'}</span></div>
            <div><span className="text-muted-foreground">End:</span> <span className="font-medium">{campaign.end_date ? format(new Date(campaign.end_date), 'dd MMM yyyy') : '—'}</span></div>
            <div className="col-span-2"><span className="text-muted-foreground">Target Audience:</span> <span className="font-medium">{campaign.target_audience || '—'}</span></div>
            <div className="col-span-2"><span className="text-muted-foreground">Owner:</span> <span className="font-medium">{(campaign as any).owner?.full_name || '—'}</span></div>
          </div>

          {campaign.description && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">Description</p>
              <p className="text-sm text-foreground">{campaign.description}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CampaignDetailDialog;
