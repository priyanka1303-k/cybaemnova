import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { ADDON_DEFINITIONS, CORE_PLAN, type AddonDefinition } from '@/lib/addonDefinitions';
import {
  Package, Building2, Settings2, DollarSign, Users, Check, X,
  TrendingUp, Megaphone, FolderKanban, ShoppingCart, Server, UserPlus, Timer, Brain,
  Zap, MessageSquare, Headphones, Shield, Plug,
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  department: Package,
  intelligence: Brain,
  integration: Plug,
  security: Shield,
};

const MODULE_ICONS: Record<string, React.ElementType> = {
  sales: TrendingUp,
  marketing: Megaphone,
  delivery: FolderKanban,
  purchase: ShoppingCart,
  it_assets: Server,
  hr_people: UserPlus,
  time_tracker: Timer,
  intelligence: Brain,
  automation_workflows: Zap,
  communication_suite: MessageSquare,
  support_itil: Headphones,
  security_enterprise: Shield,
  integrations_pack: Plug,
};

interface TenantInfo {
  id: string;
  company_name: string;
  status: string;
  plan: string;
}

interface TenantAddonRow {
  id: string;
  tenant_id: string;
  addon_key: string;
  is_enabled: boolean;
  price_per_user: number;
  trial_included: boolean;
}

