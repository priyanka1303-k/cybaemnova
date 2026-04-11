import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  useProspectConnectors,
  CONNECTOR_LABELS,
  type ProspectConnector,
  type ConnectorRun,
} from '@/hooks/useProspectConnectors';
import {
  RefreshCw, Play, Clock, CheckCircle, XCircle,
  AlertTriangle, Plug, Loader2, ArrowDownToLine, Settings,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import ConnectorConfigDialog from './ConnectorConfigDialog';

const ConnectorCard: React.FC<{
  connector: ProspectConnector;
  runs: ConnectorRun[];
  onToggle: (id: string, enabled: boolean) => void;
  onFetch: (connectorId: string, connectorType: string) => void;
  onConfigure: (connector: ProspectConnector) => void;
  isFetching: boolean;
}> = ({ connector, runs, onToggle, onFetch, onConfigure, isFetching }) => {
  const label = CONNECTOR_LABELS[connector.connector_type];
  const connectorRuns = runs.filter(r => r.connector_id === connector.id).slice(0, 5);
  const [showRuns, setShowRuns] = useState(false);

  return (
    <Card className="relative overflow-hidden">
      {connector.is_enabled && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
      )}
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{label.icon}</span>
            <div>
              <h3 className="font-semibold text-foreground">{label.name}</h3>
              <p className="text-xs text-muted-foreground">{label.description}</p>
            </div>
          </div>
          <Switch
            checked={connector.is_enabled}
            onCheckedChange={(checked) => onToggle(connector.id, checked)}
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-muted/50 rounded-lg p-2">
            <p className="text-lg font-bold text-foreground">{connector.total_fetched}</p>
            <p className="text-[10px] text-muted-foreground">Total Fetched</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-2">
            <p className="text-lg font-bold text-foreground">{connector.fetch_interval_minutes}m</p>
            <p className="text-[10px] text-muted-foreground">Interval</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-2">
            <Badge
              variant={connector.is_enabled ? 'default' : 'secondary'}
              className="text-[10px]"
            >
              {connector.is_enabled ? 'Active' : 'Paused'}
            </Badge>
          </div>
        </div>

        {/* Last fetched */}
        {connector.last_fetched_at && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Last fetched {formatDistanceToNow(new Date(connector.last_fetched_at), { addSuffix: true })}
          </p>
        )}

        {connector.last_error && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            {connector.last_error}
          </p>
        )}

        {/* Credentials status */}
        {!connector.credentials_configured && (
          <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 dark:bg-amber-500/10 rounded-md px-2 py-1.5">
            <AlertTriangle className="w-3 h-3 flex-shrink-0" />
            <span>No API key configured — using demo data</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => onFetch(connector.id, connector.connector_type)}
            disabled={isFetching}
          >
            {isFetching ? (
              <><Loader2 className="w-3 h-3 mr-1 animate-spin" />Fetching...</>
            ) : (
              <><Play className="w-3 h-3 mr-1" />Fetch Now</>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onConfigure(connector)}
            title="Configure"
          >
            <Settings className="w-3 h-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowRuns(!showRuns)}
          >
            <Clock className="w-3 h-3" />
          </Button>
        </div>

        {/* Recent Runs */}
        {showRuns && connectorRuns.length > 0 && (
          <div className="border-t border-border pt-2 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Recent Runs</p>
            {connectorRuns.map(run => (
              <div key={run.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1">
                  {run.status === 'success' && <CheckCircle className="w-3 h-3 text-green-500" />}
                  {run.status === 'failed' && <XCircle className="w-3 h-3 text-destructive" />}
                  {run.status === 'running' && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
                  <span className="text-muted-foreground">
                    {formatDistanceToNow(new Date(run.started_at), { addSuffix: true })}
                  </span>
                </div>
                <span className="text-foreground">
                  +{run.records_created} / {run.records_fetched}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ProspectConnectorsPanel: React.FC = () => {
  const [configConnector, setConfigConnector] = useState<ProspectConnector | null>(null);
  const {
    connectors,
    recentRuns,
    isLoading,
    initializeConnectors,
    isInitializing,
    toggleConnector,
    fetchConnector,
    isFetching,
  } = useProspectConnectors();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (connectors.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 space-y-4">
          <Plug className="w-12 h-12 text-muted-foreground" />
          <div className="text-center">
            <h3 className="font-semibold text-lg text-foreground">No Connectors Configured</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Initialize connectors to start fetching prospects from IndiaMART, Justdial, LinkedIn, and more.
            </p>
          </div>
          <Button onClick={() => initializeConnectors()} disabled={isInitializing}>
            {isInitializing ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Initializing...</>
            ) : (
              <><Plug className="w-4 h-4 mr-2" />Initialize Connectors</>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totalFetched = connectors.reduce((sum, c) => sum + c.total_fetched, 0);
  const activeCount = connectors.filter(c => c.is_enabled).length;

  return (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <Plug className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Connectors</p>
              <p className="text-xl font-bold">{connectors.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-green-500/10">
              <CheckCircle className="w-4 h-4 text-green-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active</p>
              <p className="text-xl font-bold">{activeCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-500/10">
              <ArrowDownToLine className="w-4 h-4 text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Fetched</p>
              <p className="text-xl font-bold">{totalFetched}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-orange-500/10">
              <RefreshCw className="w-4 h-4 text-orange-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Recent Runs</p>
              <p className="text-xl font-bold">{recentRuns.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Connector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {connectors.map(connector => (
          <ConnectorCard
            key={connector.id}
            connector={connector}
            runs={recentRuns}
            onToggle={(id, enabled) => toggleConnector({ id, enabled })}
            onFetch={(connectorId, connectorType) => fetchConnector({ connectorId, connectorType })}
            onConfigure={(c) => setConfigConnector(c)}
            isFetching={isFetching}
          />
        ))}
      </div>

      {/* Config Dialog */}
      <ConnectorConfigDialog
        connector={configConnector}
        open={!!configConnector}
        onOpenChange={(open) => { if (!open) setConfigConnector(null); }}
      />
    </div>
  );
};

export default ProspectConnectorsPanel;
