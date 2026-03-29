import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Receipt, Plus, Pencil, Trash2, Save, Loader2 } from 'lucide-react';

interface TaxRow {
  id: string;
  country_code: string;
  tax_name: string;
  tax_type: string;
  tax_rate: number;
  is_inclusive: boolean;
  registration_required: boolean;
  registration_label: string;
  is_active: boolean;
}

const SATaxManager: React.FC = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<TaxRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<TaxRow | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const { data } = await (supabase as any).from('country_tax_rules').select('*').order('country_code');
    if (data) setRows(data);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const openAdd = () => {
    setEditForm({
      id: '', country_code: '', tax_name: '', tax_type: 'vat',
      tax_rate: 0, is_inclusive: false, registration_required: false,
      registration_label: 'Tax ID', is_active: true,
    });
    setIsNew(true);
    setEditOpen(true);
  };

  const openEdit = (row: TaxRow) => {
    setEditForm({ ...row });
    setIsNew(false);
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editForm) return;
    setSaving(true);
    const payload = {
      country_code: editForm.country_code.toUpperCase().trim(),
      tax_name: editForm.tax_name.trim(),
      tax_type: editForm.tax_type,
      tax_rate: editForm.tax_rate,
      is_inclusive: editForm.is_inclusive,
      registration_required: editForm.registration_required,
      registration_label: editForm.registration_label,
      is_active: editForm.is_active,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (isNew) {
      ({ error } = await (supabase as any).from('country_tax_rules').insert(payload));
    } else {
      ({ error } = await (supabase as any).from('country_tax_rules').update(payload).eq('id', editForm.id));
    }

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: isNew ? 'Tax rule added' : 'Tax rule updated' });
      setEditOpen(false);
      fetchAll();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    await (supabase as any).from('country_tax_rules').delete().eq('id', id);
    toast({ title: 'Tax rule removed' });
    fetchAll();
  };

  const updateField = (field: string, value: any) => {
    setEditForm(prev => prev ? { ...prev, [field]: value } : prev);
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Receipt className="h-6 w-6" /> Tax Rules Manager
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage GST, VAT, and sales tax rules per country.
            </p>
          </div>
          <Button onClick={openAdd} className="gap-2">
            <Plus className="h-4 w-4" /> Add Tax Rule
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
                    <TableHead>Tax Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead>Inclusive</TableHead>
                    <TableHead>Reg. Required</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(row => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.country_code}</TableCell>
                      <TableCell>{row.tax_name}</TableCell>
                      <TableCell><Badge variant="outline">{row.tax_type.toUpperCase()}</Badge></TableCell>
                      <TableCell>{row.tax_rate}%</TableCell>
                      <TableCell>{row.is_inclusive ? 'Yes' : 'No'}</TableCell>
                      <TableCell>{row.registration_required ? row.registration_label : 'No'}</TableCell>
                      <TableCell>
                        <Badge variant={row.is_active ? 'default' : 'secondary'}>
                          {row.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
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
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{isNew ? 'Add Tax Rule' : 'Edit Tax Rule'}</DialogTitle>
              <DialogDescription>Configure tax for a specific country.</DialogDescription>
            </DialogHeader>
            {editForm && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Country Code</Label>
                    <Input value={editForm.country_code} onChange={e => updateField('country_code', e.target.value)} placeholder="US" maxLength={3} disabled={!isNew} />
                  </div>
                  <div>
                    <Label className="text-xs">Tax Name</Label>
                    <Input value={editForm.tax_name} onChange={e => updateField('tax_name', e.target.value)} placeholder="VAT" />
                  </div>
                  <div>
                    <Label className="text-xs">Tax Type</Label>
                    <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editForm.tax_type} onChange={e => updateField('tax_type', e.target.value)}>
                      <option value="gst">GST</option>
                      <option value="vat">VAT</option>
                      <option value="sales_tax">Sales Tax</option>
                      <option value="hst">HST</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-xs">Tax Rate (%)</Label>
                    <Input type="number" value={editForm.tax_rate} onChange={e => updateField('tax_rate', Number(e.target.value))} min={0} max={100} />
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Switch checked={editForm.is_inclusive} onCheckedChange={v => updateField('is_inclusive', v)} />
                    <Label className="text-sm">Tax included in price</Label>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch checked={editForm.registration_required} onCheckedChange={v => updateField('registration_required', v)} />
                    <Label className="text-sm">Tax registration required</Label>
                  </div>
                  {editForm.registration_required && (
                    <div>
                      <Label className="text-xs">Registration Label</Label>
                      <Input value={editForm.registration_label} onChange={e => updateField('registration_label', e.target.value)} placeholder="GSTIN" />
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <Switch checked={editForm.is_active} onCheckedChange={v => updateField('is_active', v)} />
                    <Label className="text-sm">Active</Label>
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                {isNew ? 'Add Rule' : 'Save'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SATaxManager;
