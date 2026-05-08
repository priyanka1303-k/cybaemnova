import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useTaxRates, useSaveTaxRate, useDeleteTaxRate } from '@/hooks/useFinanceModules';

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
      <DialogContent>
        <DialogHeader><DialogTitle>{initial?.id ? 'Edit Tax Rate' : 'New Tax Rate'}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. GST 18%" /></div>
          <div><Label>Type</Label>
            <Select value={form.tax_type} onValueChange={v => setForm({ ...form, tax_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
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
  const { data = [] } = useTaxRates();
  const del = useDeleteTaxRate();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Tax Management</h2>
        <Button onClick={() => { setEdit(null); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Tax Rate</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Tax Rates ({data.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Region</TableHead><TableHead>Rate %</TableHead><TableHead>HSN/SAC</TableHead><TableHead>Active</TableHead><TableHead></TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((t: any) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell><Badge variant="outline">{t.tax_type}</Badge></TableCell>
                  <TableCell>{t.region}</TableCell>
                  <TableCell>{t.rate}%</TableCell>
                  <TableCell>{t.hsn_sac_code || '—'}</TableCell>
                  <TableCell>{t.is_active ? 'Yes' : 'No'}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => { setEdit(t); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => confirm('Delete?') && del.mutate(t.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No tax rates yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {open && <Editor open={open} onClose={() => setOpen(false)} initial={edit} />}
    </div>
  );
}
