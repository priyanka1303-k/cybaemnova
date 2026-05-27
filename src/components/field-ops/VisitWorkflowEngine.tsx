import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Zap, GitBranch, ArrowRight, Workflow, Sparkles, Brain, TrendingUp,
  AlertTriangle, CheckCircle2, Clock, Users, Bell, FileText, Repeat,
  Target, Plus, Play, Pause, Activity, Lightbulb,
} from 'lucide-react';
import { useFieldService } from '@/hooks/useFieldService';
import { cn } from '@/lib/utils';
import { differenceInDays, parseISO, isAfter, subDays } from 'date-fns';

type Trigger =
  | 'visit_completed'
  | 'visit_cancelled'
  | 'visit_overdue'
  | 'mom_missing'
  | 'no_followup'
  | 'on_site_checkin';

type ActionType =
  | 'create_followup'
  | 'notify_manager'
  | 'escalate'
  | 'auto_email_mom'
  | 'create_task'
  | 'flag_review';

interface WorkflowRule {
  id: string;
  name: string;
  description: string;
  trigger: Trigger;
  conditions: string[];
  actions: ActionType[];
  enabled: boolean;
  runs7d: number;
  module: 'sales' | 'service' | 'hr' | 'vendor' | 'audit' | 'all';
}

const TRIGGER_META: Record<Trigger, { label: string; icon: React.ElementType; tint: string }> = {
  visit_completed: { label: 'Visit Completed', icon: CheckCircle2, tint: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  visit_cancelled: { label: 'Visit Cancelled', icon: AlertTriangle, tint: 'text-rose-600 bg-rose-50 border-rose-200' },
  visit_overdue: { label: 'Visit Overdue', icon: Clock, tint: 'text-amber-600 bg-amber-50 border-amber-200' },
  mom_missing: { label: 'MOM Missing 24h', icon: FileText, tint: 'text-orange-600 bg-orange-50 border-orange-200' },
  no_followup: { label: 'No Follow-up 48h', icon: Bell, tint: 'text-violet-600 bg-violet-50 border-violet-200' },
  on_site_checkin: { label: 'GPS Check-in', icon: Activity, tint: 'text-blue-600 bg-blue-50 border-blue-200' },
};

const ACTION_META: Record<ActionType, { label: string; icon: React.ElementType }> = {
  create_followup: { label: 'Create follow-up', icon: Repeat },
  notify_manager: { label: 'Notify manager', icon: Bell },
  escalate: { label: 'Escalate to L2', icon: TrendingUp },
  auto_email_mom: { label: 'Email MOM to client', icon: FileText },
  create_task: { label: 'Create linked task', icon: CheckCircle2 },
  flag_review: { label: 'Flag for review', icon: AlertTriangle },
};

const SEED_RULES: WorkflowRule[] = [
  {
    id: 'r1',
    name: 'Sales Visit → Auto Follow-up',
    description: 'On completed sales/demo visits, spawn a 3-day follow-up task assigned to the visit owner.',
    trigger: 'visit_completed',
    conditions: ['module = sales', 'sentiment ∈ {positive, neutral}'],
    actions: ['create_followup', 'notify_manager'],
    enabled: true,
    runs7d: 14,
    module: 'sales',
  },
  {
    id: 'r2',
    name: 'Service MOM Auto-dispatch',
    description: 'Email signed MOM PDF to client contact within 30 minutes of check-out.',
    trigger: 'visit_completed',
    conditions: ['module = service', 'customer_signature = true'],
    actions: ['auto_email_mom'],
    enabled: true,
    runs7d: 22,
    module: 'service',
  },
  {
    id: 'r3',
    name: 'Overdue Visit Escalation',
    description: 'If a critical visit slips by >1 day without check-in, escalate to department head.',
    trigger: 'visit_overdue',
    conditions: ['priority = critical', 'slip > 1 day'],
    actions: ['escalate', 'notify_manager'],
    enabled: true,
    runs7d: 3,
    module: 'all',
  },
  {
    id: 'r4',
    name: 'Missing MOM Reminder',
    description: 'Ping engineer when no MOM has been logged 24h after a completed visit.',
    trigger: 'mom_missing',
    conditions: ['status = completed', 'mom IS NULL'],
    actions: ['notify_manager', 'flag_review'],
    enabled: true,
    runs7d: 7,
    module: 'all',
  },
  {
    id: 'r5',
    name: 'Cancelled Visit RCA',
    description: 'On cancellation, require reason capture and route to ops review board.',
    trigger: 'visit_cancelled',
    conditions: ['reason IS NULL'],
    actions: ['flag_review', 'create_task'],
    enabled: false,
    runs7d: 0,
    module: 'all',
  },
  {
    id: 'r6',
    name: 'Vendor Visit Compliance Check',
    description: 'GPS check-in outside geo-fence triggers compliance review.',
    trigger: 'on_site_checkin',
    conditions: ['module = vendor', 'distance_km > 5'],
    actions: ['flag_review', 'notify_manager'],
    enabled: true,
    runs7d: 2,
    module: 'vendor',
  },
];

const VisitWorkflowEngine: React.FC = () => {
  const { visits } = useFieldService();
  const [rules, setRules] = useState<WorkflowRule[]>(SEED_RULES);

  const toggle = (id: string) =>
    setRules((rs) => rs.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));

  const stats = useMemo(() => {
    const active = rules.filter((r) => r.enabled).length;
    const runs = rules.reduce((s, r) => s + r.runs7d, 0);
    return { active, total: rules.length, runs };
  }, [rules]);

  // AI insights derived from visit data
  const aiInsights = useMemo(() => {
    const now = new Date();
    const last30 = visits.filter((v) => isAfter(parseISO(v.visit_date), subDays(now, 30)));
    const completed = last30.filter((v) => v.status === 'completed');
    const cancelled = last30.filter((v) => v.status === 'cancelled');
    const noMom = completed.filter((v) => !v.work_done_summary && !v.report_notes).length;
    const noSig = completed.filter((v) => !v.customer_signature).length;
    const avgDuration =
      completed.filter((v) => v.check_in_time && v.check_out_time).reduce((s, v) => {
        const d =
          (parseISO(v.check_out_time!).getTime() - parseISO(v.check_in_time!).getTime()) /
          (1000 * 60);
        return s + d;
      }, 0) / Math.max(1, completed.filter((v) => v.check_in_time && v.check_out_time).length);

    const cancelRate = last30.length ? (cancelled.length / last30.length) * 100 : 0;
    const completionRate = last30.length ? (completed.length / last30.length) * 100 : 0;

    return [
      {
        id: 'i1',
        severity: cancelRate > 15 ? 'high' : 'low',
        icon: AlertTriangle,
        title: `Cancellation rate ${cancelRate.toFixed(1)}% (30d)`,
        body:
          cancelRate > 15
            ? `Above healthy threshold (15%). Consider enabling RCA workflow for cancellations.`
            : 'Within healthy range. Continue monitoring weekly trend.',
      },
      {
        id: 'i2',
        severity: noMom > 5 ? 'high' : 'medium',
        icon: FileText,
        title: `${noMom} completed visits missing MOM`,
        body:
          noMom > 0
            ? 'Recommend enabling the "MOM Missing 24h Reminder" rule and AI-summary on check-out.'
            : 'All recent completed visits have meeting notes captured.',
      },
      {
        id: 'i3',
        severity: 'medium',
        icon: Clock,
        title: `Avg on-site duration: ${Math.round(avgDuration || 0)} min`,
        body:
          avgDuration > 120
            ? 'Above target. Suggest pre-visit prep checklist to reduce on-site time.'
            : 'Within target window. Engineer utilization looks healthy.',
      },
      {
        id: 'i4',
        severity: noSig > 0 ? 'medium' : 'low',
        icon: CheckCircle2,
        title: `${noSig} completed visits without signature`,
        body:
          noSig > 0
            ? 'Customer signature missing — enforce in mobile flow before check-out.'
            : 'Signature capture rate at 100% for recent visits.',
      },
      {
        id: 'i5',
        severity: 'low',
        icon: TrendingUp,
        title: `Completion rate ${completionRate.toFixed(1)}% (30d)`,
        body:
          completionRate < 70
            ? 'Below target. Review scheduling load and engineer assignment patterns.'
            : 'Strong execution. Consider expanding capacity to win more visits.',
      },
    ] as const;
  }, [visits]);

  return (
    <div className="space-y-4">
      {/* Header KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Active Rules', value: stats.active, total: stats.total, icon: Zap, tint: 'from-primary/15 to-primary/5 text-primary' },
          { label: 'Runs (7d)', value: stats.runs, icon: Activity, tint: 'from-emerald-500/15 to-emerald-500/5 text-emerald-700' },
          { label: 'Avg latency', value: '1.2s', icon: Clock, tint: 'from-blue-500/15 to-blue-500/5 text-blue-700' },
          { label: 'AI insights', value: aiInsights.length, icon: Brain, tint: 'from-violet-500/15 to-violet-500/5 text-violet-700' },
        ].map((s) => (
          <Card key={s.label} className={cn('border-border/60 bg-gradient-to-br', s.tint)}>
            <CardContent className="p-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-background/60 flex items-center justify-center">
                <s.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide opacity-80">{s.label}</p>
                <p className="text-lg font-bold tabular-nums leading-tight">
                  {s.value}
                  {('total' in s && s.total) ? <span className="text-xs opacity-60"> / {s.total}</span> : null}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4">
        {/* Workflow Rules */}
        <div className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <Workflow className="h-4 w-4" /> Visit Workflow Rules
              </h3>
              <p className="text-xs text-muted-foreground">
                Trigger → Conditions → Actions framework powering visit automations
              </p>
            </div>
            <Button size="sm" variant="outline" className="h-7 text-xs">
              <Plus className="h-3 w-3 mr-1" /> New rule
            </Button>
          </div>

          <div className="space-y-2">
            {rules.map((r) => {
              const T = TRIGGER_META[r.trigger];
              return (
                <Card
                  key={r.id}
                  className={cn(
                    'border-border/60 transition-all',
                    !r.enabled && 'opacity-60'
                  )}
                >
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border', T.tint)}>
                          <T.icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold">{r.name}</p>
                            <Badge variant="outline" className="text-[9px] capitalize">
                              {r.module}
                            </Badge>
                            {r.enabled ? (
                              <Badge className="text-[9px] gap-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                                <Play className="h-2 w-2" /> Live
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[9px] gap-1">
                                <Pause className="h-2 w-2" /> Paused
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{r.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {r.runs7d} runs/7d
                        </span>
                        <Switch checked={r.enabled} onCheckedChange={() => toggle(r.id)} />
                      </div>
                    </div>

                    <Separator />

                    {/* Trigger → Conditions → Actions */}
                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      <Badge variant="outline" className={cn('gap-1 font-medium', T.tint)}>
                        <Zap className="h-2.5 w-2.5" />
                        {T.label}
                      </Badge>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <div className="flex items-center gap-1 flex-wrap">
                        {r.conditions.map((c) => (
                          <span
                            key={c}
                            className="px-1.5 py-0.5 rounded bg-muted/60 border border-border/40 font-mono text-[10px]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <div className="flex items-center gap-1 flex-wrap">
                        {r.actions.map((a) => {
                          const A = ACTION_META[a];
                          return (
                            <Badge
                              key={a}
                              variant="secondary"
                              className="gap-1 text-[10px] bg-primary/10 text-primary hover:bg-primary/10"
                            >
                              <A.icon className="h-2.5 w-2.5" />
                              {A.label}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* AI Insights */}
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-violet-600" /> AI Visit Intelligence
            </h3>
            <p className="text-xs text-muted-foreground">
              Pattern detection across last 30 days of field activity
            </p>
          </div>

          <Card className="border-violet-200/60 bg-gradient-to-br from-violet-50/50 to-background">
            <CardContent className="p-3 space-y-2.5">
              {aiInsights.map((i) => (
                <div
                  key={i.id}
                  className="flex items-start gap-2 p-2 rounded-lg bg-background/60 border border-border/40"
                >
                  <div
                    className={cn(
                      'h-7 w-7 rounded-md flex items-center justify-center shrink-0',
                      i.severity === 'high' && 'bg-rose-100 text-rose-700',
                      i.severity === 'medium' && 'bg-amber-100 text-amber-700',
                      i.severity === 'low' && 'bg-emerald-100 text-emerald-700'
                    )}
                  >
                    <i.icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium leading-tight">{i.title}</p>
                    <p className="text-[10.5px] text-muted-foreground mt-0.5 leading-snug">
                      {i.body}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Suggested next rules
              </p>
              {[
                { icon: Target, label: 'Auto-assign next visit on deal stage change' },
                { icon: Users, label: 'Notify CSM when CSAT < 4 captured on visit' },
                { icon: GitBranch, label: 'Branch service vs sales follow-up cadence' },
              ].map((s) => (
                <button
                  key={s.label}
                  className="w-full flex items-center gap-2 p-1.5 rounded-md hover:bg-muted/50 text-left text-[11px]"
                >
                  <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="flex-1">{s.label}</span>
                  <Plus className="h-3 w-3 text-muted-foreground" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VisitWorkflowEngine;
