import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isFinanceRole } from '@/types/crm';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Bell, TrendingDown, Truck, IndianRupee, AlertTriangle, X, Clock, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

interface AIAlert {
  id: string;
  category: 'sales' | 'delivery' | 'finance' | 'risk';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  created_at: string;
  action_label?: string;
  action_path?: string;
}

const categoryIcons = {
  sales: TrendingDown,
  delivery: Truck,
  finance: IndianRupee,
  risk: AlertTriangle,
};

const severityStyles = {
  info: 'bg-accent/50 border-accent',
  warning: 'bg-warning/10 border-warning/30',
  critical: 'bg-destructive/10 border-destructive/30',
};

export const AIAlertCenter: React.FC = () => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const { data: alerts = [], isLoading } = useQuery<AIAlert[]>({
    queryKey: ['ai-alerts', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const result: AIAlert[] = [];

      // Sales alerts
      const stalledRes: any = await (supabase as any)
        .from('leads')
        .select('id', { count: 'exact', head: false })
        .neq('call_status', 'won')
        .lt('updated_at', new Date(Date.now() - 7 * 86400000).toISOString());
      const stalledLeads = stalledRes.count as number | null;

      if (stalledLeads && stalledLeads > 0) {
        result.push({
          id: 'stalled-leads',
          category: 'sales',
          title: `${stalledLeads} leads inactive > 7 days`,
          description: 'New leads with no follow-up activity',
          severity: stalledLeads > 10 ? 'critical' : 'warning',
          created_at: new Date().toISOString(),
          action_label: 'View Leads',
          action_path: '/leads',
        });
      }

      // Delivery alerts
      const { count: delayedSla } = await supabase
        .from('delivery_sla')
        .select('id', { count: 'exact', head: false })
        .eq('sla_status', 'delayed');

      if (delayedSla && delayedSla > 0) {
        result.push({
          id: 'delayed-sla',
          category: 'delivery',
          title: `${delayedSla} SLA breaches`,
          description: 'Deliveries exceeding promised timelines',
          severity: 'critical',
          created_at: new Date().toISOString(),
          action_label: 'View Delivery',
          action_path: '/delivery',
        });
      }

      // Finance alerts — only for non-delivery roles
      if (isFinanceRole(role)) {
        const { data: pendingPayments, count: pendingCount } = await supabase
          .from('closures')
          .select('amount', { count: 'exact' })
          .eq('payment_status', 'pending')
          .limit(100);

        if (pendingCount && pendingCount > 0) {
          const totalPending = (pendingPayments || []).reduce((s, p) => s + (p.amount || 0), 0);
          result.push({
            id: 'pending-payments',
            category: 'finance',
            title: `₹${Number(totalPending).toLocaleString('en-IN')} pending collection`,
            description: `${pendingCount} deals awaiting payment`,
            severity: totalPending > 500000 ? 'critical' : 'warning',
            created_at: new Date().toISOString(),
            action_label: 'View Closures',
            action_path: '/closures',
          });
        }
      }

      // Task overdue alerts
      const overdueRes = await supabase
        .from('tasks')
        .select('id', { count: 'exact', head: false })
        .lt('due_date', new Date().toISOString())
        .neq('status', 'done');
      const overdueTasks = overdueRes.count;

      if (overdueTasks && overdueTasks > 0) {
        result.push({
          id: 'overdue-tasks',
          category: 'risk',
          title: `${overdueTasks} overdue tasks`,
          description: 'Tasks past their due date',
          severity: overdueTasks > 5 ? 'critical' : 'warning',
          created_at: new Date().toISOString(),
          action_label: 'View Tasks',
          action_path: '/tasks',
        });
      }

      return result;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const activeAlerts = alerts.filter(a => !dismissed.has(a.id));
  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length;

  const alertsByCategory = (cat: string) => activeAlerts.filter(a => a.category === cat);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          {activeAlerts.length > 0 && (
            <span className={`absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full text-[10px] font-bold flex items-center justify-center text-white ${criticalCount > 0 ? 'bg-destructive' : 'bg-warning'}`}>
              {activeAlerts.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[450px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            AI Alert Center
            {activeAlerts.length > 0 && (
              <Badge variant="outline" className="text-xs">{activeAlerts.length} active</Badge>
            )}
          </SheetTitle>
        </SheetHeader>

        <Tabs defaultValue="all" className="mt-4">
          <TabsList className={`grid h-8 ${isFinanceRole(role) ? 'grid-cols-5' : 'grid-cols-4'}`}>
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="sales" className="text-xs">Sales</TabsTrigger>
            <TabsTrigger value="delivery" className="text-xs">Delivery</TabsTrigger>
            {isFinanceRole(role) && <TabsTrigger value="finance" className="text-xs">Finance</TabsTrigger>}
            <TabsTrigger value="risk" className="text-xs">Risk</TabsTrigger>
          </TabsList>

          {(isFinanceRole(role) ? ['all', 'sales', 'delivery', 'finance', 'risk'] : ['all', 'sales', 'delivery', 'risk']).map(tab => (
            <TabsContent key={tab} value={tab} className="space-y-2 mt-3">
              {(tab === 'all' ? activeAlerts : alertsByCategory(tab)).length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="h-8 w-8 text-success mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No active alerts</p>
                </div>
              ) : (
                (tab === 'all' ? activeAlerts : alertsByCategory(tab)).map(alert => {
                  const Icon = categoryIcons[alert.category];
                  return (
                    <div
                      key={alert.id}
                      className={`rounded-lg border p-3 ${severityStyles[alert.severity]} transition-all`}
                    >
                      <div className="flex items-start gap-2">
                        <Icon className="h-4 w-4 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{alert.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{alert.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            {alert.action_path && (
                              <Button
                                size="xs"
                                variant="outline"
                                className="text-[10px] h-6"
                                onClick={() => window.location.href = alert.action_path!}
                              >
                                {alert.action_label || 'View'}
                              </Button>
                            )}
                            <Button
                              size="xs"
                              variant="ghost"
                              className="text-[10px] h-6"
                              onClick={() => setDismissed(prev => new Set([...prev, alert.id]))}
                            >
                              Dismiss
                            </Button>
                          </div>
                        </div>
                        <Badge
                          variant={alert.severity === 'critical' ? 'destructive' : 'outline'}
                          className="text-[10px] shrink-0"
                        >
                          {alert.severity}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </TabsContent>
          ))}
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};
