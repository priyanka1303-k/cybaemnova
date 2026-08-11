import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useZohoPeopleSync } from '@/hooks/useZohoPeopleSync';
import { useZohoMappings } from '@/hooks/useZohoMappings';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Users, RefreshCw, AlertTriangle, CheckCircle2, Clock, Activity } from 'lucide-react';

const Tile: React.FC<{ icon: React.ReactNode; label: string; value: string | number; tone?: 'default' | 'warn' | 'ok' | 'err' }> = ({ icon, label, value, tone = 'default' }) => {
  const toneClass = {
    default: 'text-foreground',
    warn: 'text-amber-600',
    ok: 'text-emerald-600',
    err: 'text-destructive',
  }[tone];
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`p-2 rounded-md bg-muted ${toneClass}`}>{icon}</div>
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className={`text-xl font-semibold ${toneClass}`}>{value}</div>
        </div>
      </CardContent>
    </Card>
  );
};

const ZohoSyncDashboard: React.FC = () => {
  const { connection, logs } = useZohoPeopleSync();
  const { counts } = useZohoMappings('pending');

  const totalEmpQ = useQuery({
    queryKey: ['hr_employees_total_for_zoho'],
    queryFn: async () => {
      const { count: total } = await supabase.from('hr_employees')
        .select('*', { count: 'exact', head: false });
      const { count: synced } = await supabase.from('hr_employees')
        .select('*', { count: 'exact', head: false })
        .not('zoho_employee_id', 'is', null);
      return { total: total || 0, synced: synced || 0 };
    },
  });

  const failedCount = logs.filter(l => l.status === 'failed').length;
  const lastSync = connection?.last_employee_sync_at || connection?.last_attendance_sync_at;
  const apiOk = connection?.connection_status === 'connected' && connection?.is_enabled;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Tile icon={<Users className="h-4 w-4" />} label="Total Employees" value={totalEmpQ.data?.total ?? '—'} />
        <Tile icon={<CheckCircle2 className="h-4 w-4" />} label="Synced with Zoho" value={totalEmpQ.data?.synced ?? '—'} tone="ok" />
        <Tile icon={<AlertTriangle className="h-4 w-4" />} label="Pending Mapping" value={counts.pending} tone={counts.pending > 0 ? 'warn' : 'default'} />
        <Tile icon={<AlertTriangle className="h-4 w-4" />} label="Failed Sync (recent)" value={failedCount} tone={failedCount > 0 ? 'err' : 'default'} />
        <Tile icon={<Clock className="h-4 w-4" />} label="Last Sync" value={lastSync ? format(new Date(lastSync), 'dd MMM HH:mm') : 'Never'} />
        <Tile icon={<Activity className="h-4 w-4" />} label="API Status" value={apiOk ? 'Healthy' : 'Offline'} tone={apiOk ? 'ok' : 'err'} />
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Recent sync runs</CardTitle></CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">No syncs yet. Run a manual sync from the Connection tab.</div>
          ) : (
            <div className="space-y-1 text-sm">
              {logs.slice(0, 15).map(l => (
                <div key={l.id} className="flex items-center justify-between gap-3 py-1.5 border-b last:border-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={l.status === 'success' ? 'default' : l.status === 'failed' ? 'destructive' : 'secondary'} className="text-[10px]">
                      {l.status}
                    </Badge>
                    <span className="font-medium capitalize">{l.entity_type}</span>
                    <span className="text-muted-foreground">{l.direction}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{l.records_processed} processed</span>
                    <span>{l.records_created} created</span>
                    <span>{l.records_updated} updated</span>
                    <span>{format(new Date(l.started_at), 'dd MMM HH:mm')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ZohoSyncDashboard;
