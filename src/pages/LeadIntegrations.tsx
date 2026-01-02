import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useLeadIntegrations, LeadIntegrationSetting } from '@/hooks/useLeadIntegrations';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Facebook, 
  Linkedin, 
  Globe, 
  Webhook, 
  Settings, 
  RefreshCw,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
  ExternalLink
} from 'lucide-react';
import { format } from 'date-fns';
import LeadIntegrationConfigDialog from '@/components/integrations/LeadIntegrationConfigDialog';
import LeadSyncLogsDialog from '@/components/integrations/LeadSyncLogsDialog';
import WebsiteFormGenerator from '@/components/integrations/WebsiteFormGenerator';

const LeadIntegrations = () => {
  const {
    integrations,
    isLoading,
    syncLogs,
    logsLoading,
    refetchLogs,
    toggleIntegration,
    getIntegrationStats,
  } = useLeadIntegrations();

  const [configOpen, setConfigOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [formGeneratorOpen, setFormGeneratorOpen] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<LeadIntegrationSetting | null>(null);
  const [selectedLogsIntegration, setSelectedLogsIntegration] = useState<string | undefined>();

  const getIntegrationIcon = (name: string) => {
    switch (name) {
      case 'meta': return <Facebook className="h-6 w-6" />;
      case 'google_ads': return <span className="text-2xl">🎯</span>;
      case 'linkedin': return <Linkedin className="h-6 w-6" />;
      case 'website': return <Globe className="h-6 w-6" />;
      case 'custom_api': return <Webhook className="h-6 w-6" />;
      default: return <Settings className="h-6 w-6" />;
    }
  };

  const getIntegrationColor = (name: string) => {
    switch (name) {
      case 'meta': return 'bg-blue-600';
      case 'google_ads': return 'bg-green-600';
      case 'linkedin': return 'bg-sky-700';
      case 'website': return 'bg-purple-600';
      case 'custom_api': return 'bg-orange-600';
      default: return 'bg-gray-600';
    }
  };

  const getStatusBadge = (integration: LeadIntegrationSetting) => {
    if (!integration.is_enabled) {
      return <Badge variant="secondary">Disabled</Badge>;
    }
    
    switch (integration.connection_status) {
      case 'connected':
        return <Badge className="bg-green-600">Connected</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">Not Connected</Badge>;
    }
  };

  const handleConfigure = (integration: LeadIntegrationSetting) => {
    setSelectedIntegration(integration);
    setConfigOpen(true);
  };

  const handleViewLogs = (integrationName?: string) => {
    setSelectedLogsIntegration(integrationName);
    setLogsOpen(true);
  };

  const handleToggle = (integration: LeadIntegrationSetting, enabled: boolean) => {
    toggleIntegration.mutate({ id: integration.id, enabled });
  };

  if (isLoading) {
    return (
      <MainLayout allowedRoles={['admin']}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    );
  }

  const metaIntegration = integrations.find(i => i.integration_name === 'meta');
  const googleIntegration = integrations.find(i => i.integration_name === 'google_ads');
  const linkedinIntegration = integrations.find(i => i.integration_name === 'linkedin');
  const websiteIntegration = integrations.find(i => i.integration_name === 'website');
  const customApiIntegration = integrations.find(i => i.integration_name === 'custom_api');

  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Settings className="h-6 w-6" />
              Lead Generation Integrations
            </h1>
            <p className="text-muted-foreground">
              Configure lead sources and automate lead capture from multiple channels
            </p>
          </div>
          <Button variant="outline" onClick={() => handleViewLogs()}>
            <FileText className="h-4 w-4 mr-2" />
            View All Logs
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Leads Today</p>
                  <p className="text-2xl font-bold">
                    {syncLogs.filter(l => 
                      l.status === 'success' && 
                      new Date(l.created_at).toDateString() === new Date().toDateString()
                    ).length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Failed Syncs (24h)</p>
                  <p className="text-2xl font-bold">
                    {syncLogs.filter(l => 
                      l.status === 'failed' && 
                      new Date(l.created_at) >= new Date(Date.now() - 24 * 60 * 60 * 1000)
                    ).length}
                  </p>
                </div>
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Duplicates Detected</p>
                  <p className="text-2xl font-bold">
                    {syncLogs.filter(l => l.is_duplicate).length}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Integrations</p>
                  <p className="text-2xl font-bold">
                    {integrations.filter(i => i.is_enabled).length}
                  </p>
                </div>
                <Settings className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="ad_platforms" className="space-y-6">
          <TabsList>
            <TabsTrigger value="ad_platforms">Ad Platforms</TabsTrigger>
            <TabsTrigger value="website">Website Forms</TabsTrigger>
            <TabsTrigger value="api">Custom API</TabsTrigger>
          </TabsList>

          {/* Ad Platforms */}
          <TabsContent value="ad_platforms" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* Meta Ads */}
              {metaIntegration && (
                <IntegrationCard
                  integration={metaIntegration}
                  icon={getIntegrationIcon('meta')}
                  color={getIntegrationColor('meta')}
                  statusBadge={getStatusBadge(metaIntegration)}
                  stats={getIntegrationStats('meta')}
                  onConfigure={() => handleConfigure(metaIntegration)}
                  onViewLogs={() => handleViewLogs('meta')}
                  onToggle={(enabled) => handleToggle(metaIntegration, enabled)}
                />
              )}

              {/* Google Ads */}
              {googleIntegration && (
                <IntegrationCard
                  integration={googleIntegration}
                  icon={getIntegrationIcon('google_ads')}
                  color={getIntegrationColor('google_ads')}
                  statusBadge={getStatusBadge(googleIntegration)}
                  stats={getIntegrationStats('google_ads')}
                  onConfigure={() => handleConfigure(googleIntegration)}
                  onViewLogs={() => handleViewLogs('google_ads')}
                  onToggle={(enabled) => handleToggle(googleIntegration, enabled)}
                />
              )}

              {/* LinkedIn */}
              {linkedinIntegration && (
                <IntegrationCard
                  integration={linkedinIntegration}
                  icon={getIntegrationIcon('linkedin')}
                  color={getIntegrationColor('linkedin')}
                  statusBadge={getStatusBadge(linkedinIntegration)}
                  stats={getIntegrationStats('linkedin')}
                  onConfigure={() => handleConfigure(linkedinIntegration)}
                  onViewLogs={() => handleViewLogs('linkedin')}
                  onToggle={(enabled) => handleToggle(linkedinIntegration, enabled)}
                />
              )}
            </div>
          </TabsContent>

          {/* Website Forms */}
          <TabsContent value="website" className="space-y-4">
            {websiteIntegration && (
              <div className="grid gap-4 md:grid-cols-2">
                <IntegrationCard
                  integration={websiteIntegration}
                  icon={getIntegrationIcon('website')}
                  color={getIntegrationColor('website')}
                  statusBadge={getStatusBadge(websiteIntegration)}
                  stats={getIntegrationStats('website')}
                  onConfigure={() => handleConfigure(websiteIntegration)}
                  onViewLogs={() => handleViewLogs('website')}
                  onToggle={(enabled) => handleToggle(websiteIntegration, enabled)}
                  extraAction={
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedIntegration(websiteIntegration);
                        setFormGeneratorOpen(true);
                      }}
                    >
                      <Globe className="h-4 w-4 mr-2" />
                      Generate Form
                    </Button>
                  }
                />
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Website Integration Options</CardTitle>
                    <CardDescription>Choose how to capture leads from your website</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-medium mb-2">Option A: Embeddable Form</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        Generate a ready-to-use form that submits directly to the CRM
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setSelectedIntegration(websiteIntegration);
                          setFormGeneratorOpen(true);
                        }}
                      >
                        Generate Embed Code
                      </Button>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-medium mb-2">Option B: Webhook Endpoint</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        Use our API endpoint to submit leads from any source
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleConfigure(websiteIntegration)}
                      >
                        View API Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* Custom API */}
          <TabsContent value="api" className="space-y-4">
            {customApiIntegration && (
              <div className="grid gap-4 md:grid-cols-2">
                <IntegrationCard
                  integration={customApiIntegration}
                  icon={getIntegrationIcon('custom_api')}
                  color={getIntegrationColor('custom_api')}
                  statusBadge={getStatusBadge(customApiIntegration)}
                  stats={getIntegrationStats('custom_api')}
                  onConfigure={() => handleConfigure(customApiIntegration)}
                  onViewLogs={() => handleViewLogs('custom_api')}
                  onToggle={(enabled) => handleToggle(customApiIntegration, enabled)}
                />
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">API Documentation</CardTitle>
                    <CardDescription>Use our REST API to submit leads from any source</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-muted rounded-lg">
                      <code className="text-sm">POST /functions/v1/custom-lead-api</code>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Required Fields:</p>
                      <ul className="text-sm text-muted-foreground list-disc list-inside">
                        <li>business_name</li>
                        <li>contact_person</li>
                        <li>mobile</li>
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Authentication:</p>
                      <p className="text-sm text-muted-foreground">
                        Include <code className="bg-muted px-1 rounded">x-api-key</code> header or Bearer token
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleConfigure(customApiIntegration)}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Full Documentation
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Config Dialog */}
        {selectedIntegration && (
          <LeadIntegrationConfigDialog
            open={configOpen}
            onOpenChange={setConfigOpen}
            integration={selectedIntegration}
          />
        )}

        {/* Logs Dialog */}
        <LeadSyncLogsDialog
          open={logsOpen}
          onOpenChange={setLogsOpen}
          logs={syncLogs}
          integrationName={selectedLogsIntegration}
          onRefresh={() => refetchLogs()}
          isLoading={logsLoading}
        />

        {/* Form Generator */}
        {selectedIntegration && (
          <WebsiteFormGenerator
            open={formGeneratorOpen}
            onOpenChange={setFormGeneratorOpen}
            integration={selectedIntegration}
          />
        )}
      </div>
    </MainLayout>
  );
};

