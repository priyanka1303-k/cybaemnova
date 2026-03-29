import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ADDON_DEFINITIONS } from '@/lib/addonDefinitions';
import { Globe, Plus, Pencil, Trash2, Save, Loader2 } from 'lucide-react';

interface CountryPricingRow {
  id: string;
  country_code: string;
  country_name: string;
  currency: string;
  currency_symbol: string;
  base_price_per_user: number;
  addon_prices: Record<string, number>;
  yearly_discount_percent: number;
  payment_gateway: string;
  is_active: boolean;
  display_order: number;
}

const EMPTY_FORM: Omit<CountryPricingRow, 'id'> = {
  country_code: '',
  country_name: '',
  currency: 'USD',
  currency_symbol: '$',
  base_price_per_user: 0,
  addon_prices: {},
  yearly_discount_percent: 5,
  payment_gateway: 'stripe',
  is_active: true,
  display_order: 0,
};

const SACountryPricing: React.FC = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<CountryPricingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<CountryPricingRow | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('country_pricing')
      .select('*')
      .order('display_order');
    if (data) {
      setRows(data.map((d: any) => ({ ...d, addon_prices: d.addon_prices || {} })));
    }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const openAdd = () => {
    const initial = { ...EMPTY_FORM };
    ADDON_DEFINITIONS.forEach(a => { initial.addon_prices[a.key] = 0; });
    setEditForm({ id: '', ...initial });
    setIsNew(true);
    setEditOpen(true);
  };

  const openEdit = (row: CountryPricingRow) => {
    const addon_prices = { ...row.addon_prices };
    ADDON_DEFINITIONS.forEach(a => {
      if (!(a.key in addon_prices)) addon_prices[a.key] = 0;
    });
    setEditForm({ ...row, addon_prices });
    setIsNew(false);
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editForm) return;
    setSaving(true);

    const payload = {
      country_code: editForm.country_code.toUpperCase().trim(),
      country_name: editForm.country_name.trim(),
      currency: editForm.currency.toUpperCase().trim(),
      currency_symbol: editForm.currency_symbol.trim(),
      base_price_per_user: editForm.base_price_per_user,
      addon_prices: editForm.addon_prices,
      yearly_discount_percent: editForm.yearly_discount_percent,
      payment_gateway: editForm.payment_gateway,
      is_active: editForm.is_active,
      display_order: editForm.display_order,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (isNew) {
      ({ error } = await supabase.from('country_pricing').insert(payload));
    } else {
      ({ error } = await supabase.from('country_pricing').update(payload).eq('id', editForm.id));
    }

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: isNew ? 'Country added' : 'Country updated' });
      setEditOpen(false);
      fetchAll();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('country_pricing').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Country removed' });
      fetchAll();
    }
  };

  const updateField = (field: string, value: any) => {
    setEditForm(prev => prev ? { ...prev, [field]: value } : prev);
  };

  const updateAddonPrice = (key: string, price: number) => {
    setEditForm(prev => prev ? {
      ...prev, addon_prices: { ...prev.addon_prices, [key]: price },
    } : prev);
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Globe className="h-6 w-6" /> Country-Based Pricing
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage pricing per country with local currencies and gateway routing.
            </p>
          </div>
          <Button onClick={openAdd} className="gap-2">
            <Plus className="h-4 w-4" /> Add Country
          </Button>
        </div>

        <Card>
          <CardContent className="pt-4">
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Country</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead>Base/User/Mo</TableHead>
                    <TableHead>Gateway</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(row => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">
                        {row.country_name} ({row.country_code})
                      </TableCell>
                      <TableCell>{row.currency_symbol} {row.currency}</TableCell>
                      <TableCell>{row.currency_symbol}{row.base_price_per_user}</TableCell>
                      <TableCell>
                        <Badge variant={row.payment_gateway === 'razorpay' ? 'default' : 'secondary'}>
                          {row.payment_gateway}
                        </Badge>
                      </TableCell>
                      <TableCell>{row.yearly_discount_percent}%</TableCell>
                      <TableCell>
                        <Badge variant={row.is_active ? 'default' : 'outline'}>
                          {row.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(row.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {rows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No countries configured. Add your first country to get started.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{isNew ? 'Add Country Pricing' : 'Edit Country Pricing'}</DialogTitle>
              <DialogDescription>
                Set base price and per-addon pricing for this country.
              </DialogDescription>
            </DialogHeader>

            {editForm && (
              <div className="space-y-4">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Country Code (ISO)</Label>
                    <Input
                      value={editForm.country_code}
                      onChange={e => updateField('country_code', e.target.value)}
                      placeholder="US"
                      maxLength={3}
                      disabled={!isNew}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Country Name</Label>
                    <Input
                      value={editForm.country_name}
                      onChange={e => updateField('country_name', e.target.value)}
                      placeholder="United States"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Currency Code</Label>
                    <Input
                      value={editForm.currency}
                      onChange={e => updateField('currency', e.target.value)}
                      placeholder="USD"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Currency Symbol</Label>
                    <Input
                      value={editForm.currency_symbol}
                      onChange={e => updateField('currency_symbol', e.target.value)}
                      placeholder="$"
                    />
                  </div>
                </div>

                {/* Pricing */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Base Price / User / Month</Label>
                    <Input
                      type="number"
                      value={editForm.base_price_per_user}
                      onChange={e => updateField('base_price_per_user', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Yearly Discount %</Label>
                    <Input
                      type="number"
                      value={editForm.yearly_discount_percent}
                      onChange={e => updateField('yearly_discount_percent', Number(e.target.value))}
                      min={0} max={50}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Payment Gateway</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={editForm.payment_gateway}
                      onChange={e => updateField('payment_gateway', e.target.value)}
                    >
                      <option value="stripe">Stripe</option>
                      <option value="razorpay">Razorpay</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Switch
                    checked={editForm.is_active}
                    onCheckedChange={v => updateField('is_active', v)}
                  />
                  <Label className="text-sm">Active (visible on pricing page)</Label>
                </div>

                <Separator />

                {/* Add-on Prices */}
                <h4 className="font-medium text-sm">Add-on Pricing (per user / month)</h4>
                <div className="space-y-2">
                  {ADDON_DEFINITIONS.map(addon => (
                    <div key={addon.key} className="flex items-center gap-3">
                      <div className="flex-1">
                        <span className="text-sm">{addon.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">{editForm.currency_symbol}</span>
                        <Input
                          type="number"
                          value={editForm.addon_prices[addon.key] || 0}
                          onChange={e => updateAddonPrice(addon.key, Number(e.target.value))}
                          className="w-24"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                {isNew ? 'Add Country' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SACountryPricing;
