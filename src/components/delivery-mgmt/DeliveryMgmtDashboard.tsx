import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useWorkOrders } from '@/hooks/useWorkOrders';
import { useServiceRequests } from '@/hooks/useServiceRequests';
import { useDeliveryTeams } from '@/hooks/useDeliveryTeams';
import { useFieldService } from '@/hooks/useFieldService';
import { useDeployments } from '@/hooks/useDeployments';
import { ClipboardList, Users, AlertTriangle, CheckCircle, Clock, MapPin, Rocket, TrendingUp, Activity, FolderOpen, ListTodo, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const DeliveryMgmtDashboard: React.FC = () => {
  const { workOrders } = useWorkOrders();
  const { requests } = useServiceRequests();
  const { teams } = useDeliveryTeams();
  const { visits } = useFieldService();
  const { deployments } = useDeployments();

  // Fetch active projects with work order counts
  const { data: projectStats = [] } = useQuery({
    queryKey: ['delivery-project-stats'],
    queryFn: async () => {
      const { data: projects } = await supabase
        .from('projects')
        .select('id, project_name, status, end_date')
        .in('status', ['active', 'at_risk', 'delayed'])
        .order('end_date', { ascending: true });
      return projects || [];
    },
  });

  const openWOs = workOrders.filter(w => w.status === 'open').length;
  const inProgressWOs = workOrders.filter(w => w.status === 'in_progress').length;
  const completedWOs = workOrders.filter(w => w.status === 'completed').length;
  const criticalWOs = workOrders.filter(w => w.priority === 'critical' && w.status !== 'completed').length;
  const overdueWOs = workOrders.filter(w => w.sla_deadline && new Date(w.sla_deadline) < new Date() && w.status !== 'completed').length;
  const newRequests = requests.filter(r => r.status === 'new').length;
  const scheduledVisits = visits.filter(v => v.status === 'scheduled').length;

  const hasData = workOrders.length > 0 || teams.length > 0;

  const stats = [
    { label: 'Open Work Orders', value: hasData ? openWOs : 5, icon: ClipboardList, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'In Progress', value: hasData ? inProgressWOs : 3, icon: Activity, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Completed', value: hasData ? completedWOs : 12, icon: CheckCircle, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Critical', value: hasData ? criticalWOs : 1, icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10' },
    { label: 'SLA Breaches', value: hasData ? overdueWOs : 2, icon: Clock, color: 'text-destructive', bg: 'bg-destructive/10' },
    { label: 'Active Teams', value: hasData ? teams.length : 3, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'New Requests', value: hasData ? newRequests : 4, icon: ClipboardList, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Scheduled Visits', value: hasData ? scheduledVisits : 2, icon: MapPin, color: 'text-primary', bg: 'bg-primary/10' },
  ];

  // SLA compliance
  const totalWithSLA = workOrders.filter(w => w.sla_deadline).length;
  const metSLA = workOrders.filter(w => w.sla_deadline && w.status === 'completed' && w.completed_at && new Date(w.completed_at) <= new Date(w.sla_deadline)).length;
  const slaPercent = totalWithSLA > 0 ? Math.round((metSLA / totalWithSLA) * 100) : (hasData ? 0 : 87);

  // Project hierarchy data
  const projectHierarchy = projectStats.map((p: any) => {
    const projectWOs = workOrders.filter(w => w.linked_project_id === p.id);
    return {
      ...p,
      woCount: projectWOs.length,
      taskCount: projectWOs.reduce((sum, w) => sum + (w.task_count || 0), 0),
      openWOs: projectWOs.filter(w => w.status !== 'completed' && w.status !== 'cancelled').length,
      slaBreaches: projectWOs.filter(w => w.sla_deadline && new Date(w.sla_deadline) < new Date() && w.status !== 'completed').length,
    };
  });

  return (
    <div className="space-y-6">
      {!hasData && (
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-primary flex items-center gap-2">
          <TrendingUp className="w-4 h-4 shrink-0" />
          <span>Showing sample data. Create teams and work orders to see your actual metrics.</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(s => (
          <Card key={s.label} className="hover:shadow-sm transition-shadow">
            <CardContent className="pt-4 pb-3 px-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold mt-0.5">{s.value}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* SLA Compliance Bar */}
      <Card>
        <CardContent className="py-4 px-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">SLA Compliance</span>
            </div>
            <span className={`text-sm font-bold ${slaPercent >= 90 ? 'text-primary' : slaPercent >= 70 ? 'text-accent-foreground' : 'text-destructive'}`}>
              {slaPercent}%
            </span>
          </div>
          <Progress value={slaPercent} className="h-2" />
          <p className="text-[10px] text-muted-foreground mt-1.5">
            {hasData ? `${metSLA} of ${totalWithSLA} work orders met SLA` : 'Based on sample data'}
          </p>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Project → Work Order → Task Hierarchy */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <FolderOpen className="h-4 w-4" /> Delivery Hierarchy
            </CardTitle>
          </CardHeader>
          <CardContent>
            {projectHierarchy.length > 0 ? (
              <div className="space-y-2">
                {projectHierarchy.slice(0, 5).map((p: any) => (
                  <div key={p.id} className="p-3 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <FolderOpen className="h-3.5 w-3.5 text-primary" />
                        <span className="text-sm font-medium truncate">{p.project_name}</span>
                      </div>
                      <Badge variant={p.status === 'at_risk' ? 'destructive' : p.status === 'delayed' ? 'default' : 'secondary'} className="text-[9px]">
                        {p.status?.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground ml-5">
                      <span className="flex items-center gap-0.5">
                        <ClipboardList className="h-2.5 w-2.5" /> {p.woCount} Work Orders
                      </span>
                      <ArrowRight className="h-2.5 w-2.5" />
                      <span className="flex items-center gap-0.5">
                        <ListTodo className="h-2.5 w-2.5" /> {p.taskCount} Tasks
                      </span>
                      {p.slaBreaches > 0 && (
                        <span className="flex items-center gap-0.5 text-destructive">
                          <AlertTriangle className="h-2.5 w-2.5" /> {p.slaBreaches} SLA breach
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground text-sm py-8">No active projects</p>
            )}
          </CardContent>
        </Card>

        {/* Team Utilization */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Team Utilization</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(hasData ? teams : [
                { id: '1', team_name: 'IT Support', member_count: 5, lead_name: 'Rahul Sharma' },
                { id: '2', team_name: 'Cloud Operations', member_count: 3, lead_name: 'Priya Mehta' },
                { id: '3', team_name: 'Software Development', member_count: 8, lead_name: 'Ganesh Kale' },
              ] as any[]).map((team: any) => {
                const teamWOs = workOrders.filter(w => w.assigned_team_id === team.id && w.status !== 'completed');
                const activeCount = hasData ? teamWOs.length : Math.floor(Math.random() * 5) + 1;
                const utilization = Math.min(100, (activeCount / Math.max(1, team.member_count || 3)) * 30);
                return (
                  <div key={team.id} className="p-2.5 rounded-lg bg-muted/40">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{team.team_name}</p>
                        <p className="text-[11px] text-muted-foreground">{team.member_count || 0} members · {team.lead_name || 'No lead'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">{activeCount}</p>
                        <p className="text-[10px] text-muted-foreground">active WOs</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={utilization} className="h-1.5 flex-1" />
                      <span className="text-[10px] text-muted-foreground w-8 text-right">{Math.round(utilization)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Recent Work Orders */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5"><ClipboardList className="h-3.5 w-3.5" />Recent Work Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {(workOrders.length > 0 ? workOrders.slice(0, 4) : [
              { id: '1', title: 'Server Migration', priority: 'high', status: 'in_progress', project_name: 'Acme Cloud', client_name: 'Acme Corp' },
              { id: '2', title: 'Network Setup', priority: 'medium', status: 'open', client_name: 'TechStart' },
            ] as any[]).map((wo: any) => (
              <div key={wo.id} className="flex items-center justify-between p-2 rounded bg-muted/30 mb-1.5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate">{wo.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {wo.project_name && `${wo.project_name} · `}{wo.client_name || 'No client'}
                  </p>
                </div>
                <Badge variant={wo.priority === 'critical' ? 'destructive' : 'secondary'} className="text-[9px]">{wo.status?.replace('_', ' ')}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Deployments */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5"><Rocket className="h-3.5 w-3.5" />Recent Deployments</CardTitle>
          </CardHeader>
          <CardContent>
            {(deployments.length > 0 ? deployments.slice(0, 3) : [
              { id: '1', version: 'v2.4.1', environment: 'production', status: 'completed' },
              { id: '2', version: 'v2.4.0', environment: 'staging', status: 'completed' },
            ] as any[]).map((d: any) => (
              <div key={d.id} className="flex items-center justify-between p-2 rounded bg-muted/30 mb-1.5">
                <div>
                  <span className="font-mono text-xs font-bold">{d.version}</span>
                  <Badge variant="outline" className="ml-1.5 text-[9px]">{d.environment}</Badge>
                </div>
                <Badge variant={d.status === 'completed' ? 'default' : 'secondary'} className="text-[9px]">{d.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Open Requests */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />Open Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {(requests.filter(r => r.status !== 'resolved' && r.status !== 'closed').length > 0
              ? requests.filter(r => r.status !== 'resolved' && r.status !== 'closed').slice(0, 3)
              : [
                  { id: '1', title: 'VPN Access Request', priority: 'medium', status: 'new', client_name: 'Internal' },
                  { id: '2', title: 'Printer Setup', priority: 'low', status: 'assigned', client_name: 'Internal' },
                ] as any[]
            ).map((r: any) => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded bg-muted/30 mb-1.5">
                <div>
                  <p className="text-xs font-medium truncate max-w-[140px]">{r.title}</p>
                  <p className="text-[10px] text-muted-foreground">{r.client_name || 'Unknown'}</p>
                </div>
                <Badge variant={r.priority === 'critical' ? 'destructive' : 'secondary'} className="text-[9px]">{r.status?.replace('_', ' ')}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DeliveryMgmtDashboard;
