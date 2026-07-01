import React from 'react';
import { Card } from '@/components/ui/card';
import {
  Target, Activity, FileText, DollarSign, Calendar, TrendingUp,
  MousePointerClick, Eye, Percent, Wallet, Users, CheckCircle2,
  UserPlus, Coins, BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface KpiTotals {
  totalCampaigns: number;
  activeCampaigns: number;
  draftCampaigns: number;
  totalSpend: number;
  todaySpend: number;
  monthlyBudget: number;
  clicks: number;
  impressions: number;
  ctr: number; // 0..1
  cpc: number;
  cpa: number;
  conversions: number;
  leads: number;
  revenue: number;
  roas: number;
}

const fmtNum = (n: number) => new Intl.NumberFormat().format(Math.round(n || 0));
const fmtMoney = (n: number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n || 0);
const fmtPct = (n: number) => `${((n || 0) * 100).toFixed(2)}%`;
const fmtRoas = (n: number) => `${(n || 0).toFixed(2)}x`;

interface KpiConfig {
  label: string;
  icon: React.ElementType;
  value: string;
  tone: string;
  hint?: string;
}

const AdsKpiCards: React.FC<{ totals: KpiTotals }> = ({ totals }) => {
  const kpis: KpiConfig[] = [
    { label: 'Total Campaigns', icon: FileText, value: fmtNum(totals.totalCampaigns), tone: 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300' },
    { label: 'Active', icon: Activity, value: fmtNum(totals.activeCampaigns), tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
    { label: 'Drafts', icon: FileText, value: fmtNum(totals.draftCampaigns), tone: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
    { label: 'Total Spend', icon: DollarSign, value: fmtMoney(totals.totalSpend), tone: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
    { label: 'Today Spend', icon: Calendar, value: fmtMoney(totals.todaySpend), tone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
    { label: 'Monthly Budget', icon: Wallet, value: fmtMoney(totals.monthlyBudget), tone: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
    { label: 'Clicks', icon: MousePointerClick, value: fmtNum(totals.clicks), tone: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300' },
    { label: 'Impressions', icon: Eye, value: fmtNum(totals.impressions), tone: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300' },
    { label: 'CTR', icon: Percent, value: fmtPct(totals.ctr), tone: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' },
    { label: 'CPC', icon: DollarSign, value: fmtMoney(totals.cpc), tone: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
    { label: 'CPA', icon: Target, value: fmtMoney(totals.cpa), tone: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
    { label: 'Conversions', icon: CheckCircle2, value: fmtNum(totals.conversions), tone: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
    { label: 'Leads', icon: UserPlus, value: fmtNum(totals.leads), tone: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/40 dark:text-fuchsia-300' },
    { label: 'Revenue', icon: Coins, value: fmtMoney(totals.revenue), tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
    { label: 'ROAS', icon: TrendingUp, value: fmtRoas(totals.roas), tone: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {kpis.map((k) => (
        <Card key={k.label} className="p-3 rounded-xl border border-border/60 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide truncate">{k.label}</p>
              <p className="text-[22px] font-semibold mt-0.5 text-foreground leading-tight">{k.value}</p>
            </div>
            <div className={cn('shrink-0 rounded-lg p-2', k.tone)}>
              <k.icon className="w-4 h-4" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default AdsKpiCards;
