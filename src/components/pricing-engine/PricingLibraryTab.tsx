import React, { useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { usePricingLibrary, useSavePricingLibraryItem, useDeletePricingLibraryItem, type PricingLibraryItem } from '@/hooks/usePricingLibrary';
import { CATEGORY_LABELS, CATEGORY_ORDER, type PricingCategory } from '@/lib/pricing/costEngine';
import { exportLibraryToCsv, parseLibraryCsv, downloadCsv } from '@/lib/pricing/csvIO';

const blank: Partial<PricingLibraryItem> = {
  category: 'manpower', name: '', unit: 'unit', default_cost: 0, default_markup_percent: 20, currency: 'INR', is_active: true,
};

const PricingLibraryTab: React.FC = () => {
  const { data: items = [], isLoading } = usePricingLibrary();
  const save = useSavePricingLibraryItem();
  const del = useDeletePricingLibraryItem();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<PricingLibraryItem>>(blank);
  const fileRef = useRef<HTMLInputElement>(null);

  const edit = (it?: PricingLibraryItem) => { setDraft(it ?? blank); setOpen(true); };
  const submit = async () => {
    await save.mutateAsync({ id: draft.id, payload: draft });
    setOpen(false);
  };

  const handleExport = () => {
    if (!items.length) { toast.error('Library is empty'); return; }
    const csv = exportLibraryToCsv(items.map(i => ({
      category: i.category, name: i.name, description: i.description ?? '',
      unit: i.unit, default_cost: Number(i.default_cost),
      default_markup_percent: Number(i.default_markup_percent),
      currency: i.currency, vendor: i.vendor ?? '',
    })));
    downloadCsv(`pricing-library-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const rows = parseLibraryCsv(text);
      if (!rows.length) { toast.error('No rows found'); return; }
      let ok = 0, fail = 0;
      for (const r of rows) {
        if (!r.name || !r.category) { fail++; continue; }
        try {
          await save.mutateAsync({ payload: {
            category: r.category as PricingCategory,
            name: r.name,
            description: r.description || null,
            unit: r.unit || 'unit',
            default_cost: Number(r.default_cost) || 0,
            default_markup_percent: Number(r.default_markup_percent) || 0,
            currency: r.currency || 'INR',
            vendor: r.vendor || null,
            is_active: true,
          } as any });
          ok++;
        } catch { fail++; }
      }
      toast.success(`Imported ${ok} item${ok !== 1 ? 's' : ''}${fail ? ` · ${fail} failed` : ''}`);
    } catch (e: any) {
      toast.error(`Import failed: ${e.message}`);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <p className="text-sm text-muted-foreground">Reusable cost catalog grouped by category. Import or export as CSV.</p>
        <div className="flex gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleImport(f); }}
          />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" /> Import CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </Button>
          <Button onClick={() => edit()}><Plus className="h-4 w-4 mr-2" /> New Item</Button>
        </div>
      </div>

      {CATEGORY_ORDER.map(cat => {
        const rows = items.filter(i => i.category === cat);
        if (rows.length === 0) return null;
        return (
          <Card key={cat}>
            <div className="px-4 py-2 border-b font-medium text-sm">{CATEGORY_LABELS[cat]} <span className="text-xs text-muted-foreground ml-2">({rows.length})</span></div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="text-right">Default Cost</TableHead>
                  <TableHead className="text-right">Markup %</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.unit}</TableCell>
                    <TableCell>{r.vendor || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.currency} {Number(r.default_cost).toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{Number(r.default_markup_percent)}%</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => edit(r)}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { if (confirm('Delete?')) del.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        );
      })}
      {!isLoading && items.length === 0 && (
        <Card className="p-8 text-center text-muted-foreground">No library items yet. Create your first one.</Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{draft.id ? 'Edit' : 'New'} Library Item</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Name</Label>
              <Input value={draft.name || ''} onChange={e => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={draft.category} onValueChange={(v: PricingCategory) => setDraft({ ...draft, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORY_ORDER.map(c => <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Unit</Label><Input value={draft.unit || ''} onChange={e => setDraft({ ...draft, unit: e.target.value })} /></div>
            <div><Label>Default Cost</Label><Input type="number" value={draft.default_cost ?? 0} onChange={e => setDraft({ ...draft, default_cost: Number(e.target.value) })} /></div>
            <div><Label>Default Markup %</Label><Input type="number" value={draft.default_markup_percent ?? 0} onChange={e => setDraft({ ...draft, default_markup_percent: Number(e.target.value) })} /></div>
            <div><Label>Currency</Label><Input value={draft.currency || 'INR'} onChange={e => setDraft({ ...draft, currency: e.target.value })} /></div>
            <div><Label>Vendor</Label><Input value={draft.vendor || ''} onChange={e => setDraft({ ...draft, vendor: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PricingLibraryTab;
