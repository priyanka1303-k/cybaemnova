import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Package, CheckCircle, AlertTriangle, MoreHorizontal, Eye, Trash2, Filter, RefreshCw, TrendingUp } from 'lucide-react';
import { useGoodsReceived, GRN_STATUS_LABELS, GRN_STATUS_COLORS, QUALITY_STATUS_LABELS, QUALITY_STATUS_COLORS } from '@/hooks/useGoodsReceived';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import AddGRNDialog from './AddGRNDialog';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const GoodsReceivedTab: React.FC = () => {
  const { grns, isLoading, updateGRN, deleteGRN, bulkDeleteGRNs } = useGoodsReceived();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [deleteItem, setDeleteItem] = useState<any>(null);
  const [viewItem, setViewItem] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusChange, setStatusChange] = useState<{ grn: any; newStatus: string } | null>(null);

  const filtered = grns.filter(g => {
    if (statusFilter !== 'all' && g.status !== statusFilter) return false;
    return g.vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase()) || String(g.grn_number).includes(search);
  });

  const totalReceived = grns.reduce((s, g) => s + Number(g.total_received_qty || 0), 0);
  const totalRejected = grns.reduce((s, g) => s + Number(g.total_rejected_qty || 0), 0);
  const pendingVerification = grns.filter(g => g.status === 'submitted').length;

  const canDelete = (g: any) => ['draft'].includes(g.status);
  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(g => g.id));
  const handleDelete = async () => { if (!deleteItem) return; await deleteGRN.mutateAsync(deleteItem.id); setDeleteItem(null); };
  const handleBulkDelete = async () => { await bulkDeleteGRNs.mutateAsync(selectedIds); setSelectedIds([]); };
  const handleStatusChange = async () => { if (!statusChange) return; await updateGRN.mutateAsync({ id: statusChange.grn.id, status: statusChange.newStatus }); setStatusChange(null); };

  const kpis = [
    { label: 'Total GRNs', value: grns.length, icon: Package, gradient: 'from-blue-500/15 to-blue-600/5', iconBg: 'bg-blue-500/10', iconColor: 'text-blue-600' },
    { label: 'Qty Received', value: totalReceived, icon: CheckCircle, gradient: 'from-green-500/15 to-green-600/5', iconBg: 'bg-green-500/10', iconColor: 'text-green-600' },
    { label: 'Qty Rejected', value: totalRejected, icon: AlertTriangle, gradient: 'from-red-500/15 to-red-600/5', iconBg: 'bg-red-500/10', iconColor: 'text-red-600' },
    { label: 'Pending Verify', value: pendingVerification, icon: RefreshCw, gradient: 'from-amber-500/15 to-amber-600/5', iconBg: 'bg-amber-500/10', iconColor: 'text-amber-600' },
  ];

  return (
    <div className="space-y-5 mt-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Goods Received Notes</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Track deliveries and quality inspection</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="shadow-sm rounded-xl gap-2"><Plus className="w-4 h-4" />Record GRN</Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="group relative overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-300">
            <div className={`absolute inset-0 bg-gradient-to-br ${kpi.gradient} opacity-60`} />
            <CardContent className="relative p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-xl ${kpi.iconBg} shadow-sm`}><kpi.icon className={`w-4 h-4 ${kpi.iconColor}`} /></div>
                <TrendingUp className="w-3.5 h-3.5 text-muted-foreground/30" />
              </div>
              <p className="text-xl font-bold">{kpi.value}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-0.5">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-sm rounded-xl">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search GRNs..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 bg-muted/30 border-0 rounded-lg" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] h-9 bg-muted/30 border-0 rounded-lg"><Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" /><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">All Statuses</SelectItem>{Object.entries(GRN_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">{filtered.length} of {grns.length}</p>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-0 shadow-sm overflow-hidden rounded-xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40 border-b-0">
                <TableHead className="w-[40px]"><Checkbox checked={filtered.length > 0 && selectedIds.length === filtered.length} onCheckedChange={toggleAll} /></TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">GRN #</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Vendor</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">PO #</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Received Date</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Ordered</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Received</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Rejected</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Quality</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Status</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-muted-foreground text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={11} className="text-center py-20">
                  <div className="flex flex-col items-center gap-3"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" /><p className="text-sm text-muted-foreground">Loading...</p></div>
                </TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={11} className="text-center py-20">
                  <div className="flex flex-col items-center gap-3"><div className="p-4 rounded-2xl bg-muted/50"><Package className="w-8 h-8 text-muted-foreground/50" /></div><p className="text-sm font-medium">No goods received notes found</p></div>
                </TableCell></TableRow>
              ) : filtered.map(g => (
                <TableRow key={g.id} className="cursor-pointer hover:bg-muted/20 transition-colors group border-b border-border/50" onClick={() => setViewItem(g)}>
                  <TableCell onClick={e => e.stopPropagation()}><Checkbox checked={selectedIds.includes(g.id)} onCheckedChange={() => toggleSelect(g.id)} /></TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-primary">GRN-{g.grn_number}</TableCell>
                  <TableCell className="font-medium text-sm">{g.vendor?.vendor_name || '—'}</TableCell>
                  <TableCell className="text-xs">{g.purchase_order ? `PO-${g.purchase_order.po_number}` : '—'}</TableCell>
                  <TableCell className="text-xs">{format(new Date(g.received_date), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="tabular-nums">{g.total_ordered_qty}</TableCell>
                  <TableCell className="tabular-nums font-medium">{g.total_received_qty}</TableCell>
                  <TableCell className="tabular-nums">{Number(g.total_rejected_qty) > 0 ? <span className="text-destructive font-medium">{g.total_rejected_qty}</span> : '0'}</TableCell>
                  <TableCell><Badge className={cn('text-[10px] border-0', QUALITY_STATUS_COLORS[g.quality_status])}>{QUALITY_STATUS_LABELS[g.quality_status] || g.quality_status}</Badge></TableCell>
                  <TableCell><Badge className={cn('text-[10px] border-0', GRN_STATUS_COLORS[g.status])}>{GRN_STATUS_LABELS[g.status] || g.status}</Badge></TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44 rounded-xl">
                        <DropdownMenuItem onClick={() => setViewItem(g)} className="rounded-lg"><Eye className="h-3.5 w-3.5 mr-2" />View Details</DropdownMenuItem>
                        {g.status === 'draft' && <DropdownMenuItem onClick={() => setStatusChange({ grn: g, newStatus: 'submitted' })} className="rounded-lg"><RefreshCw className="h-3.5 w-3.5 mr-2" />Submit</DropdownMenuItem>}
                        {g.status === 'submitted' && <DropdownMenuItem onClick={() => setStatusChange({ grn: g, newStatus: 'verified' })} className="rounded-lg"><CheckCircle className="h-3.5 w-3.5 mr-2" />Verify</DropdownMenuItem>}
                        {g.status === 'verified' && <DropdownMenuItem onClick={() => setStatusChange({ grn: g, newStatus: 'closed' })} className="rounded-lg"><CheckCircle className="h-3.5 w-3.5 mr-2" />Close</DropdownMenuItem>}
                        {canDelete(g) && <><DropdownMenuSeparator /><DropdownMenuItem onClick={() => setDeleteItem(g)} className="text-destructive focus:text-destructive rounded-lg"><Trash2 className="h-3.5 w-3.5 mr-2" />Delete</DropdownMenuItem></>}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <BulkDeleteBar selectedCount={selectedIds.length} entityLabel="GRNs" onDelete={handleBulkDelete} onClear={() => setSelectedIds([])} isDeleting={bulkDeleteGRNs.isPending} />

      <AlertDialog open={!!deleteItem} onOpenChange={open => { if (!open) setDeleteItem(null); }}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader><AlertDialogTitle>Delete GRN</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete <span className="font-semibold">GRN-{deleteItem?.grn_number}</span>?</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!statusChange} onOpenChange={open => { if (!open) setStatusChange(null); }}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader><AlertDialogTitle>Change GRN Status</AlertDialogTitle><AlertDialogDescription>Update <span className="font-semibold">GRN-{statusChange?.grn?.grn_number}</span> to <span className="font-semibold">{statusChange ? GRN_STATUS_LABELS[statusChange.newStatus] : ''}</span>?</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction onClick={handleStatusChange} className="rounded-xl">Confirm</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Dialog */}
      <Dialog open={!!viewItem} onOpenChange={open => { if (!open) setViewItem(null); }}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Package className="w-5 h-5 text-primary" />GRN-{viewItem?.grn_number} Details</DialogTitle></DialogHeader>
          {viewItem && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Vendor', value: viewItem.vendor?.vendor_name },
                  { label: 'PO', value: viewItem.purchase_order ? `PO-${viewItem.purchase_order.po_number}` : '—' },
                  { label: 'Received', value: format(new Date(viewItem.received_date), 'dd MMM yyyy') },
                  { label: 'Ordered Qty', value: viewItem.total_ordered_qty },
                  { label: 'Received Qty', value: viewItem.total_received_qty },
                  { label: 'Rejected Qty', value: viewItem.total_rejected_qty },
                ].map(item => (
                  <div key={item.label} className="p-2.5 rounded-xl bg-muted/30">
                    <span className="text-[10px] text-muted-foreground font-medium">{item.label}</span>
                    <p className="font-medium mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <span className="text-muted-foreground text-xs">Status:</span><Badge className={cn('text-[10px] border-0', GRN_STATUS_COLORS[viewItem.status])}>{GRN_STATUS_LABELS[viewItem.status]}</Badge>
                <span className="text-muted-foreground text-xs ml-2">Quality:</span><Badge className={cn('text-[10px] border-0', QUALITY_STATUS_COLORS[viewItem.quality_status])}>{QUALITY_STATUS_LABELS[viewItem.quality_status]}</Badge>
              </div>
              {viewItem.inspection_notes && <div className="p-2.5 rounded-xl bg-muted/30"><span className="text-[10px] text-muted-foreground font-medium">Inspection Notes</span><p className="mt-0.5 text-xs">{viewItem.inspection_notes}</p></div>}
              {viewItem.items?.length > 0 && (
                <div className="border rounded-xl overflow-hidden">
                  <Table>
                    <TableHeader><TableRow className="bg-muted/30"><TableHead className="text-xs">Item</TableHead><TableHead className="text-xs">Ordered</TableHead><TableHead className="text-xs">Received</TableHead><TableHead className="text-xs">Rejected</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {viewItem.items.map((item: any, idx: number) => (
                        <TableRow key={idx}><TableCell className="text-xs">{item.item_name || item.name || `Item ${idx + 1}`}</TableCell><TableCell className="text-xs tabular-nums">{item.ordered_qty || item.quantity || '—'}</TableCell><TableCell className="text-xs tabular-nums">{item.received_qty || '—'}</TableCell><TableCell className="text-xs tabular-nums">{item.rejected_qty || '0'}</TableCell></TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setViewItem(null)} className="rounded-xl">Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AddGRNDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default GoodsReceivedTab;
