import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Loader2, AlertTriangle, Inbox, TrendingDown, LogIn, LogOut, Edit3, Plus, RotateCcw, X, Package } from 'lucide-react';
import { format, formatDistanceToNow, subDays } from 'date-fns';

const LOW_STOCK_THRESHOLD = 5;

type LowItem = {
  id: string;
  item_name: string;
  sku: string | null;
  category: string;
  quantity: number;
  unit: string;
  location: string | null;
  status: string;
  updated_at: string;
};

type Activity = {
  id: string;
  inventory_id: string;
  action: string;
  quantity_before: number | null;
  quantity_after: number | null;
  delta: number | null;
  notes: string | null;
  performed_by: string | null;
  created_at: string;
};

const ACTION_META: Record<string, { icon: any; color: string; label: string }> = {
  created:        { icon: Plus,      color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30', label: 'Created' },
  stock_in:       { icon: LogIn,     color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',         label: 'Stock In' },
  stock_out:      { icon: LogOut,    color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30',      label: 'Stock Out' },
  updated:        { icon: Edit3,     color: 'text-slate-600 bg-slate-100 dark:bg-slate-800',         label: 'Updated' },
  status_changed: { icon: RotateCcw, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',   label: 'Status' },
  deleted:        { icon: X,         color: 'text-red-600 bg-red-100 dark:bg-red-900/30',            label: 'Deleted' },
};

interface Props {
  open: boolean;
  onClose: () => void;
}

const InventoryLowStockDrilldownDialog: React.FC<Props> = ({ open, onClose }) => {
  const { tenant } = useTenant();
  const [fromDate, setFromDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [toDate, setToDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const fromISO = new Date(fromDate + 'T00:00:00').toISOString();
  const toISO = new Date(toDate + 'T23:59:59').toISOString();

  // 1) All currently low-stock items in the tenant (irrespective of date; date range applies to timeline)
  const itemsQ = useQuery({
    queryKey: ['inv-drilldown-low-items', tenant?.id],
    enabled: open && !!tenant?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('procurement_inventory')
        .select('id, item_name, sku, category, quantity, unit, location, status, updated_at')
        .lte('quantity', LOW_STOCK_THRESHOLD)
        .order('quantity', { ascending: true })
        .order('item_name', { ascending: true });
      if (error) throw error;
      return (data || []) as LowItem[];
    },
  });

  const items = itemsQ.data || [];

  // Auto-pick first item when list loads
  React.useEffect(() => {
    if (open && items.length && !selectedItemId) setSelectedItemId(items[0].id);
    if (open && !items.length) setSelectedItemId(null);
  }, [open, items, selectedItemId]);

  // 2) Timeline for the selected item within date range
  const timelineQ = useQuery({
    queryKey: ['inv-drilldown-timeline', selectedItemId, fromISO, toISO],
    enabled: open && !!selectedItemId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('procurement_inventory_activity')
        .select('id, inventory_id, action, quantity_before, quantity_after, delta, notes, performed_by, created_at')
        .eq('inventory_id', selectedItemId!)
        .gte('created_at', fromISO)
        .lte('created_at', toISO)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as Activity[];
    },
  });

  const timeline = timelineQ.data || [];

  const totals = useMemo(() => {
    let inQty = 0, outQty = 0;
    for (const r of timeline) {
      const d = Number(r.delta || 0);
      if (d > 0) inQty += d;
      if (d < 0) outQty += Math.abs(d);
    }
    return { inQty, outQty, events: timeline.length };
  }, [timeline]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-amber-500" />
            Low-stock drilldown
          </DialogTitle>
        </DialogHeader>

        {/* Date range */}
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label className="text-xs">From</Label>
            <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-40" />
          </div>
          <div>
            <Label className="text-xs">To</Label>
            <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-40" />
          </div>
          <div className="flex gap-1 ml-auto text-xs">
            {[7, 30, 90].map(d => (
              <Button key={d} size="sm" variant="outline" onClick={() => { setFromDate(format(subDays(new Date(), d), 'yyyy-MM-dd')); setToDate(format(new Date(), 'yyyy-MM-dd')); }}>
                Last {d}d
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-2">
          {/* Left: low-stock items list */}
          <div className="md:col-span-2 border rounded-lg overflow-hidden">
            <div className="p-2 border-b bg-muted/40 text-xs font-medium flex items-center justify-between">
              <span>Low-stock items (≤ {LOW_STOCK_THRESHOLD})</span>
              <Badge variant="outline">{items.length}</Badge>
            </div>
            <ScrollArea className="h-[420px]">
              {itemsQ.isLoading ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
              ) : itemsQ.isError ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                  <span className="text-sm">Failed to load items.</span>
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
                  <Inbox className="h-8 w-8 opacity-50" />
                  <span className="text-sm">No items at or below the threshold.</span>
                </div>
              ) : (
                <ul className="divide-y">
                  {items.map(it => {
                    const active = it.id === selectedItemId;
                    return (
                      <li key={it.id}>
                        <button onClick={() => setSelectedItemId(it.id)} className={`w-full text-left p-3 hover:bg-muted/50 transition-colors ${active ? 'bg-primary/10' : ''}`}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-medium truncate">{it.item_name}</div>
                              <div className="text-[11px] text-muted-foreground truncate">{it.sku || '—'} · {it.category?.replace(/_/g, ' ')}{it.location ? ' · ' + it.location : ''}</div>
                            </div>
                            <Badge variant="outline" className="gap-1 shrink-0 border-amber-300 text-amber-700 dark:text-amber-300">
                              <Package className="h-3 w-3" />{it.quantity} {it.unit}
                            </Badge>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </ScrollArea>
          </div>

          {/* Right: timeline */}
          <div className="md:col-span-3 border rounded-lg overflow-hidden flex flex-col">
            <div className="p-2 border-b bg-muted/40 text-xs flex flex-wrap items-center gap-2">
              <span className="font-medium">Stock-in / out timeline</span>
              <Badge variant="outline" className="gap-1"><LogIn className="h-3 w-3 text-blue-500" /> +{totals.inQty}</Badge>
              <Badge variant="outline" className="gap-1"><LogOut className="h-3 w-3 text-amber-500" /> −{totals.outQty}</Badge>
              <Badge variant="outline">{totals.events} events</Badge>
            </div>
            <ScrollArea className="h-[420px]">
              {!selectedItemId ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
                  <Inbox className="h-8 w-8 opacity-50" />
                  <span className="text-sm">Select an item to see its timeline.</span>
                </div>
              ) : timelineQ.isLoading ? (
                <div className="flex items-center justify-center py-16 text-muted-foreground gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
              ) : timelineQ.isError ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                  <span className="text-sm">Failed to load timeline.</span>
                </div>
              ) : timeline.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
                  <Inbox className="h-8 w-8 opacity-50" />
                  <span className="text-sm">No activity in this range.</span>
                </div>
              ) : (
                <div className="p-4 space-y-3">
                  {timeline.map(ev => {
                    const meta = ACTION_META[ev.action] || ACTION_META.updated;
                    const Icon = meta.icon;
                    const delta = Number(ev.delta || 0);
                    return (
                      <div key={ev.id} className="flex gap-3">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${meta.color}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium">{meta.label}</span>
                            {delta !== 0 && (
                              <Badge variant="outline" className={delta > 0 ? 'text-emerald-600' : 'text-amber-600'}>
                                {delta > 0 ? '+' : ''}{delta}
                              </Badge>
                            )}
                            {ev.quantity_before != null && ev.quantity_after != null && (
                              <span className="text-xs text-muted-foreground">{ev.quantity_before} → {ev.quantity_after}</span>
                            )}
                          </div>
                          {ev.notes && <div className="text-xs text-muted-foreground mt-0.5">{ev.notes}</div>}
                          <div className="text-[11px] text-muted-foreground mt-0.5" title={format(new Date(ev.created_at), 'PPpp')}>
                            {formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InventoryLowStockDrilldownDialog;
