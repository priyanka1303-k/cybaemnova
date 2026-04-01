import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  CheckCircle2, XCircle, AlertCircle, Settings, Unplug, FileText, Loader2, RefreshCw, Lock, TestTube
} from 'lucide-react';
import { IntegrationMaster, TenantIntegration, PLAN_COLORS } from '@/hooks/useIntegrationCenter';
import { formatDistanceToNow } from 'date-fns';
import ConnectIntegrationDialog from './ConnectIntegrationDialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const CATEGORY_EMOJI: Record<string, string> = {
  billing: '🧾',
  communication: '📧',
  marketing: '📣',
  storage: '📂',
  ai_enrichment: '🧠',
  analytics: '📊',
};

const CATEGORY_BG: Record<string, string> = {
  billing: 'bg-amber-500/10 text-amber-600',
  communication: 'bg-blue-500/10 text-blue-600',
  marketing: 'bg-pink-500/10 text-pink-600',
  storage: 'bg-indigo-500/10 text-indigo-600',
  ai_enrichment: 'bg-violet-500/10 text-violet-600',
  analytics: 'bg-green-500/10 text-green-600',
};

const STRIPE_BG: Record<string, string> = {
  billing: 'bg-amber-500',
  communication: 'bg-blue-500',
  marketing: 'bg-pink-500',
  storage: 'bg-indigo-500',
  ai_enrichment: 'bg-violet-500',
  analytics: 'bg-green-500',
};

interface IntegrationMarketplaceCardProps {
  integration: IntegrationMaster;
  tenantIntegration?: TenantIntegration;
  isPlanAllowed: boolean;
  onConnect: (credentials: Record<string, string>, syncFrequency: string) => void;
  onDisconnect: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onSync: (tenantIntegration: TenantIntegration) => void;
  onViewLogs: () => void;
  onSmtpTest?: (tenantIntegration: TenantIntegration) => void;
  isConnecting: boolean;
  isSyncing: boolean;
  onUpgrade: () => void;
}

const IntegrationMarketplaceCard: React.FC<IntegrationMarketplaceCardProps> = ({
  integration,
  tenantIntegration,
  isPlanAllowed,
  onConnect,
  onDisconnect,
  onToggle,
  onSync,
  onViewLogs,
  onSmtpTest,
  isConnecting,
  isSyncing,
  onUpgrade,
}) => {
  const [configOpen, setConfigOpen] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  const isConnected = tenantIntegration?.connection_status === 'connected';
  const hasError = tenantIntegration?.connection_status === 'error';

  const getStatusBadge = () => {
    if (!tenantIntegration) return <Badge variant="secondary"><XCircle className="h-3 w-3 mr-1" />Not Connected</Badge>;
    switch (tenantIntegration.connection_status) {
      case 'connected':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle2 className="h-3 w-3 mr-1" />Connected</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" />Error</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500/10 text-yellow-600"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Pending</Badge>;
      default:
        return <Badge variant="secondary"><XCircle className="h-3 w-3 mr-1" />Disconnected</Badge>;
    }
  };

  return (
    <>
      <Card className={`relative overflow-hidden transition-all hover:shadow-md ${!isPlanAllowed ? 'opacity-70' : ''}`}>
        <div className={`absolute top-0 left-0 w-1 h-full ${STRIPE_BG[integration.category] || 'bg-muted'}`} />

        <CardHeader className="pb-3 pl-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl ${CATEGORY_BG[integration.category] || 'bg-muted'}`}>
                {CATEGORY_EMOJI[integration.category]}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base leading-tight">{integration.name}</h3>
                  {!isPlanAllowed && <Lock className="h-3 w-3 text-muted-foreground" />}
                </div>
                <Badge variant="outline" className={`text-xs mt-0.5 capitalize ${PLAN_COLORS[integration.required_plan]}`}>
                  {integration.required_plan}
                </Badge>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              {getStatusBadge()}
              {tenantIntegration && (
                <Switch
                  checked={tenantIntegration.is_enabled}
                  onCheckedChange={(checked) => onToggle(tenantIntegration.id, checked)}
                  className="scale-75"
                />
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pl-5">
          <p className="text-xs text-muted-foreground line-clamp-2">{integration.description}</p>

          {tenantIntegration && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-muted-foreground">Frequency:</span>
                <span className="ml-1 font-medium capitalize">{tenantIntegration.sync_frequency}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Last Sync:</span>
                <span className="ml-1 font-medium">
                  {tenantIntegration.last_synced_at
                    ? formatDistanceToNow(new Date(tenantIntegration.last_synced_at), { addSuffix: true })
                    : 'Never'}
                </span>
              </div>
            </div>
          )}

          {hasError && tenantIntegration?.error_message && (
            <div className="p-2 bg-destructive/10 rounded text-xs text-destructive">
              <AlertCircle className="h-3 w-3 inline mr-1" />
              {tenantIntegration.error_message}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 pt-1">
            {!isPlanAllowed ? (
              <Button variant="outline" size="sm" className="flex-1" onClick={onUpgrade}>
                <Lock className="h-3 w-3 mr-1" />
                Upgrade to {integration.required_plan === 'growth' ? 'Growth' : 'Enterprise'}
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => setConfigOpen(true)}>
                  <Settings className="h-3 w-3 mr-1" />
                  {tenantIntegration ? 'Update' : 'Connect'}
                </Button>

                {isConnected && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => onSync(tenantIntegration!)} disabled={isSyncing}>
                      {isSyncing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                      Sync
                    </Button>
                    {integration.auth_type === 'smtp' && onSmtpTest && (
                      <Button variant="outline" size="sm" onClick={() => onSmtpTest(tenantIntegration!)}>
                        <TestTube className="h-3 w-3 mr-1" />
                        Test
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setDisconnectOpen(true)}>
                      <Unplug className="h-3 w-3 mr-1" />
                      Disconnect
                    </Button>
                  </>
                )}

                <Button variant="ghost" size="sm" onClick={onViewLogs}>
                  <FileText className="h-3 w-3 mr-1" />
                  Logs
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <ConnectIntegrationDialog
        open={configOpen}
        onOpenChange={setConfigOpen}
        integration={integration}
        existingConfig={tenantIntegration?.credentials}
        onConnect={(credentials, syncFrequency) => {
          onConnect(credentials, syncFrequency);
          setConfigOpen(false);
        }}
        isConnecting={isConnecting}
      />

      <AlertDialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {integration.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove credentials and stop all syncs. Activity logs will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { onDisconnect(tenantIntegration!.id); setDisconnectOpen(false); }}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default IntegrationMarketplaceCard;