const SAModuleManager: React.FC = () => {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<TenantInfo[]>([]);
  const [tenantAddons, setTenantAddons] = useState<TenantAddonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTenant, setSelectedTenant] = useState<string>('');
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTenantId, setAssignTenantId] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [{ data: t }, { data: a }] = await Promise.all([
      supabase.from('tenants').select('id, company_name, status, plan').order('company_name'),
      supabase.from('tenant_addons').select('id, tenant_id, addon_key, is_enabled, price_per_user, trial_included'),
    ]);
    setTenants((t as unknown as TenantInfo[]) || []);
    setTenantAddons((a as unknown as TenantAddonRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const toggleTenantAddon = async (tenantId: string, addonKey: string, enable: boolean) => {
    const existing = tenantAddons.find(a => a.tenant_id === tenantId && a.addon_key === addonKey);
    const def = ADDON_DEFINITIONS.find(a => a.key === addonKey);
    if (!def) return;

    if (existing) {
      await supabase.from('tenant_addons').update({
        is_enabled: enable,
        enabled_at: enable ? new Date().toISOString() : null,
        disabled_at: enable ? null : new Date().toISOString(),
      } as any).eq('id', existing.id);
    } else {
      await supabase.from('tenant_addons').insert({
        tenant_id: tenantId,
        addon_key: addonKey,
        is_enabled: enable,
        price_per_user: def.pricePerUser,
        trial_included: def.trialIncluded,
        enabled_at: enable ? new Date().toISOString() : null,
      } as any);
    }
    toast({ title: `${def.name} ${enable ? 'enabled' : 'disabled'}` });
    fetchData();
  };

  const bulkAssignModules = async (tenantId: string, addonKeys: string[]) => {
    for (const key of addonKeys) {
      await toggleTenantAddon(tenantId, key, true);
    }
    setAssignDialogOpen(false);
    toast({ title: `${addonKeys.length} modules assigned` });
  };

  const isAddonEnabled = (tenantId: string, addonKey: string) =>
    tenantAddons.some(a => a.tenant_id === tenantId && a.addon_key === addonKey && a.is_enabled);

  const getEnabledCount = (addonKey: string) =>
    tenantAddons.filter(a => a.addon_key === addonKey && a.is_enabled).length;

  const filteredTenants = selectedTenant
    ? tenants.filter(t => t.id === selectedTenant)
    : tenants;

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Module Manager</h1>
            <p className="text-sm text-muted-foreground">Manage add-on modules, pricing, and tenant assignments</p>
          </div>
          <Badge variant="outline" className="gap-1">
            <Package className="h-3 w-3" />
            {ADDON_DEFINITIONS.length} Modules
          </Badge>
        </div>

        <Tabs defaultValue="catalog">
          <TabsList>
            <TabsTrigger value="catalog">Module Catalog</TabsTrigger>
            <TabsTrigger value="tenants">Tenant Assignments</TabsTrigger>
            <TabsTrigger value="pricing">Pricing Overview</TabsTrigger>
          </TabsList>

          {/* MODULE CATALOG */}
          <TabsContent value="catalog" className="space-y-4">
            {/* Core plan */}
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{CORE_PLAN.name}</CardTitle>
                      <CardDescription>{CORE_PLAN.description}</CardDescription>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-primary">₹{CORE_PLAN.pricePerUser}</p>
                    <p className="text-xs text-muted-foreground">/user/month</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {CORE_PLAN.features.map(f => (
                    <div key={f.label} className="flex items-center gap-2 text-sm">
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span>{f.label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Addon modules by category */}
            {(['department', 'intelligence', 'integration', 'security'] as const).map(cat => {
              const addons = ADDON_DEFINITIONS.filter(a => a.category === cat);
              if (!addons.length) return null;
              const CatIcon = CATEGORY_ICONS[cat];
              return (
                <div key={cat} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CatIcon className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-semibold capitalize">{cat === 'department' ? 'Department Modules' : cat === 'intelligence' ? 'AI & Intelligence' : cat === 'integration' ? 'Integrations & Tools' : 'Security & Enterprise'}</h3>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {addons.map(addon => {
                      const Icon = MODULE_ICONS[addon.key] || Package;
                      return (
                        <Card key={addon.key} className="hover:shadow-md transition-shadow">
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Icon className="h-4 w-4 text-primary" />
                                <CardTitle className="text-sm">{addon.name}</CardTitle>
                              </div>
                              <div className="flex items-center gap-2">
                                {addon.trialIncluded && <Badge variant="secondary" className="text-[10px]">Trial</Badge>}
                                <Badge variant="outline" className="text-[10px]">{getEnabledCount(addon.key)} tenants</Badge>
                              </div>
                            </div>
                            <CardDescription className="text-xs">{addon.description}</CardDescription>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-lg font-bold">₹{addon.pricePerUser}</span>
                              <span className="text-xs text-muted-foreground">/user/month</span>
                            </div>
                            <div className="space-y-1">
                              {addon.features.slice(0, 3).map(f => (
                                <div key={f.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Check className="h-3 w-3 text-primary" />
                                  {f.label}
                                </div>
                              ))}
                              {addon.features.length > 3 && (
                                <p className="text-[10px] text-muted-foreground">+{addon.features.length - 3} more</p>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </TabsContent>

          {/* TENANT ASSIGNMENTS */}
          <TabsContent value="tenants" className="space-y-4">
            <div className="flex items-center gap-4">
              <Select value={selectedTenant} onValueChange={setSelectedTenant}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Filter by tenant" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tenants</SelectItem>
                  {tenants.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.company_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedTenant && selectedTenant !== 'all' && (
                <Button variant="outline" size="sm" onClick={() => setSelectedTenant('')}>Clear</Button>
              )}
            </div>

            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-background z-10">Company</TableHead>
                    <TableHead>Plan</TableHead>
                    {ADDON_DEFINITIONS.filter(a => a.category === 'department' || a.category === 'intelligence').map(a => (
                      <TableHead key={a.key} className="text-center text-xs min-w-[80px]">{a.name}</TableHead>
                    ))}
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTenants.map(tenant => (
                    <TableRow key={tenant.id}>
                      <TableCell className="sticky left-0 bg-background z-10 font-medium">{tenant.company_name}</TableCell>
                      <TableCell>
                        <Badge variant={tenant.status === 'active' ? 'default' : 'secondary'} className="capitalize text-[10px]">
                          {tenant.plan || tenant.status}
                        </Badge>
                      </TableCell>
                      {ADDON_DEFINITIONS.filter(a => a.category === 'department' || a.category === 'intelligence').map(addon => (
                        <TableCell key={addon.key} className="text-center">
                          <Switch
                            checked={isAddonEnabled(tenant.id, addon.key)}
                            onCheckedChange={(v) => toggleTenantAddon(tenant.id, addon.key, v)}
                          />
                        </TableCell>
                      ))}
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => { setAssignTenantId(tenant.id); setAssignDialogOpen(true); }}
                        >
                          <Settings2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredTenants.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                        No tenants found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* PRICING OVERVIEW */}
          <TabsContent value="pricing" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Module Pricing Summary</CardTitle>
                <CardDescription>Per-user monthly pricing for all add-on modules</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Module</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price/User/Mo</TableHead>
                      <TableHead>Trial Included</TableHead>
                      <TableHead>Active Tenants</TableHead>
                      <TableHead>MRR Contribution</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow className="bg-primary/5">
                      <TableCell className="font-medium">{CORE_PLAN.name}</TableCell>
                      <TableCell><Badge variant="outline">Base</Badge></TableCell>
                      <TableCell className="font-mono">₹{CORE_PLAN.pricePerUser}</TableCell>
                      <TableCell><Check className="h-4 w-4 text-primary" /></TableCell>
                      <TableCell>{tenants.length}</TableCell>
                      <TableCell className="font-mono">—</TableCell>
                    </TableRow>
                    {ADDON_DEFINITIONS.map(addon => {
                      const enabledCount = getEnabledCount(addon.key);
                      return (
                        <TableRow key={addon.key}>
                          <TableCell className="font-medium">{addon.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize text-[10px]">{addon.category}</Badge>
                          </TableCell>
                          <TableCell className="font-mono">₹{addon.pricePerUser}</TableCell>
                          <TableCell>
                            {addon.trialIncluded ? <Check className="h-4 w-4 text-primary" /> : <X className="h-4 w-4 text-muted-foreground/40" />}
                          </TableCell>
                          <TableCell>{enabledCount}</TableCell>
                          <TableCell className="font-mono">
                            ₹{(enabledCount * addon.pricePerUser).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Bulk assign dialog */}
        <BulkAssignDialog
          open={assignDialogOpen}
          onOpenChange={setAssignDialogOpen}
          tenantId={assignTenantId}
          tenantName={tenants.find(t => t.id === assignTenantId)?.company_name || ''}
          tenantAddons={tenantAddons}
          onAssign={bulkAssignModules}
          onToggle={toggleTenantAddon}
        />
      </div>
    </SuperAdminLayout>
  );
};

interface BulkAssignDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenantId: string;
  tenantName: string;
  tenantAddons: TenantAddonRow[];
  onAssign: (tenantId: string, keys: string[]) => void;
  onToggle: (tenantId: string, key: string, enable: boolean) => void;
}

const BulkAssignDialog: React.FC<BulkAssignDialogProps> = ({
  open, onOpenChange, tenantId, tenantName, tenantAddons, onToggle,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Module Assignments — {tenantName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {ADDON_DEFINITIONS.map(addon => {
            const enabled = tenantAddons.some(a => a.tenant_id === tenantId && a.addon_key === addon.key && a.is_enabled);
            const Icon = MODULE_ICONS[addon.key] || Package;
            return (
              <div key={addon.key} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{addon.name}</p>
                    <p className="text-xs text-muted-foreground">₹{addon.pricePerUser}/user/mo</p>
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(v) => onToggle(tenantId, addon.key, v)}
                />
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SAModuleManager;
