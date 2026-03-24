import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWorkOrders } from '@/hooks/useWorkOrders';
import { useFieldService } from '@/hooks/useFieldService';
import { useTasks } from '@/hooks/useTasks';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ClipboardList, MapPin, ListTodo, Package, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

const EngineerDashboard: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.id;

  const { workOrders } = useWorkOrders();
  const { visits } = useFieldService();
  const { tasks } = useTasks({ ownerId: userId });

  // Filter to assigned items only
  const myWorkOrders = workOrders.filter(w => w.assigned_user_id === userId);
  const myVisits = visits.filter(v => v.assigned_user_id === userId);
  const myTasks = tasks.filter(t => t.owner_id === userId);

  // Assigned assets
  const { data: myAssets = [] } = useQuery({
    queryKey: ['engineer-assets', userId],
    queryFn: async () => {
      const { data: allocations } = await supabase
        .from('asset_allocations')
        .select('asset_id')
        .eq('allocated_to_employee_id', userId!)
        .eq('is_active', true);
      if (!allocations?.length) return [];
      const assetIds = allocations.map(a => a.asset_id);
      const { data: assets } = await supabase
        .from('assets')
        .select('id, name, asset_tag, category, status, location')
        .in('id', assetIds);
      return assets || [];
    },
    enabled: !!userId,
  });

  const openWOs = myWorkOrders.filter(w => w.status !== 'completed' && w.status !== 'cancelled').length;
  const upcomingVisits = myVisits.filter(v => v.status === 'scheduled' || v.status === 'in_transit').length;
  const pendingTasks = myTasks.filter(t => t.status === 'open' || t.status === 'in_progress').length;
  const overdueTasks = myTasks.filter(t => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done')).length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">My Dashboard</h2>
        <p className="text-xs text-muted-foreground">Your assigned work orders, visits, tasks, and assets</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Active Work Orders', value: openWOs, icon: ClipboardList, color: 'text-primary' },
          { label: 'Upcoming Visits', value: upcomingVisits, icon: MapPin, color: 'text-primary' },
          { label: 'Pending Tasks', value: pendingTasks, icon: ListTodo, color: 'text-primary' },
          { label: 'Overdue Tasks', value: overdueTasks, icon: AlertTriangle, color: 'text-destructive' },
          { label: 'Assigned Assets', value: myAssets.length, icon: Package, color: 'text-primary' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="pt-4 pb-3 px-4">
              <div className="flex items-center gap-3">
                <s.icon className={`h-5 w-5 ${s.color}`} />
                <div>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold">{s.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Assigned Work Orders */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <ClipboardList className="h-4 w-4" /> My Work Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myWorkOrders.filter(w => w.status !== 'completed' && w.status !== 'cancelled').length > 0 ? (
              <div className="space-y-2">
                {myWorkOrders.filter(w => w.status !== 'completed' && w.status !== 'cancelled').slice(0, 5).map(wo => (
                  <div key={wo.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{wo.title}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {wo.client_name || 'No client'} · {wo.work_type}
                        {wo.sla_deadline && ` · SLA: ${format(new Date(wo.sla_deadline), 'MMM dd HH:mm')}`}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Badge variant={wo.priority === 'critical' ? 'destructive' : 'secondary'} className="text-[9px]">{wo.priority}</Badge>
                      <Badge variant="outline" className="text-[9px]">{wo.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-6">No active work orders</p>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Visits */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> Upcoming Visits
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myVisits.filter(v => v.status !== 'completed' && v.status !== 'cancelled').length > 0 ? (
              <div className="space-y-2">
                {myVisits.filter(v => v.status !== 'completed' && v.status !== 'cancelled').slice(0, 5).map(v => (
                  <div key={v.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{v.client_name || 'Client'}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {v.location || 'No location'} · {format(new Date(v.visit_date), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <Badge variant={v.status === 'on_site' ? 'default' : 'secondary'} className="text-[9px]">{v.status.replace('_', ' ')}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-6">No upcoming visits</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Pending Tasks */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <ListTodo className="h-4 w-4" /> My Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myTasks.filter(t => t.status !== 'done' && t.status !== 'cancelled').length > 0 ? (
              <div className="space-y-2">
                {myTasks.filter(t => t.status !== 'done' && t.status !== 'cancelled').slice(0, 5).map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {task.project?.project_name || 'No project'}
                        {task.due_date && ` · Due: ${format(new Date(task.due_date), 'MMM dd')}`}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Badge variant={task.priority === 'urgent' ? 'destructive' : 'secondary'} className="text-[9px]">{task.priority}</Badge>
                      <Badge variant="outline" className="text-[9px]">{task.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-6">No pending tasks</p>
            )}
          </CardContent>
        </Card>

        {/* Assigned Assets */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Package className="h-4 w-4" /> Assigned Assets
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myAssets.length > 0 ? (
              <div className="space-y-2">
                {myAssets.slice(0, 5).map((asset: any) => (
                  <div key={asset.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{asset.name}</p>
                      <p className="text-[10px] text-muted-foreground">{asset.asset_tag} · {asset.location || 'No location'}</p>
                    </div>
                    <Badge variant="outline" className="text-[9px]">{asset.category?.replace('_', ' ')}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-6">No assets assigned</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EngineerDashboard;
