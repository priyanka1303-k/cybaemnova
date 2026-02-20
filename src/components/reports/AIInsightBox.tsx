import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Brain, Sparkles, TrendingUp, AlertTriangle, Info, RefreshCw, ChevronDown, ChevronUp, Zap } from 'lucide-react';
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

  const config = {
    trend: {
      gradient: 'from-success/10 via-success/5 to-transparent',
      border: 'border-success/25',
      icon: TrendingUp,
      iconBg: 'bg-success/15',
      iconColor: 'text-success',
      badgeBg: 'bg-success/15 text-success border-success/20',
      label: 'Growth Signal',
      pulse: 'bg-success',
    },
    alert: {
      gradient: 'from-warning/10 via-warning/5 to-transparent',
      border: 'border-warning/25',
      icon: AlertTriangle,
      iconBg: 'bg-warning/15',
      iconColor: 'text-warning',
      badgeBg: 'bg-warning/15 text-warning border-warning/20',
      label: 'Attention Required',
      pulse: 'bg-warning',
    },
    info: {
      gradient: 'from-primary/10 via-primary/5 to-transparent',
      border: 'border-primary/25',
      icon: Info,
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      badgeBg: 'bg-primary/15 text-primary border-primary/20',
      label: 'AI Intelligence',
      pulse: 'bg-primary',
    },
  }[insight.icon];

  const StatusIcon = config.icon;

  return (
    <Card className={cn('border overflow-hidden transition-all duration-300', config.border)}>
      <div className={cn('absolute inset-0 bg-gradient-to-r opacity-60', config.gradient)} />
      <CardContent className="pt-3.5 pb-3.5 relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1">
            {/* Icon cluster */}
            <div className="flex-shrink-0 relative">
              <div className={cn('p-2 rounded-xl', config.iconBg)}>
                <Brain className={cn('h-4 w-4', config.iconColor)} />
              </div>
              <div className={cn('absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full animate-pulse', config.pulse)} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Sparkles className={cn('h-3 w-3', config.iconColor)} />
                  <span className="text-xs font-bold text-foreground">AI Insight</span>
                </div>
                <Badge className={cn('text-[10px] h-4 px-1.5 border font-medium', config.badgeBg)}>
                  {config.label}
                </Badge>
                <Badge variant="secondary" className="text-[10px] h-4 px-1.5">Live</Badge>
              </div>

              {expanded && (
                <>
                  <p className="text-xs text-muted-foreground leading-relaxed">{insight.text}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {insight.highlights.map((h, i) => (
                      <span key={i} className={cn(
                        'inline-flex items-center gap-1 text-[10px] h-5 px-2 rounded-full border font-medium',
                        config.badgeBg
                      )}>
                        <Zap className="h-2 w-2" />
                        {h}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-lg hover:bg-muted/80">
              <RefreshCw className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-lg hover:bg-muted/80" onClick={() => setExpanded(v => !v)}>
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIInsightBox;
