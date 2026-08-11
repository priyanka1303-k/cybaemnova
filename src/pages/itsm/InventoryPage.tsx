import React, { useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Warehouse, Plus, Search, Loader2, RotateCcw, AlertTriangle, Inbox, FilterX,
  ArrowUp, ArrowDown, ArrowUpDown, ChevronLeft, ChevronRight, Pencil, Trash2,
  PackageMinus, PackagePlus, ShieldAlert, Package, TrendingDown, DollarSign, Boxes,
  History, Clock, LogIn, LogOut, Edit3, X, Download, Bell, CloudDownload,
} from 'lucide-react';
import InventoryAlertSettingsDialog from '@/components/itsm/InventoryAlertSettingsDialog';
import InventoryExportJobsDialog from '@/components/itsm/InventoryExportJobsDialog';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { useDeliveryRBAC } from '@/hooks/useDeliveryRBAC';
import { format, formatDistanceToNow } from 'date-fns';

type InvRow = {
  id: string;
  tenant_id: string;
  item_name: string;
  item_description: string | null;
  category: string;
  sku: string | null;
  quantity: number;
  unit: string;
  unit_cost: number | null;
  total_value: number | null;
  location: string | null;
  status: string;
  notes: string | null;
  updated_at: string;
  created_at: string;
};

type SortKey = 'item_name' | 'category' | 'quantity' | 'unit_cost' | 'updated_at';

const STATUS_OPTIONS = ['in_stock', 'assigned', 'consumed', 'returned', 'damaged'] as const;
const CATEGORY_PRESETS = ['general', 'hardware', 'software', 'consumable', 'accessory', 'spare_part'];

const statusColors: Record<string, string> = {
  in_stock: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  assigned: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  consumed: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  returned: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  damaged: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const LOW_STOCK_THRESHOLD = 5;
const PAGE_SIZE = 25;

const SortableHead: React.FC<{
  label: string;
  k: SortKey;
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
  onSort: (k: SortKey) => void;
  className?: string;
}> = ({ label, k, sortKey, sortDir, onSort, className }) => {
  const active = sortKey === k;
  const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <TableHead className={className}>
      <button
        onClick={() => onSort(k)}
        className="inline-flex items-center gap-1 font-semibold hover:text-primary transition-colors"
      >
        {label}
        <Icon className={`h-3.5 w-3.5 ${active ? 'text-primary' : 'text-muted-foreground/60'}`} />
      </button>
    </TableHead>
  );
};

const emptyForm = {
  item_name: '',
  category: 'general',
  sku: '',
  quantity: 0,
  unit: 'pcs',
  unit_cost: 0,
  location: '',
  status: 'in_stock',
  item_description: '',
  notes: '',
};

