import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMonitoringAlerts, useAcknowledgeAlert, useResolveAlert } from '@/hooks/useMonitoringAlerts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';

const sevColor: Record<string, string> = {
  critical: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-slate-100 text-slate-700',
};

export default function MAlerts() {
  const nav = useNavigate();
  const { data: alerts = [], isLoading } = useMonitoringAlerts();
  const ack = useAcknowledgeAlert();
  const resolve = useResolveAlert();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();

  const open = alerts.filter((a) => a.status === 'active');
  const ackd = alerts.filter((a) => a.status === 'acknowledged');

  const logAck = async (alertId: string, action: 'ack' | 'resolve') => {
    if (!user || !tenantId) return;
    await supabase.from('alert_acknowledgements').insert({
      alert_id: alertId, user_id: user.id, tenant_id: tenantId, action,
    } as any);
  };

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav('/m/dashboard')} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4"/>Back
      </button>
      <div className="flex items-center gap-2">
        <ShieldAlert className="size-5 text-red-600"/>
        <h1 className="text-lg font-bold">Monitoring alerts</h1>
        <Badge variant="secondary" className="ml-auto">{open.length} open</Badge>
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}

      {open.length === 0 && !isLoading && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          <CheckCircle2 className="size-8 mx-auto mb-2 text-emerald-500"/>
          All clear — no active alerts
        </Card>
      )}

      {open.map((a) => (
        <Card key={a.id} className="p-3 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="size-4 mt-0.5 text-red-600 shrink-0"/>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">{a.title}</div>
              <div className="text-xs text-muted-foreground">{a.alert_type} · {new Date(a.created_at).toLocaleString()}</div>
            </div>
            <Badge className={sevColor[a.severity] || sevColor.low}>{a.severity}</Badge>
          </div>
          {a.description && <p className="text-xs text-muted-foreground line-clamp-3">{a.description}</p>}
          <div className="flex gap-2 pt-1">
            <Button size="sm" variant="outline" className="flex-1" onClick={async () => { await ack.mutateAsync(a.id); await logAck(a.id, 'ack'); }}>Acknowledge</Button>
            <Button size="sm" className="flex-1" onClick={async () => { await resolve.mutateAsync(a.id); await logAck(a.id, 'resolve'); }}>Resolve</Button>
          </div>
        </Card>
      ))}

      {ackd.length > 0 && (
        <>
          <div className="text-xs uppercase font-medium text-muted-foreground pt-2">Acknowledged</div>
          {ackd.slice(0, 10).map((a) => (
            <Card key={a.id} className="p-3 opacity-70">
              <div className="text-sm font-medium">{a.title}</div>
              <div className="text-xs text-muted-foreground">{new Date(a.acknowledged_at!).toLocaleString()}</div>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}
