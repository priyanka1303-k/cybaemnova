import { useSecurityAlerts } from '@/hooks/useSecurityAlerts';
import { usePermissions } from '@/hooks/usePermissions';
import { Shield, AlertTriangle, Bell } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDistanceToNow } from 'date-fns';

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-destructive text-destructive-foreground',
  high: 'bg-orange-500 text-white',
  medium: 'bg-yellow-500 text-white',
  low: 'bg-blue-500 text-white',
};

const SecurityAlertsBanner = () => {
  const { isAdmin } = usePermissions();
  const { alerts, newAlertCount, acknowledgeAlert, resolveAlert } = useSecurityAlerts('new');

  if (!isAdmin || newAlertCount === 0) return null;

  return (
    <Card className="border-destructive/50 bg-destructive/5">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Shield className="h-4 w-4 text-destructive" />
          Security Alerts
          <Badge variant="destructive" className="ml-1">{newAlertCount}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {alerts.slice(0, 3).map((alert) => (
          <div key={alert.id} className="flex items-start justify-between gap-3 p-2 rounded bg-background border">
            <div className="flex items-start gap-2 flex-1">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">{alert.title}</p>
                <p className="text-xs text-muted-foreground">
                  {alert.description} · {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Badge className={SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.medium}>
                {alert.severity}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                className="h-6 text-xs"
                onClick={() => acknowledgeAlert.mutate(alert.id)}
              >
                Ack
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default SecurityAlertsBanner;
