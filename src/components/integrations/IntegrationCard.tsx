import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Settings, 
  RefreshCw, 
  Play,
  Unplug,
  FileText,
  Loader2
} from 'lucide-react';
import { IntegrationSetting } from '@/hooks/useIntegrationSettings';
import { formatDistanceToNow } from 'date-fns';

interface IntegrationCardProps {
  integration: IntegrationSetting;
  icon: React.ReactNode;
  color: string;
  title: string;
  description: string;
  onConfigure: () => void;
  onTest: () => void;
  onSync: () => void;
  onDisconnect: () => void;
  onViewLogs: () => void;
  isTestingConnection: boolean;
  isSyncing: boolean;
}

const IntegrationCard: React.FC<IntegrationCardProps> = ({
  integration,
  icon,
  color,
  title,
  description,
  onConfigure,
  onTest,
  onSync,
  onDisconnect,
  onViewLogs,
  isTestingConnection,
  isSyncing,
}) => {
  const getStatusBadge = () => {
    switch (integration.connection_status) {
      case 'connected':
        return (
          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Connected
          </Badge>
        );
      case 'error':
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1" />
            Error
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <XCircle className="h-3 w-3 mr-1" />
            Not Connected
          </Badge>
        );
    }
  };

  const isConnected = integration.connection_status === 'connected';

  return (
    <Card className="relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-1 h-full ${color}`} />
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-lg ${color} bg-opacity-10 flex items-center justify-center`}>
              {icon}
            </div>
            <div>
              <CardTitle className="text-lg">{title}</CardTitle>
              <CardDescription className="text-sm">{description}</CardDescription>
            </div>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Environment:</span>
            <span className="ml-2 font-medium capitalize">{integration.environment || 'Not set'}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Last Sync:</span>
            <span className="ml-2 font-medium">
              {integration.last_sync_at 
                ? formatDistanceToNow(new Date(integration.last_sync_at), { addSuffix: true })
                : 'Never'
              }
            </span>
          </div>
        </div>

        {/* Error Message */}
        {integration.error_message && (
          <div className="p-3 bg-destructive/10 rounded-lg text-sm text-destructive">
            <AlertCircle className="h-4 w-4 inline mr-2" />
            {integration.error_message}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onConfigure}>
            <Settings className="h-4 w-4 mr-1" />
            Configure
          </Button>
          
          {isConnected && (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onTest}
                disabled={isTestingConnection}
              >
                {isTestingConnection ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-1" />
                )}
                Test
              </Button>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onSync}
                disabled={isSyncing}
              >
                {isSyncing ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-1" />
                )}
                Sync Now
              </Button>
              
              <Button variant="outline" size="sm" onClick={onDisconnect}>
                <Unplug className="h-4 w-4 mr-1" />
                Disconnect
              </Button>
            </>
          )}
          
          <Button variant="ghost" size="sm" onClick={onViewLogs}>
            <FileText className="h-4 w-4 mr-1" />
            Logs
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default IntegrationCard;
