import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Receipt, Globe, CheckCircle2, Percent } from 'lucide-react';
import { useTaxRates, useSaveTaxRate, useDeleteTaxRate } from '@/hooks/useFinanceModules';
import PageHeader from '@/components/finance/ui/PageHeader';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import SmartTable, { SmartColumn } from '@/components/finance/ui/SmartTable';
import FinanceCard from '@/components/finance/ui/FinanceCard';

const TYPES = ['gst', 'vat', 'sales_tax', 'custom'];
const REGIONS = ['IN', 'AE', 'US', 'EU', 'UK', 'GLOBAL'];

function Editor({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: any }) {
  const [form, setForm] = useState<any>(initial || {
    name: '', tax_type: 'gst', region: 'IN', rate: 18,
    cgst_rate: 9, sgst_rate: 9, igst_rate: 18,
    is_active: true, is_default: false,
  });
  const save = useSaveTaxRate();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">{initial?.id ? 'Edit Tax Rate' : 'New Tax Rate'}</DialogTitle>
          <p className="text-sm text-muted-foreground">Configure region-specific tax with split components.</p>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="col-span-2"><Label>Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. GST 18%" /></div>
          <div><Label>Type</Label>
            <Select value={form.tax_type} onValueChange={v => setForm({ ...form, tax_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t.toUpperCase()}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Region</Label>
            <Select value={form.region} onValueChange={v => setForm({ ...form, region: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Total Rate %</Label><Input type="number" value={form.rate} onChange={e => setForm({ ...form, rate: +e.target.value })} /></div>
          <div><Label>HSN/SAC</Label><Input value={form.hsn_sac_code || ''} onChange={e => setForm({ ...form, hsn_sac_code: e.target.value })} /></div>
          {form.tax_type === 'gst' && <>
            <div><Label>CGST %</Label><Input type="number" value={form.cgst_rate || 0} onChange={e => setForm({ ...form, cgst_rate: +e.target.value })} /></div>
            <div><Label>SGST %</Label><Input type="number" value={form.sgst_rate || 0} onChange={e => setForm({ ...form, sgst_rate: +e.target.value })} /></div>
            <div><Label>IGST %</Label><Input type="number" value={form.igst_rate || 0} onChange={e => setForm({ ...form, igst_rate: +e.target.value })} /></div>
          </>}
          <div className="col-span-2"><Label>Description</Label><Input value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
          <div className="col-span-2 flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm"><Switch checked={form.is_active} onCheckedChange={v => setForm({ ...form, is_active: v })} /> Active</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={form.is_default} onCheckedChange={v => setForm({ ...form, is_default: v })} /> Default rate</label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate(form, { onSuccess: onClose })} disabled={save.isPending}>{initial?.id ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TaxManagement() {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [chip, setChip] = useState('all');
  const { data = [], isLoading } = useTaxRates();
  const del = useDeleteTaxRate();

  const stats = useMemo(() => {
    const list = data as any[];
    const active = list.filter(t => t.is_active).length;
    const regions = new Set(list.map(t => t.region)).size;
    const avgRate = list.length ? list.reduce((s, t) => s + Number(t.rate || 0), 0) / list.length : 0;
    return { total: list.length, active, regions, avgRate };
  }, [data]);

  const filtered = useMemo(() => {
    const list = data as any[];
    if (chip === 'all') return list;
    if (chip === 'active') return list.filter(t => t.is_active);
    if (chip === 'inactive') return list.filter(t => !t.is_active);
    return list.filter(t => t.tax_type === chip);
  }, [data, chip]);

  const chips = [
    { label: 'All', value: 'all', count: data.length },
    { label: 'Active', value: 'active', count: (data as any[]).filter(t => t.is_active).length },
    { label: 'GST', value: 'gst', count: (data as any[]).filter(t => t.tax_type === 'gst').length },
    { label: 'VAT', value: 'vat', count: (data as any[]).filter(t => t.tax_type === 'vat').length },
    { label: 'Inactive', value: 'inactive', count: (data as any[]).filter(t => !t.is_active).length },
  ];

  const cols: SmartColumn<any>[] = [
    { key: 'name', header: 'Name', cell: r => (
      <div className="flex items-center gap-2">
        <span className="font-medium">{r.name}</span>
        {r.is_default && <Badge variant="outline" className="h-5 text-[10px] border-[hsl(var(--finance-revenue))] text-[hsl(var(--finance-revenue))]">DEFAULT</Badge>}
      </div>
    ), sortable: true, accessor: r => r.name },
    { key: 'tax_type', header: 'Type', cell: r => <Badge variant="outline" className="uppercase text-[10px]">{r.tax_type}</Badge> },
    { key: 'region', header: 'Region', cell: r => <span className="font-mono text-xs">{r.region}</span> },
    { key: 'rate', header: 'Rate', align: 'right', sortable: true, accessor: r => Number(r.rate),
      cell: r => <span className="font-semibold tabular-nums">{r.rate}%</span> },
    { key: 'hsn_sac_code', header: 'HSN/SAC', cell: r => r.hsn_sac_code || <span className="text-muted-foreground">—</span> },
    { key: 'is_active', header: 'Status', cell: r => (
      <Badge variant={r.is_active ? 'default' : 'secondary'} className="text-[10px]">
        {r.is_active ? 'ACTIVE' : 'INACTIVE'}
      </Badge>
    )},
    { key: '_actions', header: '', align: 'right', cell: r => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEdit(r); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); if (confirm('Delete this tax rate?')) del.mutate(r.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tax Management"
        subtitle="Centralized tax rates across regions, GST splits and HSN/SAC codes"
        actions={
          <Button onClick={() => { setEdit(null); setOpen(true); }} className="shadow-sm">
            <Plus className="h-4 w-4 mr-1.5" /> New Tax Rate
          </Button>
        }
        kpis={
          <>
            <KPIWidget label="Total Rates" value={stats.total} icon={Receipt} accent="revenue" format={n => n.toString()} />
            <KPIWidget label="Active" value={stats.active} icon={CheckCircle2} accent="collected" format={n => n.toString()} />
            <KPIWidget label="Regions" value={stats.regions} icon={Globe} accent="ai" format={n => n.toString()} />
            <KPIWidget label="Average Rate" value={stats.avgRate} icon={Percent} accent="pending" format={n => `${n.toFixed(1)}%`} />
          </>
        }
      />

      <SmartTable
        rows={filtered}
        columns={cols}
        loading={isLoading}
        rowKey={r => r.id}
        searchKeys={['name', 'hsn_sac_code', 'region'] as any}
        filterChips={chips}
        activeChip={chip}
        onChipChange={setChip}
        emptyTitle="No tax rates yet"
        emptyHint="Create a tax rate to start applying it across invoices and quotations."
      />

      {open && <Editor open={open} onClose={() => { setOpen(false); setEdit(null); }} initial={edit} />}
    </div>
  );
}
