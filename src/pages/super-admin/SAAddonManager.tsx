import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ADDON_DEFINITIONS, AddonDefinition } from '@/lib/addonDefinitions';
import {
  Package, Search, Building2, RefreshCw, Check, X, Puzzle,
  ToggleRight, Shield, ChevronDown, ChevronUp, Loader2
} from 'lucide-react';

interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
}

interface TenantAddonRow {
  id: string;
  tenant_id: string;
  addon_key: string;
  is_enabled: boolean;
  price_per_user: number;
  trial_included: boolean;
  enabled_at: string | null;
  disabled_at: string | null;
}

const SAAddonManager: React.FC = () => {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<TenantInfo[]>([]);
  const [allAddons, setAllAddons] = useState<TenantAddonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [processing, setProcessing] = useState<string | null>(null);
  const [expandedTenant, setExpandedTenant] = useState<string | null>(null);
  const [bulkDialog, setBulkDialog] = useState<{ addon: AddonDefinition; enable: boolean } | null>(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [tRes, aRes] = await Promise.all([
      supabase.from('tenants').select('id, name, slug, plan, status').order('name'),
      supabase.from('tenant_addons').select('*'),
    ]);
    setTenants((tRes.data || []) as unknown as TenantInfo[]);
    setAllAddons((aRes.data || []) as unknown as TenantAddonRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getAddonForTenant = (tenantId: string, addonKey: string) =>
    allAddons.find(a => a.tenant_id === tenantId && a.addon_key === addonKey);

  const isAddonEnabled = (tenantId: string, addonKey: string) => {
    const row = getAddonForTenant(tenantId, addonKey);
    return row?.is_enabled ?? false;
  };

  const toggleAddon = async (tenant: TenantInfo, addonKey: string, enable: boolean) => {
    const key = `${tenant.id}-${addonKey}`;
    setProcessing(key);
    try {
      const def = ADDON_DEFINITIONS.find(a => a.key === addonKey);
      if (!def) throw new Error('Addon not found');

      const existing = getAddonForTenant(tenant.id, addonKey);

      if (existing) {
        await supabase
          .from('tenant_addons')
          .update({
            is_enabled: enable,
            enabled_at: enable ? new Date().toISOString() : existing.enabled_at,
            disabled_at: enable ? null : new Date().toISOString(),
          } as any)
          .eq('tenant_id', tenant.id)
          .eq('addon_key', addonKey);
      } else {
        await supabase
          .from('tenant_addons')
          .insert({
            tenant_id: tenant.id,
            addon_key: addonKey,
            is_enabled: enable,
            price_per_user: def.pricePerUser,
            trial_included: def.trialIncluded,
            enabled_at: enable ? new Date().toISOString() : null,
          } as any);
      }

      toast({
        title: `${def.name} ${enable ? 'enabled' : 'disabled'}`,
        description: `For tenant: ${tenant.name}`,
      });
      await fetchData();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setProcessing(null);
  };

  const handleBulkToggle = async () => {
    if (!bulkDialog) return;
    setBulkProcessing(true);
    const { addon, enable } = bulkDialog;
    let success = 0;
    let failed = 0;

    for (const tenant of filteredTenants) {
      const current = isAddonEnabled(tenant.id, addon.key);
      if (current === enable) continue;
      try {
        const existing = getAddonForTenant(tenant.id, addon.key);
        if (existing) {
          await supabase
            .from('tenant_addons')
            .update({
              is_enabled: enable,
              enabled_at: enable ? new Date().toISOString() : existing.enabled_at,
              disabled_at: enable ? null : new Date().toISOString(),
            } as any)
            .eq('tenant_id', tenant.id)
            .eq('addon_key', addon.key);
        } else {
          await supabase
            .from('tenant_addons')
            .insert({
              tenant_id: tenant.id,
              addon_key: addon.key,
              is_enabled: enable,
              price_per_user: addon.pricePerUser,
              trial_included: addon.trialIncluded,
              enabled_at: enable ? new Date().toISOString() : null,
            } as any);
        }
        success++;
      } catch {
        failed++;
      }
    }

    toast({
      title: `Bulk ${enable ? 'enable' : 'disable'} complete`,
      description: `${success} tenants updated${failed > 0 ? `, ${failed} failed` : ''}`,
    });
    setBulkDialog(null);
    setBulkProcessing(false);
    await fetchData();
  };

  const filteredTenants = tenants.filter(t => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase()) && !t.slug.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter === 'active') return t.status === 'active';
    if (statusFilter === 'trial') return t.status === 'trial';
    if (statusFilter === 'suspended') return t.status === 'suspended' || t.status === 'locked';
    return true;
  });

  const getEnabledCount = (addonKey: string) =>
    allAddons.filter(a => a.addon_key === addonKey && a.is_enabled).length;

  const categoryLabel = (cat: string) => {
    const map: Record<string, string> = { department: 'Department', intelligence: 'Intelligence', integration: 'Integration', security: 'Security' };
    return map[cat] || cat;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="h-6 w-6" /> Addon Manager
          </h1>
          <p className="text-muted-foreground text-sm">
            Enable or disable addon features for each tenant. Changes take effect immediately.
          </p>
        </div>

        {/* Addon Overview Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {ADDON_DEFINITIONS.map(addon => (
            <Card key={addon.key} className="cursor-default">
              <CardContent className="pt-3 pb-2 px-3">
                <p className="text-xs font-medium truncate">{addon.name}</p>
                <div className="flex items-center justify-between mt-1">
                  <Badge variant="outline" className="text-[10px]">{categoryLabel(addon.category)}</Badge>
                  <span className="text-sm font-bold text-primary">{getEnabledCount(addon.key)}</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">₹{addon.pricePerUser}/user</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="per-tenant" className="space-y-4">
          <TabsList>
            <TabsTrigger value="per-tenant"><Building2 className="h-3.5 w-3.5 mr-1.5" /> Per Tenant</TabsTrigger>
            <TabsTrigger value="per-addon"><Puzzle className="h-3.5 w-3.5 mr-1.5" /> Per Addon</TabsTrigger>
          </TabsList>

          {/* Per Tenant View */}
          <TabsContent value="per-tenant" className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search tenants..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tenants</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            </div>

            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[220px]">Tenant</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Plan</TableHead>
                      <TableHead className="text-center">Active Addons</TableHead>
                      <TableHead className="text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                    ) : filteredTenants.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No tenants found</TableCell></TableRow>
                    ) : filteredTenants.map(t => {
                      const enabledAddons = ADDON_DEFINITIONS.filter(a => isAddonEnabled(t.id, a.key));
                      const isExpanded = expandedTenant === t.id;
                      return (
                        <React.Fragment key={t.id}>
                          <TableRow className="cursor-pointer hover:bg-muted/40" onClick={() => setExpandedTenant(isExpanded ? null : t.id)}>
                            <TableCell>
                              <p className="font-medium">{t.name}</p>
                              <p className="text-xs text-muted-foreground">{t.slug}</p>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant={t.status === 'active' ? 'default' : t.status === 'trial' ? 'outline' : 'destructive'}>
                                {t.status?.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="capitalize">{t.plan || 'starter'}</Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <span className="font-bold text-primary">{enabledAddons.length}</span>
                              <span className="text-muted-foreground text-xs"> / {ADDON_DEFINITIONS.length}</span>
                            </TableCell>
                            <TableCell className="text-center">
                              <Button variant="ghost" size="sm">
                                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </Button>
                            </TableCell>
                          </TableRow>
                          {isExpanded && (
                            <TableRow>
                              <TableCell colSpan={5} className="bg-muted/20 p-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {ADDON_DEFINITIONS.map(addon => {
                                    const enabled = isAddonEnabled(t.id, addon.key);
                                    const isToggling = processing === `${t.id}-${addon.key}`;
                                    return (
                                      <div key={addon.key} className="flex items-center justify-between p-3 rounded-lg border bg-background">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium truncate">{addon.name}</p>
                                            <Badge variant="outline" className="text-[10px] shrink-0">{categoryLabel(addon.category)}</Badge>
                                          </div>
                                          <p className="text-xs text-muted-foreground mt-0.5">₹{addon.pricePerUser}/user/mo</p>
                                        </div>
                                        <div className="flex items-center gap-2 ml-2">
                                          {isToggling ? (
                                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                          ) : (
                                            <Switch
                                              checked={enabled}
                                              onCheckedChange={(val) => toggleAddon(t, addon.key, val)}
                                            />
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Per Addon View */}
          <TabsContent value="per-addon" className="space-y-4">
            {ADDON_DEFINITIONS.map(addon => {
              const enabledTenants = tenants.filter(t => isAddonEnabled(t.id, addon.key));
              const disabledTenants = filteredTenants.filter(t => !isAddonEnabled(t.id, addon.key));
              return (
                <Card key={addon.key}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Puzzle className="h-4 w-4 text-primary" />
                          {addon.name}
                          <Badge variant="outline" className="text-[10px] ml-1">{categoryLabel(addon.category)}</Badge>
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">{addon.description}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {enabledTenants.length} enabled
                        </Badge>
                        <Button
                          variant="outline" size="sm"
                          onClick={() => setBulkDialog({ addon, enable: true })}
                        >
                          <ToggleRight className="h-3.5 w-3.5 mr-1" /> Enable All
                        </Button>
                        <Button
                          variant="outline" size="sm"
                          onClick={() => setBulkDialog({ addon, enable: false })}
                        >
                          <X className="h-3.5 w-3.5 mr-1" /> Disable All
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {tenants.map(t => {
                        const enabled = isAddonEnabled(t.id, addon.key);
                        const isToggling = processing === `${t.id}-${addon.key}`;
                        return (
                          <Badge
                            key={t.id}
                            variant={enabled ? 'default' : 'outline'}
                            className={`cursor-pointer transition-all text-xs ${isToggling ? 'opacity-50' : 'hover:scale-105'}`}
                            onClick={() => !isToggling && toggleAddon(t, addon.key, !enabled)}
                          >
                            {isToggling ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : enabled ? <Check className="h-3 w-3 mr-1" /> : null}
                            {t.name}
                          </Badge>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>
        </Tabs>

        {/* Bulk Toggle Dialog */}
        <Dialog open={!!bulkDialog} onOpenChange={() => setBulkDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Bulk {bulkDialog?.enable ? 'Enable' : 'Disable'}: {bulkDialog?.addon.name}
              </DialogTitle>
              <DialogDescription>
                This will {bulkDialog?.enable ? 'enable' : 'disable'} <strong>{bulkDialog?.addon.name}</strong> for
                all {filteredTenants.length} visible tenants. Tenants that already have this state will be skipped.
              </DialogDescription>
            </DialogHeader>
            <div className="py-2">
              <p className="text-sm text-muted-foreground">
                Affected tenants: <strong>{filteredTenants.filter(t => isAddonEnabled(t.id, bulkDialog?.addon.key || '') !== bulkDialog?.enable).length}</strong>
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkDialog(null)} disabled={bulkProcessing}>Cancel</Button>
              <Button
                onClick={handleBulkToggle}
                disabled={bulkProcessing}
                variant={bulkDialog?.enable ? 'default' : 'destructive'}
              >
                {bulkProcessing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                {bulkDialog?.enable ? 'Enable All' : 'Disable All'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SAAddonManager;
