import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useIntegrationSettings, IntegrationSetting } from '@/hooks/useIntegrationSettings';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Mail, BookOpen, FileText, Settings, Server, CheckCircle, Inbox, Cloud, Settings2 } from 'lucide-react';
import IntegrationCard from '@/components/integrations/IntegrationCard';
import PaymentGatewayConfig from '@/components/integrations/PaymentGatewayConfig';
import EmailProviderConfig from '@/components/integrations/EmailProviderConfig';
import ZohoBooksConfig from '@/components/integrations/ZohoBooksConfig';
import SmtpConfig from '@/components/integrations/SmtpConfig';
import ImapPopConfig from '@/components/integrations/ImapPopConfig';
import Office365Config from '@/components/integrations/Office365Config';
import EmailGeneralConfig from '@/components/integrations/EmailGeneralConfig';
import SyncLogsDialog from '@/components/integrations/SyncLogsDialog';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

const Integrations = () => {
  const {
    paymentIntegrations,
    emailIntegrations,
    accountingIntegrations,
    syncLogs,
    isLoading,
    logsLoading,
    refetchLogs,
    updateIntegration,
    testConnection,
    syncNow,
    disconnect,
    retrySyncLog,
  } = useIntegrationSettings();

  const [configOpen, setConfigOpen] = useState(false);
  const [smtpConfigOpen, setSmtpConfigOpen] = useState(false);
  const [imapPopConfigOpen, setImapPopConfigOpen] = useState(false);
  const [o365ConfigOpen, setO365ConfigOpen] = useState(false);
  const [generalEmailConfigOpen, setGeneralEmailConfigOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<IntegrationSetting | null>(null);
  const [selectedLogsIntegration, setSelectedLogsIntegration] = useState<string | undefined>();

  // Fetch SMTP settings
  const { data: smtpSettings, refetch: refetchSmtp } = useQuery({
    queryKey: ['smtp-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'smtp')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const getPaymentIcon = (name: string) => {
    switch (name) {
      case 'razorpay': return <span className="text-2xl">🔷</span>;
      case 'paypal': return <span className="text-2xl">💳</span>;
      case 'upi': return <span className="text-2xl">📱</span>;
      default: return <CreditCard className="h-6 w-6" />;
    }
  };

  const getPaymentColor = (name: string) => {
    switch (name) {
      case 'razorpay': return 'bg-blue-500';
      case 'paypal': return 'bg-indigo-500';
      case 'upi': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getPaymentTitle = (name: string) => {
    switch (name) {
      case 'razorpay': return 'Razorpay';
      case 'paypal': return 'PayPal';
      case 'upi': return 'UPI (India)';
      default: return name;
    }
  };

  const handleConfigure = (integration: IntegrationSetting) => {
    setSelectedIntegration(integration);
    setConfigOpen(true);
  };

  const handleViewLogs = (integrationName?: string) => {
    setSelectedLogsIntegration(integrationName);
    setLogsOpen(true);
  };

  const handleSaveIntegration = (data: Partial<IntegrationSetting>) => {
    if (selectedIntegration) {
      updateIntegration.mutate({ id: selectedIntegration.id, ...data });
      setConfigOpen(false);
    }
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Settings className="h-6 w-6" />
              Integration Settings
            </h1>
            <p className="text-muted-foreground">
              Configure and manage all external integrations
            </p>
          </div>
        </div>

        <Tabs defaultValue="payments" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="payments" className="gap-2">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">Payments</span>
            </TabsTrigger>
            <TabsTrigger value="email" className="gap-2">
              <Mail className="h-4 w-4" />
              <span className="hidden sm:inline">Email</span>
            </TabsTrigger>
            <TabsTrigger value="accounting" className="gap-2">
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Zoho Books</span>
            </TabsTrigger>
            <TabsTrigger value="logs" className="gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">All Logs</span>
            </TabsTrigger>
          </TabsList>

          {/* Payment Gateways */}
          <TabsContent value="payments" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {paymentIntegrations.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  icon={getPaymentIcon(integration.integration_name)}
                  color={getPaymentColor(integration.integration_name)}
                  title={getPaymentTitle(integration.integration_name)}
                  description="Payment gateway for processing transactions"
                  onConfigure={() => handleConfigure(integration)}
                  onTest={() => testConnection.mutate(integration)}
                  onSync={() => syncNow.mutate(integration)}
                  onDisconnect={() => disconnect.mutate(integration)}
                  onViewLogs={() => handleViewLogs(integration.integration_name)}
                  isTestingConnection={testConnection.isPending}
                  isSyncing={syncNow.isPending}
                />
              ))}
            </div>
          </TabsContent>

          {/* Email Providers */}
          <TabsContent value="email" className="space-y-4">
            {/* SMTP Configuration Card */}
            <Card className="border-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-purple-500 flex items-center justify-center">
                      <Server className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        SMTP Server
                        {smtpSettings?.is_enabled && (
                          <Badge variant="default" className="bg-green-500">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Active
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription>
                        Configure custom SMTP server for sending emails
                      </CardDescription>
                    </div>
                  </div>
                  <Button onClick={() => setSmtpConfigOpen(true)}>
                    Configure
                  </Button>
                </div>
              </CardHeader>
              {smtpSettings?.smtp_host && (
                <CardContent className="pt-0">
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium">Host:</span> {smtpSettings.smtp_host}:{smtpSettings.smtp_port} • 
                    <span className="font-medium ml-2">From:</span> {smtpSettings.from_email}
                  </div>
                </CardContent>
              )}
            </Card>

            {/* IMAP / POP3 Card */}
            <Card className="border-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center">
                      <Inbox className="h-6 w-6 text-accent-foreground" />
                    </div>
                    <div>
                      <CardTitle>IMAP / POP3</CardTitle>
                      <CardDescription>Fetch incoming emails into the CRM</CardDescription>
                    </div>
                  </div>
                  <Button onClick={() => setImapPopConfigOpen(true)}>Configure</Button>
                </div>
              </CardHeader>
            </Card>

            {/* Office 365 Card */}
            <Card className="border-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Cloud className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Office 365 / Exchange Online</CardTitle>
                      <CardDescription>Microsoft Graph API for email, calendar & contacts</CardDescription>
                    </div>
                  </div>
                  <Button onClick={() => setO365ConfigOpen(true)}>Configure</Button>
                </div>
              </CardHeader>
            </Card>

            {/* General Email Settings Card */}
            <Card className="border-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                      <Settings2 className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div>
                      <CardTitle>General Email Settings</CardTitle>
                      <CardDescription>Routing, tracking, limits & compliance</CardDescription>
                    </div>
                  </div>
                  <Button variant="outline" onClick={() => setGeneralEmailConfigOpen(true)}>Configure</Button>
                </div>
              </CardHeader>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              {emailIntegrations.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  icon={
                    integration.integration_name === 'gmail' 
                      ? <span className="text-2xl">📧</span>
                      : <span className="text-2xl">📬</span>
                  }
                  color={integration.integration_name === 'gmail' ? 'bg-red-500' : 'bg-blue-500'}
                  title={integration.integration_name === 'gmail' ? 'Gmail' : 'Outlook'}
                  description={`Send emails via ${integration.integration_name === 'gmail' ? 'Google' : 'Microsoft'}`}
                  onConfigure={() => handleConfigure(integration)}
                  onTest={() => testConnection.mutate(integration)}
                  onSync={() => syncNow.mutate(integration)}
                  onDisconnect={() => disconnect.mutate(integration)}
                  onViewLogs={() => handleViewLogs(integration.integration_name)}
                  isTestingConnection={testConnection.isPending}
                  isSyncing={syncNow.isPending}
                />
              ))}
            </div>
          </TabsContent>

          {/* Accounting - Zoho Books */}
          <TabsContent value="accounting" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {accountingIntegrations.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  icon={<span className="text-2xl">📚</span>}
                  color="bg-orange-500"
                  title="Zoho Books"
                  description="Sync invoices and payments with Zoho Books"
                  onConfigure={() => handleConfigure(integration)}
                  onTest={() => testConnection.mutate(integration)}
                  onSync={() => syncNow.mutate(integration)}
                  onDisconnect={() => disconnect.mutate(integration)}
                  onViewLogs={() => handleViewLogs(integration.integration_name)}
                  isTestingConnection={testConnection.isPending}
                  isSyncing={syncNow.isPending}
                />
              ))}
            </div>
          </TabsContent>

          {/* All Logs */}
          <TabsContent value="logs">
            <SyncLogsDialog
              open={true}
              onOpenChange={() => {}}
              logs={syncLogs}
              onRetry={(log) => retrySyncLog.mutate(log)}
              onRefresh={() => refetchLogs()}
              isLoading={logsLoading}
            />
          </TabsContent>
        </Tabs>

        {/* SMTP Config Dialog */}
        <SmtpConfig
          open={smtpConfigOpen}
          onOpenChange={setSmtpConfigOpen}
          onSave={() => refetchSmtp()}
        />

        {/* IMAP/POP3 Config Dialog */}
        <ImapPopConfig
          open={imapPopConfigOpen}
          onOpenChange={setImapPopConfigOpen}
          onSave={() => {}}
        />

        {/* Office 365 Config Dialog */}
        <Office365Config
          open={o365ConfigOpen}
          onOpenChange={setO365ConfigOpen}
          onSave={() => {}}
        />

        {/* General Email Config Dialog */}
        <EmailGeneralConfig
          open={generalEmailConfigOpen}
          onOpenChange={setGeneralEmailConfigOpen}
          onSave={() => {}}
        />

        {selectedIntegration?.provider_type === 'payment' && (
          <PaymentGatewayConfig
            open={configOpen}
            onOpenChange={setConfigOpen}
            integration={selectedIntegration}
            onSave={handleSaveIntegration}
            isSaving={updateIntegration.isPending}
          />
        )}

        {selectedIntegration?.provider_type === 'email' && (
          <EmailProviderConfig
            open={configOpen}
            onOpenChange={setConfigOpen}
            integration={selectedIntegration}
            onSave={handleSaveIntegration}
            isSaving={updateIntegration.isPending}
          />
        )}

        {selectedIntegration?.provider_type === 'accounting' && (
          <ZohoBooksConfig
            open={configOpen}
            onOpenChange={setConfigOpen}
            integration={selectedIntegration}
            onSave={handleSaveIntegration}
            isSaving={updateIntegration.isPending}
          />
        )}

        {/* Logs Dialog for individual integrations */}
        <SyncLogsDialog
          open={logsOpen}
          onOpenChange={setLogsOpen}
          logs={syncLogs}
          integrationName={selectedLogsIntegration}
          onRetry={(log) => retrySyncLog.mutate(log)}
          onRefresh={() => refetchLogs()}
          isLoading={logsLoading}
        />
      </div>
    </MainLayout>
  );
};

export default Integrations;
