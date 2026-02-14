import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Sparkles, AlertTriangle, Phone, Clock, Target,
  TrendingUp, RefreshCw, Flame, Mail, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

interface FocusItem {
  id: string;
  type: 'overdue_task' | 'hot_lead' | 'sla_risk' | 'stalled_deal' | 'follow_up';
  title: string;
  reason: string;
  suggestedAction: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  link?: string;
}

const typeConfig: Record<FocusItem['type'], { icon: React.ElementType; color: string; bgColor: string }> = {
  overdue_task: { icon: Clock, color: 'text-destructive', bgColor: 'bg-destructive/10' },
  hot_lead: { icon: Flame, color: 'text-warning', bgColor: 'bg-warning/10' },
  sla_risk: { icon: AlertTriangle, color: 'text-destructive', bgColor: 'bg-destructive/10' },
  stalled_deal: { icon: TrendingUp, color: 'text-warning', bgColor: 'bg-warning/10' },
  follow_up: { icon: Mail, color: 'text-primary', bgColor: 'bg-primary/10' },
};

const severityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export const FocusTodayWidget: React.FC = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<FocusItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const fetchFocusItems = async () => {
    if (!user?.id) return;
    setLoading(true);

    try {
      const focusItems: FocusItem[] = [];
      const today = new Date().toISOString().split('T')[0];

      // 1. Overdue tasks (owner_id)
      const { data: overdueTasks } = await supabase
        .from('tasks')
        .select('id, title, due_date, priority, status')
        .eq('owner_id', user.id)
        .in('status', ['open', 'in_progress'])
        .lt('due_date', today)
        .is('deleted_at', null)
        .limit(5);

      overdueTasks?.forEach(t => {
        focusItems.push({
          id: `task-${t.id}`,
          type: 'overdue_task',
          title: t.title || 'Untitled Task',
          reason: `Due date passed (${t.due_date ? new Date(t.due_date).toLocaleDateString() : 'unknown'})`,
          suggestedAction: 'Complete or reschedule this task',
          severity: t.priority === 'high' || t.priority === 'urgent' ? 'critical' : 'high',
          link: `/tasks/${t.id}`,
        });
      });

      // 2. Leads with next_followup_date overdue (sales roles)
      if (['sales_executive', 'branch_manager', 'admin', 'founder'].includes(role || '')) {
        const { data: overdueLeads } = await supabase
          .from('leads')
          .select('id, business_name, contact_person, lead_score, next_followup_date')
          .eq('sales_executive_id', user.id)
          .eq('is_archived', false)
          .is('deleted_at', null)
          .lt('next_followup_date', today)
          .limit(5);

        overdueLeads?.forEach(l => {
          const daysSince = l.next_followup_date
            ? Math.floor((Date.now() - new Date(l.next_followup_date).getTime()) / 86400000)
            : 0;
          focusItems.push({
            id: `lead-${l.id}`,
            type: 'hot_lead',
            title: `${l.business_name} – ${l.contact_person}`,
            reason: `Follow-up overdue by ${daysSince} day${daysSince !== 1 ? 's' : ''}`,
            suggestedAction: 'Call or send follow-up immediately',
            severity: daysSince > 5 ? 'critical' : 'high',
            link: '/leads',
          });
        });
      }

      // 3. SLA risks (delivery / admin)
      if (['delivery', 'admin', 'founder'].includes(role || '')) {
        const { data: slaRisks } = await supabase
          .from('sla_alerts')
          .select('id, message, severity, delivery_sla_id')
          .eq('is_acknowledged', false)
          .limit(5);

        slaRisks?.forEach(a => {
          focusItems.push({
            id: `sla-${a.id}`,
            type: 'sla_risk',
            title: a.message || 'SLA Alert',
            reason: `Unacknowledged ${a.severity} SLA alert`,
            suggestedAction: 'Review and acknowledge alert',
            severity: a.severity === 'critical' ? 'critical' : 'high',
            link: '/delivery',
          });
        });
      }

      // 4. Stalled closures (no update in 7+ days with pending payment)
      if (['sales_executive', 'branch_manager', 'admin', 'founder'].includes(role || '')) {
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
        const { data: stalledDeals } = await supabase
          .from('closures')
          .select('id, amount, payment_status, updated_at, business_name')
          .eq('sales_executive_id', user.id)
          .eq('is_archived', false)
          .is('deleted_at', null)
          .eq('payment_status', 'pending')
          .lt('updated_at', sevenDaysAgo)
          .limit(3);

        stalledDeals?.forEach(d => {
          focusItems.push({
            id: `deal-${d.id}`,
            type: 'stalled_deal',
            title: `${d.business_name} – ₹${(d.amount || 0).toLocaleString()}`,
            reason: 'No update in 7+ days, payment pending',
            suggestedAction: 'Follow up on payment or delivery',
            severity: 'medium',
            link: '/closures',
          });
        });
      }

      // 5. Tasks due today
      const { data: dueTodayTasks } = await supabase
        .from('tasks')
        .select('id, title, priority')
        .eq('owner_id', user.id)
        .in('status', ['open', 'in_progress'])
        .eq('due_date', today)
        .is('deleted_at', null)
        .limit(3);

      dueTodayTasks?.forEach(t => {
        focusItems.push({
          id: `due-${t.id}`,
          type: 'follow_up',
          title: t.title || 'Untitled Task',
          reason: 'Due today – complete before EOD',
          suggestedAction: 'Prioritize and complete this task',
          severity: t.priority === 'high' || t.priority === 'urgent' ? 'high' : 'medium',
          link: `/tasks/${t.id}`,
        });
      });

      focusItems.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
      setItems(focusItems);
    } catch (err) {
      console.error('Focus items error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFocusItems();
  }, [user?.id, role]);

  const visibleItems = items.filter(i => !dismissed.has(i.id));
  const criticalCount = visibleItems.filter(i => i.severity === 'critical').length;

  if (loading) {
    return (
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            Focus Today
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex gap-3 items-start">
              <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (visibleItems.length === 0) {
    return (
      <Card className="border-success/30">
        <CardContent className="py-6 flex items-center gap-3 justify-center text-center">
          <CheckCircle2 className="h-5 w-5 text-success" />
          <div>
            <p className="font-medium text-sm">All caught up!</p>
            <p className="text-xs text-muted-foreground">No urgent items need your attention right now.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      'transition-all duration-200',
      criticalCount > 0 ? 'border-destructive/30' : 'border-primary/20'
    )}>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            Focus Today
            {criticalCount > 0 && (
              <Badge variant="destructive" className="text-xs">{criticalCount} critical</Badge>
            )}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">{visibleItems.length} items need attention</p>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchFocusItems}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {visibleItems.slice(0, 6).map(item => {
          const config = typeConfig[item.type];
          const Icon = config.icon;

          return (
            <div
              key={item.id}
              className={cn(
                'group flex items-start gap-3 p-3 rounded-lg border transition-all duration-150 cursor-pointer',
                'hover:shadow-sm hover:border-border',
                item.severity === 'critical'
                  ? 'border-destructive/20 bg-destructive/5'
                  : 'border-transparent bg-muted/40'
              )}
              onClick={() => item.link && navigate(item.link)}
            >
              <div className={cn('p-2 rounded-lg shrink-0', config.bgColor)}>
                <Icon className={cn('h-4 w-4', config.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.reason}</p>
                <p className="text-xs text-primary mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  → {item.suggestedAction}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  setDismissed(prev => new Set(prev).add(item.id));
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </div>
          );
        })}
        {visibleItems.length > 6 && (
          <p className="text-xs text-center text-muted-foreground pt-1">
            +{visibleItems.length - 6} more items
          </p>
        )}
      </CardContent>
    </Card>
  );
};