// Integration Card Component
interface IntegrationCardProps {
  integration: LeadIntegrationSetting;
  icon: React.ReactNode;
  color: string;
  statusBadge: React.ReactNode;
  stats: { total: number; last24h: number; success: number; failed: number; duplicates: number };
  onConfigure: () => void;
  onViewLogs: () => void;
  onToggle: (enabled: boolean) => void;
  extraAction?: React.ReactNode;
}

const IntegrationCard: React.FC<IntegrationCardProps> = ({
  integration,
  icon,
  color,
  statusBadge,
  stats,
  onConfigure,
  onViewLogs,
  onToggle,
  extraAction,
}) => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg text-white ${color}`}>
              {icon}
            </div>
            <div>
              <CardTitle className="text-lg">{integration.display_name}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                {statusBadge}
              </div>
            </div>
          </div>
          <Switch
            checked={integration.is_enabled}
            onCheckedChange={onToggle}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-muted rounded">
            <p className="text-lg font-bold">{stats.last24h}</p>
            <p className="text-xs text-muted-foreground">Last 24h</p>
          </div>
          <div className="p-2 bg-muted rounded">
            <p className="text-lg font-bold text-green-600">{stats.success}</p>
            <p className="text-xs text-muted-foreground">Success</p>
          </div>
          <div className="p-2 bg-muted rounded">
            <p className="text-lg font-bold text-red-600">{stats.failed}</p>
            <p className="text-xs text-muted-foreground">Failed</p>
          </div>
        </div>

        {integration.last_sync_at && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Last sync: {format(new Date(integration.last_sync_at), 'MMM d, h:mm a')}
          </p>
        )}

        {integration.error_message && (
          <p className="text-xs text-red-500 truncate">{integration.error_message}</p>
        )}

        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={onConfigure}>
            <Settings className="h-4 w-4 mr-1" />
            Configure
          </Button>
          <Button variant="ghost" size="sm" onClick={onViewLogs}>
            <FileText className="h-4 w-4" />
          </Button>
          {extraAction}
        </div>
      </CardContent>
    </Card>
  );
};

export default LeadIntegrations;
