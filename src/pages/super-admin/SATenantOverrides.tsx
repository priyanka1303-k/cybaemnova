import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ADDON_DEFINITIONS, CORE_PLAN } from '@/lib/addonDefinitions';
import { Tag, Lock, Edit, Plus, Trash2, Search } from 'lucide-react';

interface TenantOverride {
  id: string;
  tenant_id: string;
  tenant_name?: string;
  core_price_override: number | null;
  addon_price_overrides: Record<string, number> | null;
  discount_override: number | null;
  is_locked: boolean;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

interface TenantOption {
  id: string;
  name: string;
}

const SATenantOverrides: React.FC = () => {
  const { toast } = useToast();
  const [overrides, setOverrides] = useState<TenantOverride[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    tenant_id: '',
    core_price_override: '',
    discount_override: '',
    is_locked: false,
    reason: '',
    addon_overrides: {} as Record<string, string>,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const [oRes, tRes] = await Promise.all([
      (supabase as any).from('tenant_pricing_overrides').select('*').order('created_at', { ascending: false }),
      supabase.from('tenants').select('id, name').order('name'),
    ]);
    const tenantList = (tRes.data || []) as unknown as TenantOption[];
    setTenants(tenantList);

    const overrideList = ((oRes.data || []) as unknown as TenantOverride[]).map(o => ({
      ...o,
      tenant_name: tenantList.find(t => t.id === o.tenant_id)?.name || 'Unknown',
    }));
    setOverrides(overrideList);
    setLoading(false);
  };

  const openCreate = () => {
    setEditId(null);
    setForm({ tenant_id: '', core_price_override: '', discount_override: '', is_locked: false, reason: '', addon_overrides: {} });
    setDialogOpen(true);
  };

  const openEdit = (o: TenantOverride) => {
    setEditId(o.id);
    const addonStrs: Record<string, string> = {};
    if (o.addon_price_overrides) {
      Object.entries(o.addon_price_overrides).forEach(([k, v]) => { addonStrs[k] = String(v); });
    }
    setForm({
      tenant_id: o.tenant_id,
      core_price_override: o.core_price_override ? String(o.core_price_override) : '',
      discount_override: o.discount_override ? String(o.discount_override) : '',
      is_locked: o.is_locked,
      reason: o.reason || '',
      addon_overrides: addonStrs,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.tenant_id) { toast({ title: 'Select a tenant', variant: 'destructive' }); return; }
    setSaving(true);

    const addonNums: Record<string, number> = {};
    Object.entries(form.addon_overrides).forEach(([k, v]) => { if (v) addonNums[k] = Number(v); });

    const payload = {
      tenant_id: form.tenant_id,
      core_price_override: form.core_price_override ? Number(form.core_price_override) : null,
      addon_price_overrides: Object.keys(addonNums).length > 0 ? addonNums : null,
      discount_override: form.discount_override ? Number(form.discount_override) : null,
      is_locked: form.is_locked,
      reason: form.reason || null,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (editId) {
      ({ error } = await (supabase as any).from('tenant_pricing_overrides').update(payload).eq('id', editId));
    } else {
      ({ error } = await (supabase as any).from('tenant_pricing_overrides').insert({ ...payload, created_at: new Date().toISOString() }));
    }

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: editId ? 'Override updated' : 'Override created' });
      setDialogOpen(false);
      fetchData();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await (supabase as any).from('tenant_pricing_overrides').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Override removed' });
      fetchData();
    }
  };

  const filtered = overrides.filter(o =>
    !search || (o.tenant_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Tag className="h-6 w-6" /> Tenant Pricing Overrides
            </h1>
            <p className="text-muted-foreground text-sm">Custom pricing for enterprise deals, resellers, and special contracts</p>
          </div>
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Add Override</Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search tenants..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead className="text-right">Core Price</TableHead>
                  <TableHead className="text-right">Discount %</TableHead>
                  <TableHead className="text-center">Add-on Overrides</TableHead>
                  <TableHead className="text-center">Locked</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No overrides configured</TableCell></TableRow>
                ) : filtered.map(o => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <p className="font-medium">{o.tenant_name}</p>
                      <Badge variant="secondary" className="text-xs mt-1">Custom pricing applied</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {o.core_price_override ? `₹${o.core_price_override.toLocaleString()}` : <span className="text-muted-foreground">Default</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      {o.discount_override ? `${o.discount_override}%` : <span className="text-muted-foreground">Default</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      {o.addon_price_overrides && Object.keys(o.addon_price_overrides).length > 0
                        ? <Badge variant="outline">{Object.keys(o.addon_price_overrides).length} overrides</Badge>
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      {o.is_locked ? <Lock className="h-4 w-4 text-primary mx-auto" /> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-sm max-w-[200px] truncate">{o.reason || '—'}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 justify-center">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(o)}><Edit className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(o.id)} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Create/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editId ? 'Edit' : 'Create'} Pricing Override</DialogTitle>
              <DialogDescription>Set custom pricing for a specific tenant</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Tenant</Label>
                <Select value={form.tenant_id} onValueChange={v => setForm({ ...form, tenant_id: v })} disabled={!!editId}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select tenant" /></SelectTrigger>
                  <SelectContent>
                    {tenants.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Core Price Override (₹)</Label>
                  <Input type="number" placeholder={String(CORE_PLAN.pricePerUser)} value={form.core_price_override} onChange={e => setForm({ ...form, core_price_override: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>Yearly Discount Override (%)</Label>
                  <Input type="number" placeholder="5" value={form.discount_override} onChange={e => setForm({ ...form, discount_override: e.target.value })} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Reason</Label>
                <Input placeholder="e.g. Enterprise deal, Early adopter..." value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} className="mt-1" />
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={form.is_locked} onCheckedChange={v => setForm({ ...form, is_locked: v })} />
                <Label>Lock pricing (prevent auto-renewal price changes)</Label>
              </div>

              <div>
                <Label className="text-sm font-medium">Add-on Price Overrides</Label>
                <div className="space-y-2 mt-2">
                  {ADDON_DEFINITIONS.map(addon => (
                    <div key={addon.key} className="flex items-center gap-3">
                      <span className="text-sm flex-1 truncate">{addon.name}</span>
                      <Input
                        type="number"
                        placeholder={String(addon.pricePerUser)}
                        value={form.addon_overrides[addon.key] || ''}
                        onChange={e => setForm({
                          ...form,
                          addon_overrides: { ...form.addon_overrides, [addon.key]: e.target.value }
                        })}
                        className="w-28"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Override'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SATenantOverrides;
