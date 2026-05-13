import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Trash2 } from 'lucide-react';
import {
  useMarketBenchmarks, useSaveMarketBenchmark, useDeleteMarketBenchmark, type MarketBenchmark,
} from '@/hooks/useMarketBenchmarks';

const blank: Partial<MarketBenchmark> = {
  industry: '', region: '', currency: 'INR',
  market_avg_price: 0, market_min_price: 0, market_max_price: 0, competitive_price: 0,
};

const formatCurrency = (n: number, c = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0);

const MarketBenchmarksTab: React.FC = () => {
  const { data: rows = [], isLoading } = useMarketBenchmarks();
  const save = useSaveMarketBenchmark();
  const del = useDeleteMarketBenchmark();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<MarketBenchmark>>(blank);

  const edit = (r?: MarketBenchmark) => { setDraft(r ?? blank); setOpen(true); };
  const submit = async () => {
    await save.mutateAsync({ id: (draft as any).id, payload: draft });
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          Reference market prices used by the engine to compare your recommended price.
        </p>
        <Button onClick={() => edit()}><Plus className="h-4 w-4 mr-2" /> New Benchmark</Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Industry</TableHead>
              <TableHead>Region</TableHead>
              <TableHead>Customer Size</TableHead>
              <TableHead className="text-right">Market Min</TableHead>
              <TableHead className="text-right">Market Avg</TableHead>
              <TableHead className="text-right">Market Max</TableHead>
              <TableHead className="text-right">Competitive</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading…</TableCell></TableRow>}
            {!isLoading && rows.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No benchmarks yet.</TableCell></TableRow>}
            {rows.map(r => (
              <TableRow key={r.id}>
                <TableCell>{r.industry || '—'}</TableCell>
                <TableCell>{r.region || '—'}</TableCell>
                <TableCell>{r.customer_size || '—'}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.market_min_price), r.currency)}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">{formatCurrency(Number(r.market_avg_price), r.currency)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.market_max_price), r.currency)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(Number(r.competitive_price), r.currency)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => edit(r)}>Edit</Button>
                  <Button variant="ghost" size="icon" onClick={() => { if (confirm('Delete?')) del.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{(draft as any).id ? 'Edit' : 'New'} Market Benchmark</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Industry</Label><Input value={draft.industry || ''} onChange={e => setDraft({ ...draft, industry: e.target.value })} /></div>
            <div><Label>Region</Label><Input value={draft.region || ''} onChange={e => setDraft({ ...draft, region: e.target.value })} /></div>
            <div><Label>Customer Size</Label><Input value={draft.customer_size || ''} onChange={e => setDraft({ ...draft, customer_size: e.target.value })} placeholder="smb / mid_market / enterprise" /></div>
            <div><Label>Currency</Label><Input value={draft.currency || 'INR'} onChange={e => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} maxLength={3} /></div>
            <div><Label>Market Min</Label><Input type="number" value={draft.market_min_price ?? 0} onChange={e => setDraft({ ...draft, market_min_price: Number(e.target.value) })} /></div>
            <div><Label>Market Avg</Label><Input type="number" value={draft.market_avg_price ?? 0} onChange={e => setDraft({ ...draft, market_avg_price: Number(e.target.value) })} /></div>
            <div><Label>Market Max</Label><Input type="number" value={draft.market_max_price ?? 0} onChange={e => setDraft({ ...draft, market_max_price: Number(e.target.value) })} /></div>
            <div><Label>Competitive</Label><Input type="number" value={draft.competitive_price ?? 0} onChange={e => setDraft({ ...draft, competitive_price: Number(e.target.value) })} /></div>
            <div className="col-span-2"><Label>Source</Label><Input value={draft.source || ''} onChange={e => setDraft({ ...draft, source: e.target.value })} placeholder="Internal study, Gartner, etc." /></div>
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

export default MarketBenchmarksTab;
