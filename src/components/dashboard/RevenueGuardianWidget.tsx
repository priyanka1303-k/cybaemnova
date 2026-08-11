import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { ShieldAlert, TrendingDown, Clock, AlertTriangle, IndianRupee, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface RevenueAlert {
  id: string;
  type: 'stalled_deals' | 'unbilled_time' | 'discount_leakage' | 'sla_penalty' | 'overdue_payments';
  title: string;
  description: string;
  amount_at_risk: number;
  count: number;
  severity: 'warning' | 'critical';
  action_path: string;
}

export const RevenueGuardianWidget: React.FC = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['revenue-guardian', user?.id],
    queryFn: async (): Promise<RevenueAlert[]> => {
      if (!user) return [];
      const result: RevenueAlert[] = [];

      // 1. Stalled deals (no update > 14 days)
      const fourteenDaysAgo = new Date(Date.now() - 14 * 86400000).toISOString();
      const { data: stalledDeals, count: stalledCount } = await supabase
        .from('closures')
        .select('id, amount', { count: 'exact' })
        .eq('is_archived', false)
        .eq('payment_status', 'pending')
        .lt('updated_at', fourteenDaysAgo)
        .limit(100);

      if (stalledCount && stalledCount > 0) {
        const totalRisk = (stalledDeals || []).reduce((s, d) => s + (d.amount || 0), 0);
        result.push({
          id: 'stalled',
          type: 'stalled_deals',
          title: `${stalledCount} deals stalled > 14 days`,
          description: 'These deals have had no activity for over two weeks',
          amount_at_risk: totalRisk,
          count: stalledCount,
          severity: stalledCount > 5 ? 'critical' : 'warning',
          action_path: '/closures',
        });
      }

      // 2. Overdue payments
      const { data: overduePayments, count: overdueCount } = await supabase
        .from('closures')
        .select('id, amount', { count: 'exact' })
        .eq('is_archived', false)
        .eq('payment_status', 'pending')
        .limit(100);

      if (overdueCount && overdueCount > 0) {
        const totalOverdue = (overduePayments || []).reduce((s, d) => s + (d.amount || 0), 0);
        result.push({
          id: 'overdue',
          type: 'overdue_payments',
          title: `${overdueCount} pending payments`,
          description: 'Revenue not yet collected from closed deals',
          amount_at_risk: totalOverdue,
          count: overdueCount,
          severity: totalOverdue > 500000 ? 'critical' : 'warning',
          action_path: '/closures',
        });
      }

      // 3. SLA penalties
      const { count: slaBreaches } = await supabase
        .from('delivery_sla')
        .select('id', { count: 'exact', head: false })
        .eq('sla_status', 'delayed');

      if (slaBreaches && slaBreaches > 0) {
        result.push({
          id: 'sla',
          type: 'sla_penalty',
          title: `${slaBreaches} SLA breaches`,
          description: 'Delayed deliveries risking client satisfaction',
          amount_at_risk: 0,
          count: slaBreaches,
          severity: slaBreaches > 3 ? 'critical' : 'warning',
          action_path: '/delivery',
        });
      }

      return result;
    },
    enabled: !!user && (role === 'admin' || role === 'super_admin' || role === 'founder'),
    staleTime: 5 * 60 * 1000,
  });

  if (role !== 'admin' && role !== 'super_admin' && role !== 'founder') return null;
  if (!alerts.length && !isLoading) return null;

  const totalRisk = alerts.reduce((s, a) => s + a.amount_at_risk, 0);
  const criticalCount = alerts.filter(a => a.severity === 'critical').length;

  return (
    <Card className={criticalCount > 0 ? 'border-destructive/40' : 'border-warning/40'}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <ShieldAlert className={`h-4 w-4 ${criticalCount > 0 ? 'text-destructive' : 'text-warning'}`} />
            Revenue Guardian
          </CardTitle>
          {totalRisk > 0 && (
            <Badge variant={criticalCount > 0 ? 'destructive' : 'outline'} className="text-xs">
              {formatCurrency(totalRisk)} at risk
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <div className="text-xs text-muted-foreground text-center py-2">Scanning revenue health...</div>
        ) : (
          alerts.map(alert => (
            <div
              key={alert.id}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => navigate(alert.action_path)}
            >
              {alert.severity === 'critical' ? (
                <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
              ) : (
                <Clock className="h-4 w-4 text-warning shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{alert.title}</p>
                <p className="text-[10px] text-muted-foreground">{alert.description}</p>
              </div>
              {alert.amount_at_risk > 0 && (
                <div className="flex items-center gap-1 text-xs font-medium text-destructive shrink-0">
                  <IndianRupee className="h-3 w-3" />
                  {Number(alert.amount_at_risk).toLocaleString('en-IN')}
                </div>
              )}
              <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};
