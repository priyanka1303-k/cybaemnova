import { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Search, Plug, BarChart3, CheckCircle2, AlertCircle, Clock, Zap, FileText
} from 'lucide-react';
import {
  useIntegrationMaster,
  useTenantIntegrations,
  useIntegrationActions,
  CATEGORY_LABELS,
  CATEGORY_ICONS,
  TenantIntegration,
} from '@/hooks/useIntegrationCenter';
import IntegrationMarketplaceCard from '@/components/integrations/IntegrationMarketplaceCard';
import IntegrationLogsDialog from '@/components/integrations/IntegrationLogsDialog';
import SmtpTestDialog from '@/components/integrations/SmtpTestDialog';
import { useNavigate } from 'react-router-dom';

// Plan gating: determine what plan the current tenant has
// For now default to growth – real plan check would come from subscription table
const CURRENT_PLAN: 'starter' | 'growth' | 'enterprise' = 'growth';
const PLAN_ORDER: Record<string, number> = { starter: 1, growth: 2, enterprise: 3 };

const IntegrationCenter = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [logsOpen, setLogsOpen] = useState(false);
  const [selectedIntegrationId, setSelectedIntegrationId] = useState<string | undefined>();
  const [selectedIntegrationName, setSelectedIntegrationName] = useState<string | undefined>();
  const [smtpTestOpen, setSmtpTestOpen] = useState(false);
  const [smtpTestIntegration, setSmtpTestIntegration] = useState<TenantIntegration | undefined>();

  const { data: masterList = [], isLoading: masterLoading } = useIntegrationMaster();
  const { data: tenantIntegrations = [], isLoading: tenantLoading } = useTenantIntegrations();
  const { connectIntegration, disconnectIntegration, toggleIntegration, syncNow } = useIntegrationActions();

  // Build lookup map for quick access
  const tenantMap = useMemo(() => {
    const map = new Map<string, TenantIntegration>();
    tenantIntegrations.forEach((ti) => map.set(ti.integration_id, ti));
    return map;
  }, [tenantIntegrations]);

  // Filter by search + category
  const filtered = useMemo(() => {
    return masterList.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase());
      const matchCat = activeCategory === 'all' || m.category === activeCategory;
      return matchSearch && matchCat;
    });
  }, [masterList, search, activeCategory]);

  // Stats
  const connectedCount = tenantIntegrations.filter((ti) => ti.connection_status === 'connected').length;
  const errorCount = tenantIntegrations.filter((ti) => ti.connection_status === 'error').length;
  const activeCount = tenantIntegrations.filter((ti) => ti.is_enabled).length;

  const isPlanAllowed = (requiredPlan: string) => {
    return PLAN_ORDER[CURRENT_PLAN] >= PLAN_ORDER[requiredPlan];
  };

  const categories = ['all', ...Array.from(new Set(masterList.map((m) => m.category)))];

  const handleViewLogs = (integrationId?: string, integrationName?: string) => {
    setSelectedIntegrationId(integrationId);
    setSelectedIntegrationName(integrationName);
    setLogsOpen(true);
  };

  const handleSmtpTest = (ti: TenantIntegration) => {
    setSmtpTestIntegration(ti);
    setSmtpTestOpen(true);
  };

  if (masterLoading || tenantLoading) {
    return (
      <MainLayout allowedRoles={['admin', 'super_admin']}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout allowedRoles={['admin', 'super_admin']}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Plug className="h-6 w-6 text-primary" />
              Integration Center
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Connect your CRM to billing, communication, marketing, storage, AI, and analytics platforms.
            </p>
          </div>
          <Button variant="outline" onClick={() => handleViewLogs()}>
            <FileText className="h-4 w-4 mr-2" />
            All Logs
          </Button>
        </div>

        {/* KPI Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{connectedCount}</p>
                <p className="text-xs text-muted-foreground">Connected</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeCount}</p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{errorCount}</p>
                <p className="text-xs text-muted-foreground">Errors</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{masterList.length}</p>
                <p className="text-xs text-muted-foreground">Available</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search integrations…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Badge
                key={cat}
                variant={activeCategory === cat ? 'default' : 'outline'}
                className="cursor-pointer capitalize hover:bg-primary/10 transition-colors"
                onClick={() => setActiveCategory(cat)}
              >
                {cat === 'all' ? '🔌 All' : `${CATEGORY_ICONS[cat] || ''} ${CATEGORY_LABELS[cat] || cat}`}
              </Badge>
            ))}
          </div>
        </div>

        {/* Tabs: Marketplace | Connected | Logs */}
        <Tabs defaultValue="marketplace" className="space-y-4">
          <TabsList>
            <TabsTrigger value="marketplace">
              <Plug className="h-4 w-4 mr-1.5" />
              Marketplace ({filtered.length})
            </TabsTrigger>
            <TabsTrigger value="connected">
              <CheckCircle2 className="h-4 w-4 mr-1.5" />
              Connected ({connectedCount})
            </TabsTrigger>
          </TabsList>

          {/* Marketplace Tab */}
          <TabsContent value="marketplace" className="space-y-6">
            {Array.from(new Set(filtered.map((i) => i.category))).map((category) => {
              const items = filtered.filter((i) => i.category === category);
              return (
                <div key={category}>
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <span>{CATEGORY_ICONS[category]}</span>
                    {CATEGORY_LABELS[category] || category}
                    <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((integration) => (
                      <IntegrationMarketplaceCard
                        key={integration.id}
                        integration={integration}
                        tenantIntegration={tenantMap.get(integration.id)}
                        isPlanAllowed={isPlanAllowed(integration.required_plan)}
                        onConnect={(credentials, syncFrequency) =>
                          connectIntegration.mutate({ integrationId: integration.id, credentials, syncFrequency })
                        }
                        onDisconnect={(id) => disconnectIntegration.mutate(id)}
                        onToggle={(id, enabled) => toggleIntegration.mutate({ id, is_enabled: enabled })}
                        onSync={(ti) => syncNow.mutate(ti)}
                        onViewLogs={() => handleViewLogs(integration.id, integration.name)}
                        onSmtpTest={handleSmtpTest}
                        isConnecting={connectIntegration.isPending}
                        isSyncing={syncNow.isPending}
                        onUpgrade={() => navigate('/billing')}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Search className="h-10 w-10 mb-3 opacity-30" />
                <p className="font-medium">No integrations found</p>
                <p className="text-sm">Try a different search term or category</p>
              </div>
            )}
          </TabsContent>

          {/* Connected Tab */}
          <TabsContent value="connected" className="space-y-4">
            {tenantIntegrations.filter((ti) => ti.connection_status !== 'disconnected').length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground border-2 border-dashed rounded-xl">
                <Plug className="h-10 w-10 mb-3 opacity-30" />
                <p className="font-medium">No integrations connected yet</p>
                <p className="text-sm">Go to the Marketplace tab to connect your first integration</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tenantIntegrations
                  .filter((ti) => ti.connection_status !== 'disconnected' && ti.integration)
                  .map((ti) => (
                    <IntegrationMarketplaceCard
                      key={ti.id}
                      integration={ti.integration!}
                      tenantIntegration={ti}
                      isPlanAllowed={true}
                      onConnect={(credentials, syncFrequency) =>
                        connectIntegration.mutate({ integrationId: ti.integration_id, credentials, syncFrequency })
                      }
                      onDisconnect={(id) => disconnectIntegration.mutate(id)}
                      onToggle={(id, enabled) => toggleIntegration.mutate({ id, is_enabled: enabled })}
                      onSync={(t) => syncNow.mutate(t)}
                      onViewLogs={() => handleViewLogs(ti.integration_id, ti.integration?.name)}
                      onSmtpTest={handleSmtpTest}
                      isConnecting={connectIntegration.isPending}
                      isSyncing={syncNow.isPending}
                      onUpgrade={() => navigate('/billing')}
                    />
                  ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Plan Info Bar */}
        <Card className="bg-muted/40 border-dashed">
          <CardContent className="p-4 flex flex-wrap items-center gap-4 justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Current plan: <Badge variant="outline" className="capitalize ml-1">{CURRENT_PLAN}</Badge>
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Starter: 3 integrations · Growth: 10 · Enterprise: Unlimited</span>
              <Button variant="outline" size="sm" onClick={() => navigate('/billing')}>Upgrade Plan</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Logs Dialog */}
      <IntegrationLogsDialog
        open={logsOpen}
        onOpenChange={setLogsOpen}
        integrationId={selectedIntegrationId}
        integrationName={selectedIntegrationName}
      />

      {/* SMTP Test Dialog */}
      <SmtpTestDialog
        open={smtpTestOpen}
        onOpenChange={setSmtpTestOpen}
        tenantIntegration={smtpTestIntegration}
      />
    </MainLayout>
  );
};

export default IntegrationCenter;
