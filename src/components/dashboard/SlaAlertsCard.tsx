import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle, CheckCircle2, Bell } from 'lucide-react';
import { useSlaAlerts } from '@/hooks/useSlaAlerts';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

export const SlaAlertsCard: React.FC = () => {
  const { activeAlerts, criticalAlerts, isLoading, acknowledgeAlert, checkAlerts } = useSlaAlerts();
  const { user } = useAuth();

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'border-l-red-600 bg-red-50 dark:bg-red-950/30';
      case 'high':
        return 'border-l-orange-500 bg-orange-50 dark:bg-orange-950/30';
      case 'medium':
        return 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-950/30';
      default:
        return 'border-l-blue-500 bg-blue-50 dark:bg-blue-950/30';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge className="bg-orange-500">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500">Medium</Badge>;
      default:
        return <Badge variant="secondary">Low</Badge>;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            SLA Risk Alerts
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={criticalAlerts.length > 0 ? 'border-red-300 dark:border-red-800' : ''}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <AlertTriangle className={`h-5 w-5 ${criticalAlerts.length > 0 ? 'text-red-500 animate-pulse' : 'text-orange-500'}`} />
          SLA Risk Alerts
          {activeAlerts.length > 0 && (
            <Badge variant="destructive">{activeAlerts.length}</Badge>
          )}
        </CardTitle>
        <Button variant="outline" size="sm" onClick={() => checkAlerts()}>
          <Bell className="h-4 w-4 mr-2" />
          Check Now
        </Button>
      </CardHeader>
      <CardContent>
        {activeAlerts.length > 0 ? (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {activeAlerts.map((alert) => (
              <div 
                key={alert.id}
                className={`p-3 rounded-lg border-l-4 ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {getSeverityBadge(alert.severity)}
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm">{alert.message}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => acknowledgeAlert({ alertId: alert.id, userId: user?.id || '' })}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500 opacity-50" />
            <p>No active SLA alerts</p>
            <p className="text-xs mt-2">All projects are on track</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