const InventoryPage: React.FC = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { canManage, role } = useDeliveryRBAC();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('updated_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [lowOnly, setLowOnly] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<InvRow | null>(null);
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);

  const [adjustRow, setAdjustRow] = useState<InvRow | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(0);
  const [adjustMode, setAdjustMode] = useState<'in' | 'out'>('in');
  const [adjustNote, setAdjustNote] = useState('');

  const [deleteRow, setDeleteRow] = useState<InvRow | null>(null);
  const [historyRow, setHistoryRow] = useState<InvRow | null>(null);
  const [alertSettingsOpen, setAlertSettingsOpen] = useState(false);
  const [asyncExportOpen, setAsyncExportOpen] = useState(false);


  React.useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search.trim().toLowerCase()); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  React.useEffect(() => { setPage(0); }, [categoryFilter, statusFilter, sortKey, sortDir, lowOnly]);

  const onSort = (k: SortKey) => {
    if (sortKey === k) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(k); setSortDir('asc'); }
  };

  const buildFilteredQuery = (opts?: { forExport?: boolean }) => {
    let q = supabase
      .from('procurement_inventory')
      .select(
        'id, tenant_id, item_name, item_description, category, sku, quantity, unit, unit_cost, total_value, location, status, notes, updated_at, created_at',
        opts?.forExport ? {} : { count: 'exact' }
      );
    if (categoryFilter !== 'all') q = q.eq('category', categoryFilter);
    if (statusFilter !== 'all') q = q.eq('status', statusFilter);
    if (lowOnly) q = q.lte('quantity', LOW_STOCK_THRESHOLD);
    if (debouncedSearch) q = q.or(`item_name.ilike.%${debouncedSearch}%,sku.ilike.%${debouncedSearch}%,location.ilike.%${debouncedSearch}%`);
    q = q.order(sortKey, { ascending: sortDir === 'asc' });
    return q;
  };

  const listQuery = useQuery({
    queryKey: ['itsm-inventory', tenant?.id, debouncedSearch, categoryFilter, statusFilter, lowOnly, sortKey, sortDir, page],
    queryFn: async () => {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error, count } = await buildFilteredQuery().range(from, to);
      if (error) throw error;
      return { rows: (data || []) as InvRow[], count: count || 0 };
    },
    enabled: !!tenant?.id,
  });

  const statsQuery = useQuery({
    queryKey: ['itsm-inventory-stats', tenant?.id],
    queryFn: async () => {
      const [total, inStock, low, valueRes] = await Promise.all([
        supabase.from('procurement_inventory').select('id', { count: 'exact', head: false }),
        supabase.from('procurement_inventory').select('id', { count: 'exact', head: false }).eq('status', 'in_stock'),
        supabase.from('procurement_inventory').select('id', { count: 'exact', head: false }).lte('quantity', LOW_STOCK_THRESHOLD).eq('status', 'in_stock'),
        supabase.from('procurement_inventory').select('total_value'),
      ]);
      const totalValue = (valueRes.data || []).reduce((s: number, r: any) => s + Number(r.total_value || 0), 0);
      return {
        total: total.count || 0,
        inStock: inStock.count || 0,
        low: low.count || 0,
        totalValue,
      };
    },
    enabled: !!tenant?.id,
  });

  const categoriesQuery = useQuery({
    queryKey: ['itsm-inventory-categories', tenant?.id],
    queryFn: async () => {
      const { data } = await supabase.from('procurement_inventory').select('category');
      const set = new Set<string>(CATEGORY_PRESETS);
      (data || []).forEach((r: any) => r.category && set.add(r.category));
      return Array.from(set).sort();
    },
    enabled: !!tenant?.id,
  });

  React.useEffect(() => {
    if (listQuery.isError) toast({ title: 'Failed to load inventory', description: (listQuery.error as any)?.message || 'Please retry.', variant: 'destructive' });
  }, [listQuery.isError, listQuery.error, toast]);

  const upsertMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (!tenant?.id) throw new Error('Missing tenant');
      if (editing) {
        const { error } = await supabase.from('procurement_inventory').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from('procurement_inventory').insert({ ...payload, tenant_id: tenant.id, created_by: user?.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itsm-inventory'] });
      qc.invalidateQueries({ queryKey: ['itsm-inventory-stats'] });
      qc.invalidateQueries({ queryKey: ['itsm-inventory-categories'] });
      toast({ title: editing ? 'Item updated' : 'Item added', description: form.item_name });
      setOpenForm(false); setEditing(null); setForm(emptyForm);
    },
    onError: (e: any) => toast({ title: 'Save failed', description: e?.message || 'Please try again.', variant: 'destructive' }),
  });

  const adjustMutation = useMutation({
    mutationFn: async () => {
      if (!adjustRow) throw new Error('No row selected');
      const magnitude = Math.abs(Number(adjustDelta) || 0);
      if (magnitude <= 0) throw new Error('Enter a quantity greater than zero');
      const delta = adjustMode === 'in' ? magnitude : -magnitude;
      const currentQty = Number(adjustRow.quantity) || 0;
      const newQty = currentQty + delta;
      if (newQty < 0) {
        throw new Error(`Cannot remove ${magnitude} ${adjustRow.unit} — only ${currentQty} in stock.`);
      }
      const stamp = `[${format(new Date(), 'yyyy-MM-dd HH:mm')}] ${adjustMode === 'in' ? 'Stock In' : 'Stock Out'} ${magnitude} ${adjustRow.unit}${adjustNote ? ' — ' + adjustNote : ''}`;
      const notes = adjustRow.notes ? `${adjustRow.notes}\n${stamp}` : stamp;
      const { error } = await supabase
        .from('procurement_inventory')
        .update({
          quantity: newQty,
          notes,
          status: newQty === 0 ? 'consumed' : (adjustRow.status === 'consumed' ? 'in_stock' : adjustRow.status),
        })
        .eq('id', adjustRow.id);
      if (error) {
        // Map server-side non-negative trigger error to a friendly message
        if ((error as any).code === '23514' || /negative/i.test(error.message)) {
          throw new Error('Server rejected: inventory quantity cannot go below zero.');
        }
        if ((error as any).code === '42501' || /row-level security/i.test(error.message)) {
          throw new Error('You do not have permission to adjust stock.');
        }
        throw error;
      }
      return { newQty, prevQty: currentQty, itemId: adjustRow.id };
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['itsm-inventory'] });
      qc.invalidateQueries({ queryKey: ['itsm-inventory-stats'] });
      qc.invalidateQueries({ queryKey: ['itsm-inventory-activity'] });
      toast({ title: 'Stock adjusted', description: `${adjustMode === 'in' ? '+' : '−'}${Math.abs(adjustDelta)} ${adjustRow?.unit || ''}` });
      // Only notify when the item CROSSES from above threshold to at/below threshold.
      // Prevents repeat alerts on each subsequent stock-out while already low.
      if (result && result.prevQty > LOW_STOCK_THRESHOLD && result.newQty <= LOW_STOCK_THRESHOLD) {
        supabase.functions.invoke('inventory-low-stock-notify', {
          body: { item_id: result.itemId, previous_quantity: result.prevQty, new_quantity: result.newQty },
        }).catch((err) => console.error('low-stock notify failed:', err));
      }
      setAdjustRow(null); setAdjustDelta(0); setAdjustNote('');
    },
    onError: (e: any) => toast({ title: 'Adjustment blocked', description: e?.message || 'Please try again.', variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!deleteRow) throw new Error('No row');
      const { error } = await supabase.from('procurement_inventory').delete().eq('id', deleteRow.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itsm-inventory'] });
      qc.invalidateQueries({ queryKey: ['itsm-inventory-stats'] });
      toast({ title: 'Item deleted' });
      setDeleteRow(null);
    },
    onError: (e: any) => toast({ title: 'Delete failed', description: e?.message, variant: 'destructive' }),
  });

  const openCreate = () => {
    if (!canManage) { toast({ title: 'Read-only', description: `Role "${role || 'user'}" cannot create items.`, variant: 'destructive' }); return; }
    setEditing(null); setForm(emptyForm); setOpenForm(true);
  };
  const openEdit = (row: InvRow) => {
    if (!canManage) { toast({ title: 'Read-only', description: `Role "${role || 'user'}" cannot edit items.`, variant: 'destructive' }); return; }
    setEditing(row);
    setForm({
      item_name: row.item_name || '',
      category: row.category || 'general',
      sku: row.sku || '',
      quantity: Number(row.quantity || 0),
      unit: row.unit || 'pcs',
      unit_cost: Number(row.unit_cost || 0),
      location: row.location || '',
      status: row.status || 'in_stock',
      item_description: row.item_description || '',
      notes: row.notes || '',
    });
    setOpenForm(true);
  };

  const submitForm = () => {
    if (!form.item_name.trim()) { toast({ title: 'Item name required', variant: 'destructive' }); return; }
    upsertMutation.mutate({
      item_name: form.item_name.trim(),
      category: form.category || 'general',
      sku: form.sku?.trim() || null,
      quantity: Number(form.quantity) || 0,
      unit: form.unit || 'pcs',
      unit_cost: Number(form.unit_cost) || 0,
      location: form.location?.trim() || null,
      status: form.status || 'in_stock',
      item_description: form.item_description?.trim() || null,
      notes: form.notes?.trim() || null,
    });
  };

  const rows = listQuery.data?.rows || [];
  const totalCount = listQuery.data?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const from = totalCount === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min(totalCount, (page + 1) * PAGE_SIZE);

  const filtersActive = !!debouncedSearch || categoryFilter !== 'all' || statusFilter !== 'all' || lowOnly;

  const exportCsv = async () => {
    try {
      setExporting(true);
      const { data, error } = await buildFilteredQuery({ forExport: true }).limit(10000);
      if (error) throw error;
      const rows = (data || []) as InvRow[];
      if (!rows.length) { toast({ title: 'Nothing to export', description: 'No rows match current filters.' }); return; }
      const headers = ['Item Name','SKU','Category','Quantity','Unit','Unit Cost','Total Value','Location','Status','Description','Notes','Updated At'];
      const esc = (v: any) => {
        const s = v == null ? '' : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [headers.join(',')].concat(
        rows.map(r => [r.item_name, r.sku, r.category, r.quantity, r.unit, r.unit_cost, r.total_value, r.location, r.status, r.item_description, r.notes, r.updated_at].map(esc).join(','))
      );
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory-${format(new Date(), 'yyyyMMdd-HHmm')}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      toast({ title: 'Exported', description: `${rows.length} row${rows.length === 1 ? '' : 's'} downloaded.` });
    } catch (e: any) {
      toast({ title: 'Export failed', description: e?.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  const money = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

  const stats = statsQuery.data || { total: 0, inStock: 0, low: 0, totalValue: 0 };

  return (
    <MainLayout>
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center">
              <Warehouse className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
              <p className="text-sm text-muted-foreground">Stock levels, consumables and spare parts</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!canManage && (
              <Badge variant="outline" className="gap-1"><ShieldAlert className="h-3 w-3" /> Read-only ({role || 'user'})</Badge>
            )}
            <Button variant="outline" onClick={() => setAlertSettingsOpen(true)} className="gap-2" aria-label="Alert settings">
              <Bell className="h-4 w-4" /> Alerts
            </Button>
            <Button variant="outline" onClick={exportCsv} disabled={exporting} className="gap-2" aria-label="Export CSV">
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => setAsyncExportOpen(true)} className="gap-2" aria-label="Background export">
              <CloudDownload className="h-4 w-4" /> Async Export
            </Button>
            <Button onClick={openCreate} disabled={!canManage} className="gap-2" aria-label="Add inventory item">
              <Plus className="h-4 w-4" /> Add Item
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard icon={<Boxes className="h-5 w-5 text-blue-500" />} label="Total Items" value={stats.total} />
          <StatCard icon={<Package className="h-5 w-5 text-emerald-500" />} label="In Stock" value={stats.inStock} />
          <button type="button" onClick={() => setLowOnly(v => !v)} className="text-left focus:outline-none focus:ring-2 focus:ring-primary rounded-lg" aria-pressed={lowOnly} aria-label="Filter low stock items">
            <StatCard icon={<TrendingDown className="h-5 w-5 text-amber-500" />} label={`Low Stock (≤${LOW_STOCK_THRESHOLD})`} value={stats.low} tone={stats.low > 0 ? 'warn' : undefined} active={lowOnly} />
          </button>
          <StatCard icon={<DollarSign className="h-5 w-5 text-primary" />} label="Total Value" value={money(stats.totalValue)} />
        </div>

        {/* Active Filter Chips */}
        {(lowOnly || categoryFilter !== 'all' || statusFilter !== 'all' || debouncedSearch) && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">Filters:</span>
            {lowOnly && (
              <Badge variant="secondary" className="gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                <TrendingDown className="h-3 w-3" /> Low Stock ≤ {LOW_STOCK_THRESHOLD}
                <button onClick={() => setLowOnly(false)} className="ml-1 hover:opacity-70" aria-label="Remove low-stock filter"><X className="h-3 w-3" /></button>
              </Badge>
            )}
            {categoryFilter !== 'all' && (
              <Badge variant="secondary" className="gap-1 capitalize">
                {categoryFilter.replace(/_/g, ' ')}
                <button onClick={() => setCategoryFilter('all')} className="ml-1 hover:opacity-70" aria-label="Remove category filter"><X className="h-3 w-3" /></button>
              </Badge>
            )}
            {statusFilter !== 'all' && (
              <Badge variant="secondary" className="gap-1">
                {statusFilter.replace('_', ' ')}
                <button onClick={() => setStatusFilter('all')} className="ml-1 hover:opacity-70" aria-label="Remove status filter"><X className="h-3 w-3" /></button>
              </Badge>
            )}
            {debouncedSearch && (
              <Badge variant="secondary" className="gap-1">
                “{debouncedSearch}”
                <button onClick={() => setSearch('')} className="ml-1 hover:opacity-70" aria-label="Remove search filter"><X className="h-3 w-3" /></button>
              </Badge>
            )}
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardContent className="p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, SKU or location…" className="pl-9" />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="md:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {(categoriesQuery.data || CATEGORY_PRESETS).map(c => (
                  <SelectItem key={c} value={c}>{c.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="md:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {STATUS_OPTIONS.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}
              </SelectContent>
            </Select>
            {filtersActive && (
              <Button variant="ghost" onClick={() => { setSearch(''); setCategoryFilter('all'); setStatusFilter('all'); setLowOnly(false); }} className="gap-2">
                <FilterX className="h-4 w-4" /> Clear
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {listQuery.isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="text-sm">Loading inventory…</span>
              </div>
            ) : listQuery.isError ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <AlertTriangle className="h-8 w-8 text-destructive" />
                <span className="text-sm">Could not load inventory.</span>
                <Button variant="outline" size="sm" onClick={() => listQuery.refetch()} className="gap-2">
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </Button>
              </div>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
                <Inbox className="h-10 w-10 opacity-50" />
                <span className="text-sm font-medium">{filtersActive ? 'No items match your filters' : 'No inventory items yet'}</span>
                <span className="text-xs">{filtersActive ? 'Try clearing filters.' : 'Add your first item to get started.'}</span>
                {!filtersActive && canManage && (
                  <Button size="sm" onClick={openCreate} className="mt-2 gap-2"><Plus className="h-3.5 w-3.5" /> Add Item</Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortableHead label="Item" k="item_name" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                      <TableHead>SKU</TableHead>
                      <SortableHead label="Category" k="category" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                      <SortableHead label="Qty" k="quantity" sortKey={sortKey} sortDir={sortDir} onSort={onSort} className="text-right" />
                      <SortableHead label="Unit Cost" k="unit_cost" sortKey={sortKey} sortDir={sortDir} onSort={onSort} className="text-right" />
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <SortableHead label="Updated" k="updated_at" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(r => {
                      const low = Number(r.quantity) <= LOW_STOCK_THRESHOLD && r.status === 'in_stock';
                      return (
                        <TableRow key={r.id}>
                          <TableCell>
                            <div className="font-medium">{r.item_name}</div>
                            {r.item_description && <div className="text-xs text-muted-foreground line-clamp-1">{r.item_description}</div>}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{r.sku || '—'}</TableCell>
                          <TableCell><Badge variant="outline" className="capitalize">{(r.category || 'general').replace(/_/g, ' ')}</Badge></TableCell>
                          <TableCell className="text-right">
                            <span className={low ? 'text-amber-600 font-semibold' : ''}>{Number(r.quantity)}</span>
                            <span className="text-xs text-muted-foreground ml-1">{r.unit}</span>
                          </TableCell>
                          <TableCell className="text-right">{money(Number(r.unit_cost || 0))}</TableCell>
                          <TableCell className="text-right font-medium">{money(Number(r.total_value || 0))}</TableCell>
                          <TableCell className="text-xs">{r.location || '—'}</TableCell>
                          <TableCell>
                            <Badge className={statusColors[r.status] || ''} variant="secondary">{r.status.replace('_', ' ')}</Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{format(new Date(r.updated_at), 'dd MMM yyyy')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button size="sm" variant="ghost" title="History" onClick={() => setHistoryRow(r)}>
                                <History className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="ghost" disabled={!canManage} title="Adjust stock" onClick={() => { setAdjustRow(r); setAdjustMode('in'); setAdjustDelta(0); setAdjustNote(''); }}>
                                <PackagePlus className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="ghost" disabled={!canManage} title="Edit" onClick={() => openEdit(r)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="ghost" disabled={!canManage} title="Delete" onClick={() => setDeleteRow(r)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination */}
            {rows.length > 0 && (
              <div className="flex items-center justify-between border-t p-3 text-sm">
                <span className="text-muted-foreground">Showing {from}–{to} of {totalCount}</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground">Page {page + 1} / {totalPages}</span>
                  <Button size="sm" variant="outline" disabled={page + 1 >= totalPages} onClick={() => setPage(p => p + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={openForm} onOpenChange={(o) => { setOpenForm(o); if (!o) { setEditing(null); setForm(emptyForm); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Item' : 'Add Inventory Item'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Item Name *</Label>
              <Input value={form.item_name} onChange={e => setForm(f => ({ ...f, item_name: e.target.value }))} />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(categoriesQuery.data || CATEGORY_PRESETS).map(c => <SelectItem key={c} value={c}>{c.replace(/_/g, ' ')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>SKU</Label>
              <Input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} />
            </div>
            <div>
              <Label>Quantity</Label>
              <Input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>Unit</Label>
              <Input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="pcs, box, kg…" />
            </div>
            <div>
              <Label>Unit Cost</Label>
              <Input type="number" value={form.unit_cost} onChange={e => setForm(f => ({ ...f, unit_cost: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Location</Label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Warehouse / rack / room" />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea rows={2} value={form.item_description} onChange={e => setForm(f => ({ ...f, item_description: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button onClick={submitForm} disabled={upsertMutation.isPending} className="gap-2">
              {upsertMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save Changes' : 'Add Item'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock */}
      <Dialog open={!!adjustRow} onOpenChange={(o) => !o && setAdjustRow(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Stock — {adjustRow?.item_name}</DialogTitle>
          </DialogHeader>
          {adjustRow && (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">Current: <span className="font-medium text-foreground">{Number(adjustRow.quantity)} {adjustRow.unit}</span></div>
              <div className="flex gap-2">
                <Button variant={adjustMode === 'in' ? 'default' : 'outline'} className="flex-1 gap-2" onClick={() => setAdjustMode('in')}>
                  <PackagePlus className="h-4 w-4" /> Stock In
                </Button>
                <Button variant={adjustMode === 'out' ? 'default' : 'outline'} className="flex-1 gap-2" onClick={() => setAdjustMode('out')}>
                  <PackageMinus className="h-4 w-4" /> Stock Out
                </Button>
              </div>
              <div>
                <Label>Quantity to {adjustMode === 'in' ? 'add' : 'remove'}</Label>
                <Input type="number" value={adjustDelta} onChange={e => setAdjustDelta(Number(e.target.value))} min={0} />
              </div>
              <div>
                <Label>Reason / Note</Label>
                <Input value={adjustNote} onChange={e => setAdjustNote(e.target.value)} placeholder="e.g. Issued to project X" />
              </div>
              <div className="text-xs text-muted-foreground">
                New quantity will be <span className="font-medium text-foreground">{Number(adjustRow.quantity) + (adjustMode === 'in' ? Math.abs(adjustDelta) : -Math.abs(adjustDelta))} {adjustRow.unit}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustRow(null)}>Cancel</Button>
            <Button onClick={() => adjustMutation.mutate()} disabled={adjustMutation.isPending || adjustDelta <= 0} className="gap-2">
              {adjustMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete inventory item?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently remove <span className="font-medium text-foreground">{deleteRow?.item_name}</span> from inventory.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteRow(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isPending} className="gap-2">
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Timeline */}
      <InventoryHistoryDialog row={historyRow} onClose={() => setHistoryRow(null)} />

      {/* Alert settings & async export */}
      <InventoryAlertSettingsDialog open={alertSettingsOpen} onClose={() => setAlertSettingsOpen(false)} canManage={canManage} />
      <InventoryExportJobsDialog
        open={asyncExportOpen}
        onClose={() => setAsyncExportOpen(false)}
        currentFilters={{ search: debouncedSearch, category: categoryFilter, status: statusFilter, lowOnly, lowThreshold: LOW_STOCK_THRESHOLD, sortKey, sortDir }}
        userEmail={user?.email || ''}
      />
    </MainLayout>
  );
};

const ACTION_META: Record<string, { icon: any; color: string; label: string }> = {
  created:        { icon: Plus,        color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30', label: 'Created' },
  stock_in:       { icon: LogIn,       color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',           label: 'Stock In' },
  stock_out:      { icon: LogOut,      color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30',        label: 'Stock Out' },
  updated:        { icon: Edit3,       color: 'text-slate-600 bg-slate-100 dark:bg-slate-800',           label: 'Updated' },
  status_changed: { icon: RotateCcw,   color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',    label: 'Status Changed' },
  deleted:        { icon: X,           color: 'text-red-600 bg-red-100 dark:bg-red-900/30',              label: 'Deleted' },
};

const InventoryHistoryDialog: React.FC<{ row: InvRow | null; onClose: () => void }> = ({ row, onClose }) => {
  const { toast } = useToast();
  const q = useQuery({
    queryKey: ['itsm-inventory-activity', row?.id],
    queryFn: async () => {
      if (!row) return [];
      const { data, error } = await supabase
        .from('procurement_inventory_activity')
        .select('id, action, quantity_before, quantity_after, delta, performed_by, notes, metadata, created_at')
        .eq('inventory_id', row.id)
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      const performerIds = Array.from(new Set((data || []).map((r: any) => r.performed_by).filter(Boolean)));
      let perfMap = new Map<string, string>();
      if (performerIds.length) {
        const { data: profs } = await supabase.from('profiles').select('id, full_name, email').in('id', performerIds);
        perfMap = new Map((profs || []).map((p: any) => [p.id, p.full_name || p.email || 'Unknown']));
      }
      return (data || []).map((e: any) => ({ ...e, performer: e.performed_by ? (perfMap.get(e.performed_by) || 'Unknown') : 'System' }));
    },
    enabled: !!row,
  });

  React.useEffect(() => {
    if (q.isError) toast({ title: 'Failed to load history', description: (q.error as any)?.message, variant: 'destructive' });
  }, [q.isError, q.error, toast]);

  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4" /> Activity — {row?.item_name}
          </DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto -mx-2 px-2">
          {q.isLoading ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-xs">Loading history…</span>
            </div>
          ) : q.isError ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
              <AlertTriangle className="h-6 w-6 text-destructive" />
              <span className="text-xs">Could not load history.</span>
              <Button size="sm" variant="outline" onClick={() => q.refetch()} className="gap-2">
                <RotateCcw className="h-3.5 w-3.5" /> Retry
              </Button>
            </div>
          ) : (q.data || []).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
              <Inbox className="h-6 w-6 opacity-50" />
              <span className="text-xs">No activity yet.</span>
            </div>
          ) : (
            <ol className="relative border-l border-border ml-3 py-2 space-y-4">
              {(q.data || []).map((e: any) => {
                const meta = ACTION_META[e.action] || ACTION_META.updated;
                const Icon = meta.icon;
                return (
                  <li key={e.id} className="ml-4">
                    <span className={`absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-background ${meta.color}`}>
                      <Icon className="h-3 w-3" />
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{meta.label}</span>
                      {e.delta != null && Number(e.delta) !== 0 && (
                        <Badge variant="outline" className={Number(e.delta) > 0 ? 'text-emerald-600 border-emerald-300' : 'text-amber-600 border-amber-300'}>
                          {Number(e.delta) > 0 ? '+' : ''}{Number(e.delta)} {row?.unit}
                        </Badge>
                      )}
                      {e.quantity_before != null && e.quantity_after != null && (
                        <span className="text-xs text-muted-foreground">{Number(e.quantity_before)} → {Number(e.quantity_after)}</span>
                      )}
                    </div>
                    {e.notes && <p className="text-xs text-muted-foreground mt-1">{e.notes}</p>}
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span title={format(new Date(e.created_at), 'PPpp')}>
                        {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                      </span>
                      <span>·</span>
                      <span>by {e.performer}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; tone?: 'warn'; active?: boolean }> = ({ icon, label, value, tone, active }) => (
  <Card className={`${tone === 'warn' ? 'border-amber-300' : ''} ${active ? 'ring-2 ring-primary' : ''}`}>
    <CardContent className="p-4 flex items-center gap-3">
      <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">{icon}</div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold">{value}</div>
      </div>
    </CardContent>
  </Card>
);

export default InventoryPage;
