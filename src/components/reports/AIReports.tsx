import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Brain, AlertTriangle, TrendingUp, DollarSign, Users, Zap } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const churnRisk = [
  { client: 'TechCorp Solutions', risk: 87, reason: 'No activity 45 days', value: 4200000 },
  { client: 'GlobalIT Services', risk: 74, reason: 'NPS dropped to 32', value: 2800000 },
  { client: 'StartupXYZ', risk: 61, reason: 'Overdue invoice', value: 1200000 },
];

const upsellOpps = [
  { client: 'Acme Corp', service: 'Cloud Migration', value: 1800000, confidence: 82 },
  { client: 'MegaTech', service: 'DevSecOps Add-on', value: 1200000, confidence: 76 },
  { client: 'FinanceHub', service: 'AI Analytics', value: 950000, confidence: 71 },
  { client: 'RetailGroup', service: 'Staff Aug × 3', value: 720000, confidence: 64 },
  { client: 'HealthTech', service: 'QA Automation', value: 540000, confidence: 58 },
];

const dealRiskData = [
  { deal: 'EcomDeal Q1', score: 78, stage: 'Negotiation', stuck: '14 days' },
  { deal: 'BankingAPI Project', score: 65, stage: 'Proposal', stuck: '21 days' },
  { deal: 'LogisticsCRM', score: 52, stage: 'Negotiation', stuck: '18 days' },
  { deal: 'EduTech Portal', score: 41, stage: 'Qualification', stuck: '9 days' },
];

const aiWeeklySummary = {
  revenue: '↑18% MoM',
  topDeal: 'EcomDeal Q1 - ₹24L',
  churnAlerts: 3,
  upsellReady: 5,
  staffingRisk: 'Delivery team at 94%',
  sentiment: 'Positive (78% of calls)',
};

const fmt = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

const AIReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Avg Deal Risk Score" value="48/100" change="Moderate" positive icon={AlertTriangle} />
      <KPICard label="Churn Risk Accounts" value="3" change="↑1 this week" positive={false} icon={Users} />
      <KPICard label="Upsell Opportunities" value="5 deals" change="₹52L potential" positive icon={TrendingUp} />
      <KPICard label="Pricing Optimization" value="+12% margin" change="Identified" positive icon={DollarSign} />
    </div>

    {/* AI Weekly Summary */}
    <ReportCard title="AI Weekly Executive Summary" subtitle="Auto-generated business intelligence" badge="AI Generated">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {Object.entries(aiWeeklySummary).map(([key, val]) => (
          <div key={key} className="p-3 rounded-lg bg-muted/50 border">
            <div className="text-[10px] text-muted-foreground mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</div>
            <div className="text-sm font-semibold">{val}</div>
          </div>
        ))}
      </div>
    </ReportCard>

    {/* Churn Prediction */}
    <ReportCard title="AI Churn Prediction List" subtitle="Accounts at risk of churning" badge="Real-time">
      <div className="space-y-3">
        {churnRisk.map(c => (
          <div key={c.client} className="flex items-center gap-3 p-3 rounded-lg border bg-destructive/5">
            <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{c.client}</span>
                <span className="text-xs text-primary font-semibold">{fmt(c.value)}</span>
              </div>
              <div className="text-xs text-muted-foreground mb-1">{c.reason}</div>
              <Progress value={c.risk} className="h-1.5" />
            </div>
            <Badge variant="destructive" className="text-[10px] flex-shrink-0">{c.risk}% Risk</Badge>
          </div>
        ))}
      </div>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Deal Risk Scores */}
      <ReportCard title="AI Deal Risk Score" subtitle="Deals at risk by AI analysis">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Deal</TableHead>
                <TableHead className="text-xs">Stage</TableHead>
                <TableHead className="text-xs">Stuck</TableHead>
                <TableHead className="text-xs text-right">Risk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dealRiskData.map(d => (
                <TableRow key={d.deal}>
                  <TableCell className="text-xs font-medium">{d.deal}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{d.stage}</TableCell>
                  <TableCell className="text-xs text-amber-600">{d.stuck}</TableCell>
                  <TableCell className="text-xs text-right">
                    <Badge variant={d.score >= 70 ? 'destructive' : d.score >= 50 ? 'secondary' : 'outline'} className="text-[10px]">
                      {d.score}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ReportCard>

      {/* Upsell Opportunities */}
      <ReportCard title="AI Upsell Opportunities" subtitle="Best next offer recommendations">
        <div className="space-y-2.5">
          {upsellOpps.map(u => (
            <div key={u.client} className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
              <div>
                <div className="text-xs font-medium">{u.client}</div>
                <div className="text-[10px] text-muted-foreground">{u.service}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-primary">{fmt(u.value)}</div>
                <div className="text-[10px] text-emerald-600">{u.confidence}% conf.</div>
              </div>
            </div>
          ))}
        </div>
      </ReportCard>
    </div>

    {/* Revenue Guardian */}
    <ReportCard title="AI Revenue Guardian Alerts" subtitle="Proactive revenue protection signals" badge="Live Monitor">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icon: '🔴', title: 'Stalled Deals', desc: '3 deals stuck >12 days in Negotiation', action: 'Re-engage now' },
          { icon: '🟡', title: 'SLA Risk', desc: '2 projects approaching deadline without milestone sign-off', action: 'Escalate' },
          { icon: '🟢', title: 'Close Opportunity', desc: '4 HOT leads with high intent — optimal closing window open', action: 'Schedule call' },
        ].map(a => (
          <div key={a.title} className="p-3 rounded-lg border bg-muted/30">
            <div className="text-lg mb-1">{a.icon}</div>
            <div className="text-xs font-semibold mb-1">{a.title}</div>
            <div className="text-[10px] text-muted-foreground mb-2">{a.desc}</div>
            <div className="text-[10px] text-primary font-medium cursor-pointer hover:underline">{a.action} →</div>
          </div>
        ))}
      </div>
    </ReportCard>
  </div>
);

export default AIReports;
