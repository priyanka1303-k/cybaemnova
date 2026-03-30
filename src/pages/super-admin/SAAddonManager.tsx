import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Package, Search, Building2, RefreshCw, Check, X, Puzzle, Plus,
  ToggleRight, Shield, ChevronDown, ChevronUp, Loader2, Edit, Trash2, Eye
} from 'lucide-react';

interface AddonMaster {
  id: string;
  addon_key: string;
  addon_name: string;
  description: string | null;
  category: string;
  price_per_user: number;
  currency: string;
  module_keys: string[];
  sidebar_groups: string[];
  features: { label: string; included: boolean }[];
  trial_included: boolean;
  is_active: boolean;
  display_order: number;
  icon: string | null;
}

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

const EMPTY_ADDON: Partial<AddonMaster> = {
  addon_key: '',
  addon_name: '',
  description: '',
  category: 'department',
  price_per_user: 0,
  currency: 'INR',
  module_keys: [],
  sidebar_groups: [],
  features: [],
  trial_included: false,
  is_active: true,
  display_order: 0,
};

const SAAddonManager: React.FC = () => {
  const { toast } = useToast();
  const [addons, setAddons] = useState<AddonMaster[]>([]);
  const [tenants, setTenants] = useState<TenantInfo[]>([]);
  const [tenantAddons, setTenantAddons] = useState<TenantAddonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [processing, setProcessing] = useState<string | null>(null);
  const [expandedTenant, setExpandedTenant] = useState<string | null>(null);

  // Create/Edit addon dialog
  const [addonDialog, setAddonDialog] = useState<{ mode: 'create' | 'edit'; addon: Partial<AddonMaster> } | null>(null);
  const [addonSaving, setAddonSaving] = useState(false);
  const [newFeatureLabel, setNewFeatureLabel] = useState('');
  const [moduleKeysInput, setModuleKeysInput] = useState('');
  const [sidebarGroupsInput, setSidebarGroupsInput] = useState('');

  // Bulk dialog
  const [bulkDialog, setBulkDialog] = useState<{ addon: AddonMaster; enable: boolean } | null>(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [aRes, tRes, taRes] = await Promise.all([
      supabase.from('addons_master').select('*').order('display_order'),
      supabase.from('tenants').select('id, name, slug, plan, status').order('name'),
      supabase.from('tenant_addons').select('*'),
    ]);
    setAddons((aRes.data || []) as unknown as AddonMaster[]);
    setTenants((tRes.data || []) as unknown as TenantInfo[]);
    setTenantAddons((taRes.data || []) as unknown as TenantAddonRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const isAddonEnabled = (tenantId: string, addonKey: string) => {
    const row = tenantAddons.find(a => a.tenant_id === tenantId && a.addon_key === addonKey);
    return row?.is_enabled ?? false;
  };

  const toggleAddon = async (tenant: TenantInfo, addonKey: string, enable: boolean) => {
    const key = `${tenant.id}-${addonKey}`;
    setProcessing(key);
    try {
      const def = addons.find(a => a.addon_key === addonKey);
      if (!def) throw new Error('Addon not found');
      const existing = tenantAddons.find(a => a.tenant_id === tenant.id && a.addon_key === addonKey);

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
            price_per_user: def.price_per_user,
            trial_included: def.trial_included,
            enabled_at: enable ? new Date().toISOString() : null,
          } as any);
      }

      toast({ title: `${def.addon_name} ${enable ? 'enabled' : 'disabled'} for ${tenant.name}` });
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
    for (const tenant of filteredTenants) {
      if (isAddonEnabled(tenant.id, addon.addon_key) === enable) continue;
      try {
        const existing = tenantAddons.find(a => a.tenant_id === tenant.id && a.addon_key === addon.addon_key);
        if (existing) {
          await supabase.from('tenant_addons').update({
            is_enabled: enable,
            enabled_at: enable ? new Date().toISOString() : existing.enabled_at,
            disabled_at: enable ? null : new Date().toISOString(),
          } as any).eq('tenant_id', tenant.id).eq('addon_key', addon.addon_key);
        } else {
          await supabase.from('tenant_addons').insert({
            tenant_id: tenant.id, addon_key: addon.addon_key, is_enabled: enable,
            price_per_user: addon.price_per_user, trial_included: addon.trial_included,
            enabled_at: enable ? new Date().toISOString() : null,
          } as any);
        }
        success++;
      } catch { /* skip */ }
    }
    toast({ title: `Bulk ${enable ? 'enable' : 'disable'} complete`, description: `${success} tenants updated` });
    setBulkDialog(null);
    setBulkProcessing(false);
    await fetchData();
  };

  // Addon CRUD
  const openCreateAddon = () => {
    setAddonDialog({ mode: 'create', addon: { ...EMPTY_ADDON, display_order: addons.length + 1 } });
    setModuleKeysInput('');
    setSidebarGroupsInput('');
    setNewFeatureLabel('');
  };

  const openEditAddon = (addon: AddonMaster) => {
    setAddonDialog({ mode: 'edit', addon: { ...addon } });
    setModuleKeysInput(addon.module_keys.join(', '));
    setSidebarGroupsInput(addon.sidebar_groups.join(', '));
    setNewFeatureLabel('');
  };

  const handleSaveAddon = async () => {
    if (!addonDialog) return;
    const { mode, addon } = addonDialog;
    if (!addon.addon_key || !addon.addon_name) {
      toast({ title: 'Addon key and name are required', variant: 'destructive' });
      return;
    }
    setAddonSaving(true);
    try {
      const payload = {
        addon_key: addon.addon_key,
        addon_name: addon.addon_name,
        description: addon.description || null,
        category: addon.category || 'department',
        price_per_user: addon.price_per_user || 0,
        currency: addon.currency || 'INR',
        module_keys: moduleKeysInput.split(',').map(s => s.trim()).filter(Boolean),
        sidebar_groups: sidebarGroupsInput.split(',').map(s => s.trim()).filter(Boolean),
        features: addon.features || [],
        trial_included: addon.trial_included || false,
        is_active: addon.is_active !== false,
        display_order: addon.display_order || 0,
        icon: addon.icon || null,
        updated_at: new Date().toISOString(),
      };

      if (mode === 'create') {
        const { error } = await supabase.from('addons_master').insert(payload as any);
        if (error) throw error;
        toast({ title: 'Addon created', description: payload.addon_name });
      } else {
        const { error } = await supabase.from('addons_master').update(payload as any).eq('id', addon.id!);
        if (error) throw error;
        toast({ title: 'Addon updated', description: payload.addon_name });
      }
      setAddonDialog(null);
      await fetchData();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setAddonSaving(false);
  };

  const handleDeleteAddon = async (addon: AddonMaster) => {
    if (!confirm(`Delete "${addon.addon_name}"? This cannot be undone.`)) return;
    try {
      await supabase.from('addons_master').update({ is_active: false, updated_at: new Date().toISOString() } as any).eq('id', addon.id);
      toast({ title: 'Addon deactivated', description: addon.addon_name });
      await fetchData();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const addFeature = () => {
    if (!newFeatureLabel.trim() || !addonDialog) return;
    const updated = { ...addonDialog.addon, features: [...(addonDialog.addon.features || []), { label: newFeatureLabel.trim(), included: true }] };
    setAddonDialog({ ...addonDialog, addon: updated });
    setNewFeatureLabel('');
  };

  const removeFeature = (idx: number) => {
    if (!addonDialog) return;
    const features = [...(addonDialog.addon.features || [])];
    features.splice(idx, 1);
    setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, features } });
  };

  const filteredTenants = tenants.filter(t => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase()) && !t.slug.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter === 'active') return t.status === 'active';
    if (statusFilter === 'trial') return t.status === 'trial';
    if (statusFilter === 'suspended') return t.status === 'suspended' || t.status === 'locked';
    return true;
  });

  const getEnabledCount = (addonKey: string) =>
    tenantAddons.filter(a => a.addon_key === addonKey && a.is_enabled).length;

  const categoryLabel = (cat: string) => {
    const map: Record<string, string> = { department: 'Department', intelligence: 'Intelligence', integration: 'Integration', security: 'Security' };
    return map[cat] || cat;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Package className="h-6 w-6" /> Addon Manager
            </h1>
            <p className="text-muted-foreground text-sm">
              Create, edit, and assign add-on features to tenants. Changes take effect immediately.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button size="sm" onClick={openCreateAddon}>
              <Plus className="h-4 w-4 mr-2" /> Create Addon
            </Button>
          </div>
        </div>

        <Tabs defaultValue="addons" className="space-y-4">
          <TabsList>
            <TabsTrigger value="addons"><Puzzle className="h-3.5 w-3.5 mr-1.5" /> Addon Catalog</TabsTrigger>
            <TabsTrigger value="tenants"><Building2 className="h-3.5 w-3.5 mr-1.5" /> Tenant Assignment</TabsTrigger>
          </TabsList>

          {/* ADDON CATALOG TAB */}
          <TabsContent value="addons" className="space-y-4">
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Addon</TableHead>
                      <TableHead className="text-center">Category</TableHead>
                      <TableHead className="text-center">Price/User</TableHead>
                      <TableHead className="text-center">Module Keys</TableHead>
                      <TableHead className="text-center">Trial</TableHead>
                      <TableHead className="text-center">Active Tenants</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                    ) : addons.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No addons configured</TableCell></TableRow>
                    ) : addons.map(addon => (
                      <TableRow key={addon.id}>
                        <TableCell>
                          <p className="font-medium">{addon.addon_name}</p>
                          <p className="text-xs text-muted-foreground">{addon.addon_key}</p>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-xs">{categoryLabel(addon.category)}</Badge>
                        </TableCell>
                        <TableCell className="text-center font-medium">
                          ₹{addon.price_per_user}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex flex-wrap gap-1 justify-center">
                            {addon.module_keys.slice(0, 3).map(k => (
                              <Badge key={k} variant="secondary" className="text-[10px]">{k}</Badge>
                            ))}
                            {addon.module_keys.length > 3 && (
                              <Badge variant="secondary" className="text-[10px]">+{addon.module_keys.length - 3}</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {addon.trial_included ? <Check className="h-4 w-4 text-primary mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />}
                        </TableCell>
                        <TableCell className="text-center font-bold text-primary">{getEnabledCount(addon.addon_key)}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={addon.is_active ? 'default' : 'destructive'} className="text-[10px]">
                            {addon.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 justify-center">
                            <Button variant="ghost" size="sm" onClick={() => openEditAddon(addon)} title="Edit">
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteAddon(addon)} title="Deactivate">
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Per-Addon tenant view */}
            <h3 className="text-lg font-semibold">Tenant Distribution</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addons.filter(a => a.is_active).map(addon => (
                <Card key={addon.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Puzzle className="h-4 w-4 text-primary" /> {addon.addon_name}
                      </CardTitle>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-[10px]">{getEnabledCount(addon.addon_key)} tenants</Badge>
                        <Button variant="outline" size="sm" className="h-6 text-[10px]" onClick={() => setBulkDialog({ addon, enable: true })}>
                          Enable All
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-1.5">
                      {tenants.map(t => {
                        const enabled = isAddonEnabled(t.id, addon.addon_key);
                        const isToggling = processing === `${t.id}-${addon.addon_key}`;
                        return (
                          <Badge
                            key={t.id}
                            variant={enabled ? 'default' : 'outline'}
                            className={`cursor-pointer text-[10px] transition-all ${isToggling ? 'opacity-50' : 'hover:scale-105'}`}
                            onClick={() => !isToggling && toggleAddon(t, addon.addon_key, !enabled)}
                          >
                            {isToggling ? <Loader2 className="h-2.5 w-2.5 animate-spin mr-0.5" /> : enabled ? <Check className="h-2.5 w-2.5 mr-0.5" /> : null}
                            {t.name}
                          </Badge>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TENANT ASSIGNMENT TAB */}
          <TabsContent value="tenants" className="space-y-4">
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
                      <TableHead className="text-center">Expand</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                    ) : filteredTenants.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No tenants found</TableCell></TableRow>
                    ) : filteredTenants.map(t => {
                      const enabledCount = addons.filter(a => a.is_active && isAddonEnabled(t.id, a.addon_key)).length;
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
                              <span className="font-bold text-primary">{enabledCount}</span>
                              <span className="text-muted-foreground text-xs"> / {addons.filter(a => a.is_active).length}</span>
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
                                  {addons.filter(a => a.is_active).map(addon => {
                                    const enabled = isAddonEnabled(t.id, addon.addon_key);
                                    const isToggling = processing === `${t.id}-${addon.addon_key}`;
                                    return (
                                      <div key={addon.id} className="flex items-center justify-between p-3 rounded-lg border bg-background">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium truncate">{addon.addon_name}</p>
                                            <Badge variant="outline" className="text-[10px] shrink-0">{categoryLabel(addon.category)}</Badge>
                                          </div>
                                          <p className="text-xs text-muted-foreground mt-0.5">₹{addon.price_per_user}/user/mo</p>
                                        </div>
                                        <div className="flex items-center gap-2 ml-2">
                                          {isToggling ? (
                                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                          ) : (
                                            <Switch checked={enabled} onCheckedChange={(val) => toggleAddon(t, addon.addon_key, val)} />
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
        </Tabs>

        {/* Create/Edit Addon Dialog */}
        <Dialog open={!!addonDialog} onOpenChange={() => setAddonDialog(null)}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                {addonDialog?.mode === 'create' ? 'Create New Addon' : 'Edit Addon'}
              </DialogTitle>
              <DialogDescription>
                {addonDialog?.mode === 'create'
                  ? 'Define a new add-on feature that can be assigned to tenants.'
                  : 'Update the add-on configuration.'}
              </DialogDescription>
            </DialogHeader>

            {addonDialog && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Addon Key *</Label>
                    <Input
                      value={addonDialog.addon.addon_key || ''}
                      onChange={e => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, addon_key: e.target.value } })}
                      placeholder="e.g. sales, hr_people"
                      disabled={addonDialog.mode === 'edit'}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Addon Name *</Label>
                    <Input
                      value={addonDialog.addon.addon_name || ''}
                      onChange={e => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, addon_name: e.target.value } })}
                      placeholder="e.g. Sales, HR & People"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs">Description</Label>
                  <Textarea
                    value={addonDialog.addon.description || ''}
                    onChange={e => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, description: e.target.value } })}
                    rows={2}
                    placeholder="Brief description of what this addon includes"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Category</Label>
                    <Select
                      value={addonDialog.addon.category || 'department'}
                      onValueChange={v => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, category: v } })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="department">Department</SelectItem>
                        <SelectItem value="intelligence">Intelligence</SelectItem>
                        <SelectItem value="integration">Integration</SelectItem>
                        <SelectItem value="security">Security</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Price per User (₹)</Label>
                    <Input
                      type="number"
                      value={addonDialog.addon.price_per_user || 0}
                      onChange={e => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, price_per_user: Number(e.target.value) } })}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Display Order</Label>
                    <Input
                      type="number"
                      value={addonDialog.addon.display_order || 0}
                      onChange={e => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, display_order: Number(e.target.value) } })}
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs">Module Keys (comma-separated)</Label>
                  <Input
                    value={moduleKeysInput}
                    onChange={e => setModuleKeysInput(e.target.value)}
                    placeholder="e.g. leads, deals, quotations"
                  />
                </div>

                <div>
                  <Label className="text-xs">Sidebar Groups (comma-separated)</Label>
                  <Input
                    value={sidebarGroupsInput}
                    onChange={e => setSidebarGroupsInput(e.target.value)}
                    placeholder="e.g. Sales, Delivery"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={addonDialog.addon.trial_included || false}
                      onCheckedChange={v => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, trial_included: v } })}
                    />
                    <Label className="text-xs">Included in Trial</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={addonDialog.addon.is_active !== false}
                      onCheckedChange={v => setAddonDialog({ ...addonDialog, addon: { ...addonDialog.addon, is_active: v } })}
                    />
                    <Label className="text-xs">Active</Label>
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="text-xs font-semibold">Features</Label>
                  <div className="space-y-1.5 mt-2">
                    {(addonDialog.addon.features || []).map((f, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs">
                        <Check className="h-3 w-3 text-primary shrink-0" />
                        <span className="flex-1">{f.label}</span>
                        <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => removeFeature(idx)}>
                          <X className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Input
                      value={newFeatureLabel}
                      onChange={e => setNewFeatureLabel(e.target.value)}
                      placeholder="Add feature label"
                      className="text-xs"
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                    />
                    <Button variant="outline" size="sm" onClick={addFeature} disabled={!newFeatureLabel.trim()}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setAddonDialog(null)} disabled={addonSaving}>Cancel</Button>
              <Button onClick={handleSaveAddon} disabled={addonSaving}>
                {addonSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {addonDialog?.mode === 'create' ? 'Create Addon' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Toggle Dialog */}
        <Dialog open={!!bulkDialog} onOpenChange={() => setBulkDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Bulk {bulkDialog?.enable ? 'Enable' : 'Disable'}: {bulkDialog?.addon.addon_name}
              </DialogTitle>
              <DialogDescription>
                This will {bulkDialog?.enable ? 'enable' : 'disable'} for all {filteredTenants.length} visible tenants.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkDialog(null)} disabled={bulkProcessing}>Cancel</Button>
              <Button onClick={handleBulkToggle} disabled={bulkProcessing} variant={bulkDialog?.enable ? 'default' : 'destructive'}>
                {bulkProcessing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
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
