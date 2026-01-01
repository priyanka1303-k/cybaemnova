import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useIntegrations, useLeadSourceStats } from '@/hooks/useIntegrations';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Settings, 
  Copy, 
  RefreshCw, 
  CheckCircle2, 
  XCircle,
  TrendingUp,
  Users,
  Target,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const Integrations = () => {
  const { integrations, isLoading, updateIntegration, regenerateSecret } = useIntegrations();
  const { data: stats, isLoading: statsLoading } = useLeadSourceStats();
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getIntegrationInfo = (name: string) => {
    switch (name) {
      case 'google_ads':
        return {
          title: 'Google Ads',
          description: 'Auto-import leads from Google Ads lead forms',
          icon: '🔍',
          color: 'bg-blue-500',
        };
      case 'meta':
        return {
          title: 'Meta (Facebook/Instagram)',
          description: 'Sync leads from Facebook and Instagram lead forms',
          icon: '📘',
          color: 'bg-indigo-500',
        };
      default:
        return {
          title: name,
          description: 'Integration',
          icon: '🔗',
          color: 'bg-gray-500',
        };
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast({ title: 'Copied to clipboard' });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getWebhookUrl = (name: string) => {
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID || 'pkwlgywowvyztnbsvjff';
    return `https://${projectId}.supabase.co/functions/v1/${name === 'google_ads' ? 'google-ads-webhook' : 'meta-webhook'}`;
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

  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Integrations</h1>
          <p className="text-muted-foreground">Manage lead source integrations and view performance</p>
        </div>

        <Tabs defaultValue="settings">
          <TabsList>
            <TabsTrigger value="settings">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </TabsTrigger>
            <TabsTrigger value="performance">
              <TrendingUp className="h-4 w-4 mr-2" />
              Performance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="settings" className="space-y-4 mt-4">
            {integrations.map((integration) => {
              const info = getIntegrationInfo(integration.integration_name);
              const webhookUrl = getWebhookUrl(integration.integration_name);

              return (
                <Card key={integration.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg ${info.color} flex items-center justify-center text-xl`}>
                          {info.icon}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{info.title}</CardTitle>
                          <CardDescription>{info.description}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={integration.is_enabled ? 'default' : 'secondary'}>
                          {integration.is_enabled ? (
                            <><CheckCircle2 className="h-3 w-3 mr-1" /> Enabled</>
                          ) : (
                            <><XCircle className="h-3 w-3 mr-1" /> Disabled</>
                          )}
                        </Badge>
                        <Switch
                          checked={integration.is_enabled ?? false}
                          onCheckedChange={(checked) => 
                            updateIntegration.mutate({ id: integration.id, is_enabled: checked })
                          }
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Webhook URL</Label>
                      <div className="flex gap-2">
                        <Input value={webhookUrl} readOnly className="font-mono text-sm" />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(webhookUrl, `url-${integration.id}`)}
                        >
                          {copiedId === `url-${integration.id}` ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Webhook Secret</Label>
                      <div className="flex gap-2">
                        <Input
                          type="password"
                          value={integration.webhook_secret || ''}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(integration.webhook_secret || '', `secret-${integration.id}`)}
                        >
                          {copiedId === `secret-${integration.id}` ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => regenerateSecret.mutate(integration.id)}
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Pass this secret in the x-webhook-secret header for authentication
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="performance" className="mt-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {stats && Object.entries(stats).map(([source, data]) => {
                const info = getIntegrationInfo(source);
                const isIntegration = source === 'google_ads' || source === 'meta';

                return (
                  <Card key={source}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{info.icon}</span>
                        <CardTitle className="text-lg">{info.title}</CardTitle>
                        {isIntegration && (
                          <Badge variant="outline" className="ml-auto">
                            <Zap className="h-3 w-3 mr-1" />
                            Auto
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="flex items-center gap-1 text-muted-foreground text-sm">
                            <Users className="h-4 w-4" />
                            Total Leads
                          </div>
                          <p className="text-2xl font-bold">{data.total}</p>
                        </div>
                        <div>
                          <div className="flex items-center gap-1 text-muted-foreground text-sm">
                            <Target className="h-4 w-4" />
                            Conversions
                          </div>
                          <p className="text-2xl font-bold">{data.closed}</p>
                        </div>
                        <div>
                          <div className="flex items-center gap-1 text-muted-foreground text-sm">
                            <TrendingUp className="h-4 w-4" />
                            Conv. Rate
                          </div>
                          <p className="text-2xl font-bold">{data.conversionRate.toFixed(1)}%</p>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-sm">This Month</div>
                          <p className="text-2xl font-bold">{data.thisMonth}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Integrations;
