import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Brain, Sparkles, TrendingUp, AlertTriangle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface AIInsightBoxProps {
  tab: string;
  filters: Record<string, string>;
}

const insightsByTab: Record<string, { icon: 'trend' | 'alert' | 'info'; text: string; highlights: string[] }> = {
  executive: {
    icon: 'trend',
    text: 'Revenue is up 18% compared to last month. Main driver: DevOps industry deals from UK. Risk: 3 high-value deals stuck in negotiation stage for 12+ days.',
    highlights: ['Revenue +18% MoM', 'UK DevOps sector surging', '3 deals at risk'],
  },
  sales: {
    icon: 'trend',
    text: 'Lead conversion rate improved to 34% this month. HOT leads from LinkedIn have 2.4x higher close rate. 6 leads aged >30 days with no activity — recommend immediate re-engagement.',
    highlights: ['Conversion 34%', 'LinkedIn leads 2.4x better', '6 aged leads need attention'],
  },
  pipeline: {
    icon: 'alert',
    text: 'Weighted pipeline value is ₹2.1Cr for next 90 days. Forecast accuracy is 79%. 4 deals have stagnated in Proposal stage for 15+ days — sales velocity is below benchmark.',
    highlights: ['Pipeline ₹2.1Cr', 'Forecast accuracy 79%', '4 stagnant deals'],
  },
  ai: {
    icon: 'info',
    text: 'AI detected 2 high churn-risk accounts (TechCorp, GlobalIT). 5 upsell opportunities worth ₹45L identified. AI pricing optimization could improve margins by 12% on pending proposals.',
    highlights: ['2 churn risks', '5 upsell opportunities', 'Margin improvement +12%'],
  },
  projects: {
    icon: 'alert',
    text: 'SLA compliance is at 87% this month, below 90% target. 2 projects are running over budget by 15–22%. Delivery team utilization is at 94% — risk of burnout.',
    highlights: ['SLA 87% (target 90%)', '2 over-budget projects', 'Team at 94% capacity'],
  },
  incentives: {
    icon: 'trend',
    text: 'Total incentive payout this quarter: ₹8.2L. Top performer exceeded target by 42%. AI recommends adjusting commission slabs for mid-tier performers to boost overall team output.',
    highlights: ['Payout ₹8.2L QTD', 'Top rep +42%', 'Slab adjustment recommended'],
  },
  customer: {
    icon: 'alert',
    text: 'Average NPS score: 67 (Good). 3 accounts flagged as At-Risk with declining engagement. 5 contracts up for renewal in next 30 days worth ₹18L — immediate action needed.',
    highlights: ['NPS 67', '3 at-risk accounts', '₹18L renewals due'],
  },
  billing: {
    icon: 'trend',
    text: 'MRR grew by 8.3% this month. Trial-to-paid conversion is at 31%. 4 accounts in grace period totaling ₹2.4L at risk of churn. Billing failure rate: 2.1%.',
    highlights: ['MRR +8.3%', 'Trial conversion 31%', '₹2.4L grace period risk'],
  },
  system: {
    icon: 'info',
    text: 'API uptime is 99.7% this month. Top 3 consumers account for 68% of total API calls. 2 rate limit breaches detected from Tenant ID: acme-corp. Storage usage growing at 12% MoM.',
    highlights: ['Uptime 99.7%', '2 rate limit breaches', 'Storage +12% MoM'],
  },
  security: {
    icon: 'alert',
    text: '47 failed login attempts detected in last 7 days. 2 permission changes made outside business hours. 1 data export of >10,000 records flagged for review.',
    highlights: ['47 failed logins', '2 suspicious permission changes', '1 large export flagged'],
  },
  workflow: {
    icon: 'info',
    text: '94 workflow executions this month with 91.5% success rate. Top trigger: Lead status change. 3 workflows have >10% failure rate — review recommended.',
    highlights: ['94 executions', '91.5% success rate', '3 failing workflows'],
  },
  communication: {
    icon: 'trend',
    text: 'Email open rate: 38% (industry avg: 21%). Call answer rate dropped to 52% this week. WhatsApp has 3x better response rate than email for follow-ups.',
    highlights: ['Email open 38%', 'Call rate dip -52%', 'WhatsApp 3x more effective'],
  },
};

const AIInsightBox: React.FC<AIInsightBoxProps> = ({ tab, filters }) => {
  const [expanded, setExpanded] = useState(true);
  const insight = insightsByTab[tab] || insightsByTab.executive;

  const iconColor = insight.icon === 'trend' ? 'text-emerald-500' :
    insight.icon === 'alert' ? 'text-amber-500' : 'text-blue-500';
  const bgColor = insight.icon === 'trend' ? 'bg-emerald-500/5 border-emerald-500/20' :
    insight.icon === 'alert' ? 'bg-amber-500/5 border-amber-500/20' : 'bg-blue-500/5 border-blue-500/20';

  return (
    <Card className={cn('border', bgColor)}>
      <CardContent className="pt-3 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 flex-1">
            <div className={cn('mt-0.5 flex-shrink-0', iconColor)}>
              <Brain className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> AI Insight
                </span>
                <Badge variant="secondary" className="text-[10px] h-4 px-1.5">Live</Badge>
              </div>
              {expanded && (
                <>
                  <p className="text-xs text-muted-foreground leading-relaxed">{insight.text}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {insight.highlights.map((h, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] h-5 px-2 font-normal">
                        {h}
                      </Badge>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <RefreshCw className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setExpanded(v => !v)}>
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIInsightBox;
