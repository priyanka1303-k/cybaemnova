import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDeliveryDashboard } from '@/hooks/useDeliveryDashboard';
import { useUsers } from '@/hooks/useUsers';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  FolderKanban, AlertTriangle, Clock, CheckCircle2, Target,
  Users, Shield, Calendar, TrendingUp, Activity, Timer
} from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useState } from 'react';

const statusColors: Record<string, string> = {
  draft: 'hsl(var(--muted-foreground))',
  active: 'hsl(var(--primary))',
  on_hold: 'hsl(45, 90%, 50%)',
  at_risk: 'hsl(var(--destructive))',
  delayed: 'hsl(0, 70%, 55%)',
  completed: 'hsl(142, 60%, 45%)',
  cancelled: 'hsl(var(--muted-foreground))',
};

const DeliveryOverview: React.FC = () => {
  const navigate = useNavigate();
  const [managerId, setManagerId] = useState('');
  const [clientId, setClientId] = useState('');
  const [status, setStatus] = useState('');
  const { activeUsers } = useUsers();

  const { data: clients = [] } = useQuery({
    queryKey: ['clients_list_delivery'],
    queryFn: async () => {
      const { data, error } = await supabase.from('clients').select('id, business_name').order('business_name');
      if (error) throw error;
      return data;
    },
  });

  const { kpis, isLoading } = useDeliveryDashboard({
    managerId: managerId || undefined,
    clientId: clientId || undefined,
    status: status || undefined,
  });

  const chartData = kpis?.statusDistribution.map(d => ({
    name: d.status.replace('_', ' '),
    value: d.count,
    fill: statusColors[d.status] || statusColors.active,
  })) || [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold flex items-center gap-2"><Activity className="h-5 w-5 text-primary" />Delivery Overview</h2>
        <p className="text-xs text-muted-foreground">Real-time project health and delivery KPIs</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select value={managerId} onValueChange={v => setManagerId(v === 'all' ? '' : v)}>
          <SelectTrigger className="h-8 w-[160px] text-xs"><SelectValue placeholder="All Managers" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Managers</SelectItem>
            {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={clientId} onValueChange={v => setClientId(v === 'all' ? '' : v)}>
          <SelectTrigger className="h-8 w-[160px] text-xs"><SelectValue placeholder="All Clients" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={v => setStatus(v === 'all' ? '' : v)}>
          <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue placeholder="All Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="at_risk">At Risk</SelectItem>
            <SelectItem value="delayed">Delayed</SelectItem>
            <SelectItem value="on_hold">On Hold</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-primary">{kpis?.activeProjects || 0}</div>
            <p className="text-[11px] text-muted-foreground">Active Projects</p>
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
            <div className="text-lg font-bold text-destructive">{kpis?.delayedProjects || 0}</div>
            <p className="text-[11px] text-muted-foreground">Delayed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className="text-lg font-bold text-green-600">{kpis?.completedProjects || 0}</div>
            <p className="text-[11px] text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3">
            <div className={`text-lg font-bold ${(kpis?.slaCompliancePercent ?? 100) < 80 ? 'text-destructive' : 'text-green-600'}`}>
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
        {/* Status Distribution Chart */}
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

        {/* Upcoming Deadlines */}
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
    </div>
  );
};

export default DeliveryOverview;
