import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWorkOrders } from '@/hooks/useWorkOrders';
import { useServiceRequests } from '@/hooks/useServiceRequests';
import { useDeliveryTeams } from '@/hooks/useDeliveryTeams';
import { useFieldService } from '@/hooks/useFieldService';
import { useSLADefinitions } from '@/hooks/useSLADefinitions';
import { ClipboardList, Users, AlertTriangle, CheckCircle, Clock, MapPin } from 'lucide-react';

const DeliveryMgmtDashboard: React.FC = () => {
  const { workOrders } = useWorkOrders();
  const { requests } = useServiceRequests();
  const { teams } = useDeliveryTeams();
  const { visits } = useFieldService();

  const openWOs = workOrders.filter(w => w.status === 'open').length;
  const inProgressWOs = workOrders.filter(w => w.status === 'in_progress').length;
  const completedWOs = workOrders.filter(w => w.status === 'completed').length;
  const criticalWOs = workOrders.filter(w => w.priority === 'critical' && w.status !== 'completed').length;
  const overdueWOs = workOrders.filter(w => w.sla_deadline && new Date(w.sla_deadline) < new Date() && w.status !== 'completed').length;
  const newRequests = requests.filter(r => r.status === 'new').length;
  const scheduledVisits = visits.filter(v => v.status === 'scheduled').length;

  const stats = [
    { label: 'Open Work Orders', value: openWOs, icon: ClipboardList, color: 'text-blue-500' },
    { label: 'In Progress', value: inProgressWOs, icon: Clock, color: 'text-yellow-500' },
    { label: 'Completed', value: completedWOs, icon: CheckCircle, color: 'text-green-500' },
    { label: 'Critical', value: criticalWOs, icon: AlertTriangle, color: 'text-red-500' },
    { label: 'Overdue (SLA)', value: overdueWOs, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Active Teams', value: teams.length, icon: Users, color: 'text-purple-500' },
    { label: 'New Requests', value: newRequests, icon: ClipboardList, color: 'text-orange-500' },
    { label: 'Scheduled Visits', value: scheduledVisits, icon: MapPin, color: 'text-teal-500' },
  ];

  const recentWOs = workOrders.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(s => (
          <Card key={s.label}>
            <CardContent className="pt-4 pb-3 px-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold">{s.value}</p>
                </div>
                <s.icon className={`h-8 w-8 ${s.color} opacity-60`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Recent Work Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {recentWOs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No work orders yet</p>
            ) : (
              <div className="space-y-2">
                {recentWOs.map(wo => (
                  <div key={wo.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                    <div>
                      <p className="text-sm font-medium">{wo.title}</p>
                      <p className="text-xs text-muted-foreground">{wo.client_name || 'No client'} · {wo.team_name || 'Unassigned'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={wo.priority === 'critical' ? 'destructive' : wo.priority === 'high' ? 'default' : 'secondary'} className="text-[10px]">{wo.priority}</Badge>
                      <Badge variant="outline" className="text-[10px]">{wo.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Team Utilization</CardTitle>
          </CardHeader>
          <CardContent>
            {teams.length === 0 ? (
              <p className="text-sm text-muted-foreground">No teams configured</p>
            ) : (
              <div className="space-y-3">
                {teams.map(team => {
                  const teamWOs = workOrders.filter(w => w.assigned_team_id === team.id && w.status !== 'completed');
                  return (
                    <div key={team.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                      <div>
                        <p className="text-sm font-medium">{team.team_name}</p>
                        <p className="text-xs text-muted-foreground">{team.member_count} members · {team.lead_name || 'No lead'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">{teamWOs.length}</p>
                        <p className="text-[10px] text-muted-foreground">active WOs</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DeliveryMgmtDashboard;
