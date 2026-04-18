import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Trash2, Server, Loader2, Cpu, Link2 } from 'lucide-react';
import {
  useAgreementAssets, ASSET_TYPE_OPTIONS, COVERAGE_TYPE_OPTIONS, COVERAGE_SCOPE_OPTIONS,
  type AgreementAsset,
} from '@/hooks/useAgreementAssets';
import { useAssets } from '@/hooks/useAssets';

interface Props {
  agreementId: string;
  canEdit?: boolean;
}

export const AssetCoveragePanel: React.FC<Props> = ({ agreementId, canEdit = true }) => {
  const { assets, isLoading, addAsset, updateAsset, removeAsset } = useAgreementAssets(agreementId);
  const { data: itAssets = [] } = useAssets();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'inline' | 'link'>('inline');
  const [pickedAssetId, setPickedAssetId] = useState<string>('');
  const [form, setForm] = useState<Partial<AgreementAsset>>({
    asset_name: '', asset_type: 'desktop', quantity: 1, coverage_type: 'onsite',
    coverage_scope: ['hardware'], unit_price: 0,
  });

  const totals = useMemo(() => {
    const totalQty = assets.reduce((s, a) => s + (a.quantity || 0), 0);
    const totalValue = assets.reduce((s, a) => s + (a.quantity || 0) * Number(a.unit_price || 0), 0);
    return { totalQty, totalValue };
  }, [assets]);

  const handleAdd = async () => {
    if (mode === 'link' && pickedAssetId) {
      const it = itAssets.find((a: any) => a.id === pickedAssetId);
      if (!it) return;
      await addAsset.mutateAsync({
        asset_id: it.id,
        asset_name: it.name,
        asset_type: form.asset_type || it.category || 'other',
        serial_number: it.serial_number || null,
        configuration: it.model || null,
        location: it.location || null,
        assigned_user: it.department || null,
        quantity: form.quantity ?? 1,
        coverage_type: form.coverage_type ?? 'onsite',
        coverage_scope: form.coverage_scope ?? ['hardware'],
        unit_price: form.unit_price ?? 0,
        notes: form.notes ?? null,
      });
    } else {
      if (!form.asset_name?.trim()) return;
      await addAsset.mutateAsync(form);
    }
    setOpen(false);
    setPickedAssetId('');
    setForm({ asset_name: '', asset_type: 'desktop', quantity: 1, coverage_type: 'onsite', coverage_scope: ['hardware'], unit_price: 0 });
  };

  const toggleScope = (scope: string) => {
    const cur = form.coverage_scope || [];
    setForm({ ...form, coverage_scope: cur.includes(scope) ? cur.filter(s => s !== scope) : [...cur, scope] });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Server className="h-4 w-4 text-primary" />
            Asset Coverage Schedule
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {assets.length} asset{assets.length === 1 ? '' : 's'} · {totals.totalQty} unit{totals.totalQty === 1 ? '' : 's'} · ₹{totals.totalValue.toLocaleString('en-IN')} total AMC value
          </p>
        </div>
        {canEdit && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Asset
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : assets.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
            <Cpu className="h-8 w-8 mx-auto mb-2 opacity-40" />
            No assets linked yet. Add desktops, servers, network devices, or cloud instances covered by this agreement.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left p-2 font-medium">Asset</th>
                  <th className="text-left p-2 font-medium">Type</th>
                  <th className="text-left p-2 font-medium">Serial</th>
                  <th className="text-left p-2 font-medium">Location</th>
                  <th className="text-center p-2 font-medium">Qty</th>
                  <th className="text-left p-2 font-medium">Coverage</th>
                  <th className="text-right p-2 font-medium">Unit ₹</th>
                  <th className="text-right p-2 font-medium">Total ₹</th>
                  {canEdit && <th className="w-10"></th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {assets.map((a) => (
                  <tr key={a.id} className="hover:bg-muted/30">
                    <td className="p-2">
                      <div className="font-medium flex items-center gap-1.5">
                        {a.asset_name}
                        {a.asset_id && <Link2 className="h-3 w-3 text-primary" />}
                      </div>
                      {a.configuration && <div className="text-xs text-muted-foreground truncate max-w-[200px]">{a.configuration}</div>}
                    </td>
                    <td className="p-2"><Badge variant="outline" className="text-xs capitalize">{(a.asset_type || '').replace('_', ' ') || '—'}</Badge></td>
                    <td className="p-2 font-mono text-xs">{a.serial_number || '—'}</td>
                    <td className="p-2 text-xs">{a.location || '—'}</td>
                    <td className="p-2 text-center">{a.quantity}</td>
                    <td className="p-2">
                      <div className="flex flex-wrap gap-1">
                        {a.coverage_type && <Badge variant="secondary" className="text-[10px] capitalize">{a.coverage_type}</Badge>}
                        {(a.coverage_scope || []).map(s => (
                          <Badge key={s} variant="outline" className="text-[10px] capitalize">{s}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-2 text-right">{Number(a.unit_price || 0).toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-medium">{(a.quantity * Number(a.unit_price || 0)).toLocaleString('en-IN')}</td>
                    {canEdit && (
                      <td className="p-2">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeAsset.mutate(a.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {/* Add Asset Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Asset to Agreement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button variant={mode === 'inline' ? 'default' : 'outline'} size="sm" onClick={() => setMode('inline')} className="flex-1">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add inline
              </Button>
              <Button variant={mode === 'link' ? 'default' : 'outline'} size="sm" onClick={() => setMode('link')} className="flex-1" disabled={itAssets.length === 0}>
                <Link2 className="h-3.5 w-3.5 mr-1" /> Link existing IT asset {itAssets.length === 0 && '(none)'}
              </Button>
            </div>

            {mode === 'link' ? (
              <div>
                <Label>Pick from IT Assets</Label>
                <Select value={pickedAssetId} onValueChange={setPickedAssetId}>
                  <SelectTrigger><SelectValue placeholder="Select an asset..." /></SelectTrigger>
                  <SelectContent>
                    {itAssets.map((a: any) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.asset_tag} · {a.name} {a.serial_number ? `(${a.serial_number})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label>Asset Name *</Label>
                  <Input value={form.asset_name || ''} onChange={(e) => setForm({ ...form, asset_name: e.target.value })} placeholder="e.g. Reception Desktop #4" />
                </div>
                <div>
                  <Label>Type</Label>
                  <Select value={form.asset_type || ''} onValueChange={(v) => setForm({ ...form, asset_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ASSET_TYPE_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Serial Number</Label>
                  <Input value={form.serial_number || ''} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} />
                </div>
                <div className="col-span-2">
                  <Label>Configuration</Label>
                  <Input value={form.configuration || ''} onChange={(e) => setForm({ ...form, configuration: e.target.value })} placeholder="e.g. i7-12700, 16GB RAM, 512GB SSD" />
                </div>
                <div>
                  <Label>Location</Label>
                  <Input value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. HQ Floor 2" />
                </div>
                <div>
                  <Label>Assigned User</Label>
                  <Input value={form.assigned_user || ''} onChange={(e) => setForm({ ...form, assigned_user: e.target.value })} />
                </div>
              </div>
            )}

            {/* Coverage block — applies to both modes */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t">
              <div>
                <Label>Quantity</Label>
                <Input type="number" min={1} value={form.quantity || 1} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Coverage Type</Label>
                <Select value={form.coverage_type || ''} onValueChange={(v) => setForm({ ...form, coverage_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COVERAGE_TYPE_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Unit Price (₹)</Label>
                <Input type="number" min={0} value={form.unit_price || 0} onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })} />
              </div>
              <div className="col-span-3">
                <Label className="mb-1.5 block">Coverage Scope</Label>
                <div className="flex flex-wrap gap-3">
                  {COVERAGE_SCOPE_OPTIONS.map(scope => (
                    <label key={scope} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox checked={(form.coverage_scope || []).includes(scope)} onCheckedChange={() => toggleScope(scope)} />
                      <span className="capitalize">{scope}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={addAsset.isPending || (mode === 'link' && !pickedAssetId) || (mode === 'inline' && !form.asset_name?.trim())}>
              {addAsset.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              Add Asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default AssetCoveragePanel;
