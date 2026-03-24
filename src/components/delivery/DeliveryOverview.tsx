import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useDeliveryDashboard } from '@/hooks/useDeliveryDashboard';
import { useWorkOrders } from '@/hooks/useWorkOrders';
import {
  Calendar, Activity, FolderOpen, ClipboardList, ListTodo, ArrowRight, AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { DeliveryFilters } from '@/hooks/useDeliveryFilters';

interface Props {
  filters: DeliveryFilters;
}

const statusColors: Record<string, string> = {
  draft: 'hsl(var(--muted-foreground))',
  active: 'hsl(var(--primary))',
  on_hold: 'hsl(45, 90%, 50%)',
  at_risk: 'hsl(var(--destructive))',
  delayed: 'hsl(0, 70%, 55%)',
  completed: 'hsl(142, 60%, 45%)',
  cancelled: 'hsl(var(--muted-foreground))',
};

const DeliveryOverview: React.FC<Props> = ({ filters }) => {
  const navigate = useNavigate();
  const { workOrders } = useWorkOrders();

  const { kpis, isLoading } = useDeliveryDashboard({
    managerId: filters.assigneeId || undefined,
    status: filters.status || undefined,
  });

  const chartData = kpis?.statusDistribution.map(d => ({
    name: d.status.replace('_', ' '),
    value: d.count,
    fill: statusColors[d.status] || statusColors.active,
  })) || [];

  // Pending work orders grouped summary
  const pendingWOs = workOrders.filter(w => w.status !== 'completed' && w.status !== 'cancelled');
  const slaBreachWOs = workOrders.filter(w => w.sla_deadline && new Date(w.sla_deadline) < new Date() && w.status !== 'completed');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold flex items-center gap-2"><Activity className="h-5 w-5 text-primary" />Delivery Overview</h2>
        <p className="text-xs text-muted-foreground">Project → Work Order → Task hierarchy and delivery KPIs</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-primary">{kpis?.activeProjects || 0}</div>
            <p className="text-[11px] text-muted-foreground">Active Projects</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-primary">{pendingWOs.length}</div>
            <p className="text-[11px] text-muted-foreground">Pending WOs</p>
          </CardContent>
        </Card>
        <Card className={kpis?.atRiskProjects ? 'border-destructive/50' : ''}>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-destructive">{kpis?.atRiskProjects || 0}</div>
            <p className="text-[11px] text-muted-foreground">At Risk</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-destructive">{slaBreachWOs.length}</div>
            <p className="text-[11px] text-muted-foreground">SLA Breaches</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className={`text-lg font-bold ${(kpis?.slaCompliancePercent ?? 100) < 80 ? 'text-destructive' : 'text-primary'}`}>
              {kpis?.slaCompliancePercent ?? 100}%
            </div>
            <p className="text-[11px] text-muted-foreground">SLA Compliance</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-destructive">{kpis?.overdueTasks || 0}</div>
            <p className="text-[11px] text-muted-foreground">Overdue Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-primary">{kpis?.teamUtilizationPercent || 0}%</div>
            <p className="text-[11px] text-muted-foreground">Utilization</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm">Project Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground text-sm py-8">No project data</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-1.5"><Calendar className="h-4 w-4" />Upcoming Deadlines</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {kpis?.upcomingDeadlines && kpis.upcomingDeadlines.length > 0 ? (
              <div className="space-y-2">
                {kpis.upcomingDeadlines.map(d => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between p-2 border rounded-lg hover:bg-muted/50 cursor-pointer text-sm"
                    onClick={() => navigate(`/projects/${d.id}`)}
                  >
                    <span className="font-medium truncate">{d.project_name}</span>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {format(new Date(d.end_date), 'MMM d')}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground text-sm py-8">No upcoming deadlines</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* SLA Breach Work Orders */}
      {slaBreachWOs.length > 0 && (
        <Card className="border-destructive/30">
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm flex items-center gap-1.5 text-destructive">
              <AlertTriangle className="h-4 w-4" /> SLA Breached Work Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {slaBreachWOs.slice(0, 5).map(wo => (
                <div key={wo.id} className="flex items-center justify-between p-2 rounded bg-destructive/5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{wo.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {wo.project_name && <>{wo.project_name} · </>}
                      {wo.client_name || 'No client'} · {wo.team_name || 'Unassigned'}
                    </p>
                  </div>
                  <Badge variant="destructive" className="text-[9px]">
                    SLA: {wo.sla_deadline && format(new Date(wo.sla_deadline), 'MMM dd HH:mm')}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DeliveryOverview;
