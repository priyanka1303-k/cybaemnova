import React, { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { isFinanceRole } from '@/types/crm';
import {
  Sparkles, AlertTriangle, Clock, Target,
  TrendingUp, RefreshCw, Flame, Mail, CheckCircle2,
  ChevronRight, ExternalLink, BellOff, IndianRupee, Shield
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
  group: 'sales' | 'delivery' | 'finance';
}

const typeConfig: Record<FocusItem['type'], { icon: React.ElementType; color: string; bgColor: string }> = {
  overdue_task: { icon: Clock, color: 'text-destructive', bgColor: 'bg-destructive/10' },
  hot_lead: { icon: Flame, color: 'text-warning', bgColor: 'bg-warning/10' },
  sla_risk: { icon: AlertTriangle, color: 'text-destructive', bgColor: 'bg-destructive/10' },
  stalled_deal: { icon: TrendingUp, color: 'text-warning', bgColor: 'bg-warning/10' },
  follow_up: { icon: Mail, color: 'text-primary', bgColor: 'bg-primary/10' },
};

const groupConfig: Record<string, { label: string; icon: React.ElementType }> = {
  sales: { label: 'Sales', icon: Target },
  delivery: { label: 'Delivery', icon: Shield },
  finance: { label: 'Finance', icon: IndianRupee },
};

const severityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

function getGroup(type: FocusItem['type']): FocusItem['group'] {
  if (type === 'hot_lead' || type === 'stalled_deal') return 'sales';
  if (type === 'overdue_task' || type === 'sla_risk' || type === 'follow_up') return 'delivery';
  return 'finance';
}

export const FocusTodayWidget: React.FC = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<FocusItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = useCallback((group: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      next.has(group) ? next.delete(group) : next.add(group);
      return next;
    });
  }, []);

  const fetchFocusItems = async () => {
    if (!user?.id) return;
    setLoading(true);

    try {
      const focusItems: FocusItem[] = [];
      const today = new Date().toISOString().split('T')[0];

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
          id: `task-${t.id}`, type: 'overdue_task',
          title: t.title || 'Untitled Task',
          reason: `Due ${t.due_date ? new Date(t.due_date).toLocaleDateString() : '?'}`,
          suggestedAction: 'Complete or reschedule',
          severity: t.priority === 'high' || t.priority === 'urgent' ? 'critical' : 'high',
          link: `/tasks/${t.id}`, group: getGroup('overdue_task'),
        });
      });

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
            ? Math.floor((Date.now() - new Date(l.next_followup_date).getTime()) / 86400000) : 0;
          focusItems.push({
            id: `lead-${l.id}`, type: 'hot_lead',
            title: `${l.business_name}`,
            reason: `${daysSince}d overdue`,
            suggestedAction: 'Follow up now',
            severity: daysSince > 5 ? 'critical' : 'high',
            link: '/leads', group: getGroup('hot_lead'),
          });
        });
      }

      if (['delivery', 'admin', 'founder'].includes(role || '')) {
        const { data: slaRisks } = await supabase
          .from('sla_alerts')
          .select('id, message, severity, delivery_sla_id')
          .eq('is_acknowledged', false)
          .limit(5);

        slaRisks?.forEach(a => {
          focusItems.push({
            id: `sla-${a.id}`, type: 'sla_risk',
            title: a.message || 'SLA Alert',
            reason: `${a.severity} SLA`,
            suggestedAction: 'Acknowledge alert',
            severity: a.severity === 'critical' ? 'critical' : 'high',
            link: '/delivery', group: getGroup('sla_risk'),
          });
        });
      }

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
            id: `deal-${d.id}`, type: 'stalled_deal',
            title: `${d.business_name}`,
            reason: isFinanceRole(role) ? `₹${(d.amount || 0).toLocaleString()} pending` : 'Payment pending',
            suggestedAction: 'Follow up on payment',
            severity: 'medium',
            link: '/closures', group: getGroup('stalled_deal'),
          });
        });
      }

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
          id: `due-${t.id}`, type: 'follow_up',
          title: t.title || 'Untitled Task',
          reason: 'Due today',
          suggestedAction: 'Complete before EOD',
          severity: t.priority === 'high' || t.priority === 'urgent' ? 'high' : 'medium',
          link: `/tasks/${t.id}`, group: getGroup('follow_up'),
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

  useEffect(() => { fetchFocusItems(); }, [user?.id, role]);

  const visibleItems = items.filter(i => !dismissed.has(i.id));
  const criticalCount = visibleItems.filter(i => i.severity === 'critical').length;

  // Group items
  const grouped = visibleItems.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {} as Record<string, FocusItem[]>);

  if (loading) {
    return (
      <Card className="border-border/50">
        <CardHeader className="py-2.5 px-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" /> Focus Today
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3">
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-12 rounded-lg" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (visibleItems.length === 0) {
    return (
      <Card className="border-success/20">
        <CardContent className="py-4 flex items-center gap-2 justify-center">
          <CheckCircle2 className="h-4 w-4 text-success" />
          <p className="text-sm font-medium">All caught up! No items need attention.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50">
      <CardHeader className="py-2.5 px-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-semibold">Focus Today</CardTitle>
          <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
            {visibleItems.length}
          </Badge>
          {criticalCount > 0 && (
            <Badge variant="destructive" className="text-[10px] h-5 px-1.5">
              {criticalCount} critical
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={fetchFocusItems}>
          <RefreshCw className="h-3 w-3" />
        </Button>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-1.5">
        {Object.entries(grouped).map(([group, groupItems]) => {
          const config = groupConfig[group];
          const GroupIcon = config?.icon || Target;
          const isExpanded = expandedGroups.has(group);

          return (
            <Collapsible key={group} open={isExpanded} onOpenChange={() => toggleGroup(group)}>
              <CollapsibleTrigger className="flex items-center gap-1.5 w-full py-1 px-1 rounded hover:bg-muted/50 transition-colors text-left">
                <ChevronRight className={cn('h-3 w-3 text-muted-foreground transition-transform', isExpanded && 'rotate-90')} />
                <GroupIcon className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{config?.label || group}</span>
                <Badge variant="outline" className="text-[10px] h-4 px-1 ml-auto">{groupItems.length}</Badge>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="grid grid-cols-2 gap-1.5 mt-1">
                  {groupItems.map(item => {
                    const tc = typeConfig[item.type];
                    const Icon = tc.icon;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'group flex items-center gap-2 px-2 py-1.5 rounded-md border transition-all cursor-pointer',
                          item.severity === 'critical'
                            ? 'border-destructive/20 bg-destructive/5'
                            : 'border-transparent bg-muted/30 hover:bg-muted/50'
                        )}
                        onClick={() => item.link && navigate(item.link)}
                      >
                        <div className={cn('p-1 rounded shrink-0', tc.bgColor)}>
                          <Icon className={cn('h-3 w-3', tc.color)} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate leading-tight">{item.title}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{item.reason}</p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost" size="icon" className="h-5 w-5"
                            onClick={(e) => { e.stopPropagation(); setDismissed(prev => new Set(prev).add(item.id)); }}
                            title="Dismiss"
                          >
                            <BellOff className="h-2.5 w-2.5 text-muted-foreground" />
                          </Button>
                          <Button
                            variant="ghost" size="icon" className="h-5 w-5"
                            onClick={(e) => { e.stopPropagation(); item.link && navigate(item.link); }}
                            title="View"
                          >
                            <ExternalLink className="h-2.5 w-2.5 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
};
