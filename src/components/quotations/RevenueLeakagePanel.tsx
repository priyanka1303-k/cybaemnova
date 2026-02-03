import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertTriangle,
  TrendingDown,
  CheckCircle,
  Eye,
  ExternalLink,
  X,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useRevenueLeakageAlerts, getAlertSeverityColor, getAlertTypeLabel } from '@/hooks/useRevenueLeakageAlerts';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/formatters';

const RevenueLeakagePanel: React.FC = () => {
  const {
    unresolvedAlerts,
    criticalAlerts,
    highAlerts,
    totalEstimatedLeakage,
    isLoading,
    acknowledgeAlert,
    resolveAlert,
    checkLeakage,
  } = useRevenueLeakageAlerts();

  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const handleResolve = async () => {
    if (!selectedAlert) return;
    await resolveAlert.mutateAsync({ alertId: selectedAlert, notes: resolutionNotes });
    setResolveDialogOpen(false);
    setSelectedAlert(null);
    setResolutionNotes('');
  };

  const openResolveDialog = (alertId: string) => {
    setSelectedAlert(alertId);
    setResolveDialogOpen(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-red-200 dark:border-red-900">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-red-600" />
              <CardTitle>Revenue Leakage Alerts</CardTitle>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => checkLeakage.mutate()}
              disabled={checkLeakage.isPending}
            >
              {checkLeakage.isPending ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-1" />
              )}
              Check Now
            </Button>
          </div>
          <CardDescription>
            Potential revenue at risk that requires attention
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-red-50 dark:bg-red-950/30 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-red-600">{criticalAlerts.length}</p>
              <p className="text-xs text-muted-foreground">Critical</p>
            </div>
            <div className="bg-orange-50 dark:bg-orange-950/30 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-orange-600">{highAlerts.length}</p>
              <p className="text-xs text-muted-foreground">High</p>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/30 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-amber-600">{formatCurrency(totalEstimatedLeakage)}</p>
              <p className="text-xs text-muted-foreground">At Risk</p>
            </div>
          </div>

          {/* Alert List */}
          {unresolvedAlerts.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500 opacity-50" />
              <p>No revenue leakage alerts</p>
              <p className="text-sm">Your revenue is protected</p>
            </div>
          ) : (
            <ScrollArea className="h-[300px]">
              <div className="space-y-3">
                {unresolvedAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-lg border ${getAlertSeverityColor(alert.severity)}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">
                            {getAlertTypeLabel(alert.alert_type)}
                          </Badge>
                          <Badge variant="outline" className="text-xs uppercase">
                            {alert.severity}
                          </Badge>
                        </div>
                        <p className="font-medium text-sm">{alert.message}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          {alert.entity_reference && (
                            <span className="font-mono">{alert.entity_reference}</span>
                          )}
                          {alert.estimated_value && (
                            <span className="font-medium">
                              {formatCurrency(alert.estimated_value)}
                            </span>
                          )}
                          <span>{formatDate(alert.created_at)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {!alert.is_acknowledged && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => acknowledgeAlert.mutate(alert.id)}
                            title="Acknowledge"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openResolveDialog(alert.id)}
                          title="Resolve"
                        >
                          <CheckCircle className="w-4 h-4 text-green-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Resolve Dialog */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Alert</DialogTitle>
            <DialogDescription>
              Mark this alert as resolved and add any notes about the resolution.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Resolution notes (optional)..."
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleResolve} disabled={resolveAlert.isPending}>
              {resolveAlert.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Resolve Alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default RevenueLeakagePanel;
