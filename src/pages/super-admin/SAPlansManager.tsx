import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  LayoutGrid, Save, Plus, Edit, Trash2, Check, X, RefreshCw,
  Package, Layers, Settings2, ChevronRight
} from 'lucide-react';

interface Plan {
  id: string;
  plan_key: string;
  plan_name: string;
  description: string | null;
  monthly_price_per_user: number;
  yearly_price_per_user: number;
  max_users: number;
  max_projects: number | null;
  max_storage_mb: number | null;
  max_ai_tokens: number | null;
  is_active: boolean;
  display_order: number;
}

interface Feature {
  id: string;
  feature_key: string;
  feature_name: string;
  module_key: string | null;
  category: string;
  description: string | null;
  is_core_feature: boolean;
  limit_type: string | null;
  display_order: number;
  is_active: boolean;
}

interface Mapping {
  id: string;
  plan_id: string;
  feature_id: string;
  is_enabled: boolean;
  limit_value: number | null;
}

const SAPlansManager: React.FC = () => {
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editPlan, setEditPlan] = useState<Plan | null>(null);
  const [editFeature, setEditFeature] = useState<Feature | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Map<string, { is_enabled: boolean; limit_value: number | null }>>(new Map());

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [pRes, fRes, mRes] = await Promise.all([
      supabase.from('plans_master').select('*').order('display_order'),
      supabase.from('plan_features_master').select('*').order('display_order'),
      supabase.from('plan_feature_mapping').select('*'),
    ]);
    setPlans((pRes.data || []) as unknown as Plan[]);
    setFeatures((fRes.data || []) as unknown as Feature[]);
    setMappings((mRes.data || []) as unknown as Mapping[]);
    setPendingChanges(new Map());
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const getMapping = (planId: string, featureId: string) => {
    const key = `${planId}:${featureId}`;
    const pending = pendingChanges.get(key);
    if (pending) return pending;
    const m = mappings.find(m => m.plan_id === planId && m.feature_id === featureId);
    return m ? { is_enabled: m.is_enabled, limit_value: m.limit_value } : { is_enabled: false, limit_value: null };
  };

  const toggleMapping = (planId: string, featureId: string) => {
    const key = `${planId}:${featureId}`;
    const current = getMapping(planId, featureId);
    setPendingChanges(prev => new Map(prev).set(key, { ...current, is_enabled: !current.is_enabled }));
  };

  const updateLimitValue = (planId: string, featureId: string, value: number | null) => {
    const key = `${planId}:${featureId}`;
    const current = getMapping(planId, featureId);
    setPendingChanges(prev => new Map(prev).set(key, { ...current, limit_value: value }));
  };

  const saveMappings = async () => {
    if (pendingChanges.size === 0) return;
    setSaving(true);
    try {
      for (const [key, value] of pendingChanges) {
        const [planId, featureId] = key.split(':');
        const existing = mappings.find(m => m.plan_id === planId && m.feature_id === featureId);
        if (existing) {
          await supabase.from('plan_feature_mapping').update({
            is_enabled: value.is_enabled,
            limit_value: value.limit_value,
          } as any).eq('id', existing.id);
        } else {
          await supabase.from('plan_feature_mapping').insert({
            plan_id: planId,
            feature_id: featureId,
            is_enabled: value.is_enabled,
            limit_value: value.limit_value,
          } as any);
        }
      }
      toast({ title: 'Mappings saved', description: `${pendingChanges.size} changes applied.` });
      fetchAll();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const savePlan = async () => {
    if (!editPlan) return;
    setSaving(true);
    try {
      if (editPlan.id === 'new') {
        await supabase.from('plans_master').insert({
          plan_key: editPlan.plan_key,
          plan_name: editPlan.plan_name,
          description: editPlan.description,
          monthly_price_per_user: editPlan.monthly_price_per_user,
          yearly_price_per_user: editPlan.yearly_price_per_user,
          max_users: editPlan.max_users,
          max_projects: editPlan.max_projects,
          max_storage_mb: editPlan.max_storage_mb,
          max_ai_tokens: editPlan.max_ai_tokens,
          display_order: editPlan.display_order,
        } as any);
      } else {
        await supabase.from('plans_master').update({
          plan_name: editPlan.plan_name,
          description: editPlan.description,
          monthly_price_per_user: editPlan.monthly_price_per_user,
          yearly_price_per_user: editPlan.yearly_price_per_user,
          max_users: editPlan.max_users,
          max_projects: editPlan.max_projects,
          max_storage_mb: editPlan.max_storage_mb,
          max_ai_tokens: editPlan.max_ai_tokens,
          is_active: editPlan.is_active,
          display_order: editPlan.display_order,
        } as any).eq('id', editPlan.id);
      }
      toast({ title: 'Plan saved' });
      setEditPlan(null);
      fetchAll();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const categories = [...new Set(features.map(f => f.category))].sort();

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <LayoutGrid className="h-6 w-6" /> Plans & Feature Management
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage plans, features, and plan-feature mappings from a single dashboard.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        <Tabs defaultValue="matrix">
          <TabsList>
            <TabsTrigger value="matrix"><Layers className="h-4 w-4 mr-1" /> Feature Matrix</TabsTrigger>
            <TabsTrigger value="plans"><Package className="h-4 w-4 mr-1" /> Plans</TabsTrigger>
            <TabsTrigger value="features"><Settings2 className="h-4 w-4 mr-1" /> Feature Catalog</TabsTrigger>
          </TabsList>

          {/* ===== FEATURE MATRIX ===== */}
          <TabsContent value="matrix" className="space-y-4">
            {pendingChanges.size > 0 && (
              <div className="flex items-center justify-between p-3 rounded-lg border border-primary/20 bg-primary/5">
                <span className="text-sm font-medium">{pendingChanges.size} unsaved changes</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPendingChanges(new Map())}>Discard</Button>
                  <Button size="sm" onClick={saveMappings} disabled={saving}>
                    <Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save All'}
                  </Button>
                </div>
              </div>
            )}

            {categories.map(cat => (
              <Card key={cat}>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm capitalize">{cat}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="min-w-[200px]">Feature</TableHead>
                          {plans.map(p => (
                            <TableHead key={p.id} className="text-center min-w-[120px]">
                              <Badge variant={p.is_active ? 'default' : 'secondary'} className="capitalize">
                                {p.plan_name}
                              </Badge>
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {features.filter(f => f.category === cat).map(feat => (
                          <TableRow key={feat.id}>
                            <TableCell>
                              <div>
                                <span className="text-sm font-medium">{feat.feature_name}</span>
                                {feat.is_core_feature && <Badge variant="outline" className="ml-2 text-xs">Core</Badge>}
                                {feat.limit_type && <Badge variant="secondary" className="ml-1 text-xs">{feat.limit_type}</Badge>}
                              </div>
                            </TableCell>
                            {plans.map(p => {
                              const m = getMapping(p.id, feat.id);
                              const key = `${p.id}:${feat.id}`;
                              const hasChange = pendingChanges.has(key);
                              return (
                                <TableCell key={p.id} className={`text-center ${hasChange ? 'bg-primary/5' : ''}`}>
                                  <div className="flex flex-col items-center gap-1">
                                    <Switch
                                      checked={feat.is_core_feature ? true : m.is_enabled}
                                      disabled={feat.is_core_feature}
                                      onCheckedChange={() => toggleMapping(p.id, feat.id)}
                                    />
                                    {feat.limit_type && m.is_enabled && (
                                      <Input
                                        type="number"
                                        value={m.limit_value ?? ''}
                                        placeholder="∞"
                                        onChange={e => updateLimitValue(p.id, feat.id, e.target.value ? Number(e.target.value) : null)}
                                        className="w-20 h-7 text-xs text-center"
                                      />
                                    )}
                                  </div>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* ===== PLANS TAB ===== */}
          <TabsContent value="plans" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => setEditPlan({
                id: 'new', plan_key: '', plan_name: '', description: '',
                monthly_price_per_user: 0, yearly_price_per_user: 0,
                max_users: 5, max_projects: null, max_storage_mb: null,
                max_ai_tokens: null, is_active: true, display_order: plans.length + 1,
              })}>
                <Plus className="h-4 w-4 mr-1" /> New Plan
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {plans.map(p => (
                <Card key={p.id} className={!p.is_active ? 'opacity-50' : ''}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{p.plan_name}</CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setEditPlan(p)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardDescription>{p.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="text-2xl font-bold">₹{p.monthly_price_per_user.toLocaleString()}<span className="text-sm font-normal text-muted-foreground">/user/mo</span></div>
                    <div className="text-sm text-muted-foreground">Yearly: ₹{p.yearly_price_per_user.toLocaleString()}/user/mo</div>
                    <Separator />
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>Max Users: <strong>{p.max_users}</strong></div>
                      <div>Projects: <strong>{p.max_projects ?? '∞'}</strong></div>
                      <div>Storage: <strong>{p.max_storage_mb ? `${p.max_storage_mb}MB` : '∞'}</strong></div>
                      <div>AI Tokens: <strong>{p.max_ai_tokens ?? '∞'}</strong></div>
                    </div>
                    <div className="flex gap-1">
                      <Badge variant={p.is_active ? 'default' : 'secondary'}>{p.is_active ? 'Active' : 'Inactive'}</Badge>
                      <Badge variant="outline">Order: {p.display_order}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {mappings.filter(m => m.plan_id === p.id && m.is_enabled).length} features enabled
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* ===== FEATURE CATALOG TAB ===== */}
          <TabsContent value="features" className="space-y-4">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Feature</TableHead>
                      <TableHead>Key</TableHead>
                      <TableHead>Module</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-center">Core</TableHead>
                      <TableHead className="text-center">Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {features.map(f => (
                      <TableRow key={f.id}>
                        <TableCell className="font-medium">{f.feature_name}</TableCell>
                        <TableCell><code className="text-xs bg-muted px-1 py-0.5 rounded">{f.feature_key}</code></TableCell>
                        <TableCell>{f.module_key || '—'}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize text-xs">{f.category}</Badge></TableCell>
                        <TableCell>{f.limit_type ? <Badge variant="secondary" className="text-xs">{f.limit_type}</Badge> : 'Boolean'}</TableCell>
                        <TableCell className="text-center">{f.is_core_feature ? <Check className="h-4 w-4 text-green-500 inline" /> : <X className="h-4 w-4 text-muted-foreground/30 inline" />}</TableCell>
                        <TableCell className="text-center">{f.is_active ? <Check className="h-4 w-4 text-green-500 inline" /> : <X className="h-4 w-4 text-destructive inline" />}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Plan Dialog */}
        <Dialog open={!!editPlan} onOpenChange={o => !o && setEditPlan(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editPlan?.id === 'new' ? 'Create Plan' : 'Edit Plan'}</DialogTitle>
            </DialogHeader>
            {editPlan && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Plan Key</Label>
                    <Input value={editPlan.plan_key} onChange={e => setEditPlan({ ...editPlan, plan_key: e.target.value })} disabled={editPlan.id !== 'new'} className="mt-1" />
                  </div>
                  <div>
                    <Label>Plan Name</Label>
                    <Input value={editPlan.plan_name} onChange={e => setEditPlan({ ...editPlan, plan_name: e.target.value })} className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Input value={editPlan.description || ''} onChange={e => setEditPlan({ ...editPlan, description: e.target.value })} className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Monthly Price/User (₹)</Label>
                    <Input type="number" value={editPlan.monthly_price_per_user} onChange={e => setEditPlan({ ...editPlan, monthly_price_per_user: Number(e.target.value) })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Yearly Price/User (₹)</Label>
                    <Input type="number" value={editPlan.yearly_price_per_user} onChange={e => setEditPlan({ ...editPlan, yearly_price_per_user: Number(e.target.value) })} className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Max Users</Label>
                    <Input type="number" value={editPlan.max_users} onChange={e => setEditPlan({ ...editPlan, max_users: Number(e.target.value) })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Max Projects (-1 = unlimited)</Label>
                    <Input type="number" value={editPlan.max_projects ?? -1} onChange={e => setEditPlan({ ...editPlan, max_projects: Number(e.target.value) === -1 ? null : Number(e.target.value) })} className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Storage (MB)</Label>
                    <Input type="number" value={editPlan.max_storage_mb ?? ''} onChange={e => setEditPlan({ ...editPlan, max_storage_mb: e.target.value ? Number(e.target.value) : null })} className="mt-1" />
                  </div>
                  <div>
                    <Label>AI Tokens</Label>
                    <Input type="number" value={editPlan.max_ai_tokens ?? ''} onChange={e => setEditPlan({ ...editPlan, max_ai_tokens: e.target.value ? Number(e.target.value) : null })} className="mt-1" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={editPlan.is_active} onCheckedChange={v => setEditPlan({ ...editPlan, is_active: v })} />
                  <Label>Active</Label>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditPlan(null)}>Cancel</Button>
              <Button onClick={savePlan} disabled={saving}>
                {saving ? 'Saving...' : <><Save className="h-4 w-4 mr-1" /> Save Plan</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SAPlansManager;
