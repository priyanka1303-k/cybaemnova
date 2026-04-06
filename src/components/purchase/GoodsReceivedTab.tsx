import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Package, CheckCircle, AlertTriangle, MoreHorizontal, Eye, Pencil, Trash2, Filter, RefreshCw } from 'lucide-react';
import { useGoodsReceived, GRN_STATUS_LABELS, GRN_STATUS_COLORS, QUALITY_STATUS_LABELS, QUALITY_STATUS_COLORS, GRN_STATUSES } from '@/hooks/useGoodsReceived';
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
    return g.vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase()) ||
      String(g.grn_number).includes(search);
  });

  const totalReceived = grns.reduce((s, g) => s + Number(g.total_received_qty || 0), 0);
  const totalRejected = grns.reduce((s, g) => s + Number(g.total_rejected_qty || 0), 0);
  const pendingVerification = grns.filter(g => g.status === 'submitted').length;

  const canEdit = (g: any) => ['draft', 'submitted'].includes(g.status);
  const canDelete = (g: any) => ['draft'].includes(g.status);

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(g => g.id));

  const handleDelete = async () => {
    if (!deleteItem) return;
    await deleteGRN.mutateAsync(deleteItem.id);
    setDeleteItem(null);
  };

  const handleBulkDelete = async () => {
    await bulkDeleteGRNs.mutateAsync(selectedIds);
    setSelectedIds([]);
  };

  const handleStatusChange = async () => {
    if (!statusChange) return;
    await updateGRN.mutateAsync({ id: statusChange.grn.id, status: statusChange.newStatus });
    setStatusChange(null);
  };

  return (
    <div className="space-y-5 mt-2">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Goods Received Notes</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Track deliveries and quality inspection</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)} className="shadow-sm"><Plus className="w-4 h-4 mr-2" />Record GRN</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><div className="p-2 rounded-lg bg-primary/10"><Package className="w-4 h-4 text-primary" /></div></div>
          <p className="text-xl font-bold">{grns.length}</p><p className="text-[11px] text-muted-foreground font-medium">Total GRNs</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/20"><CheckCircle className="w-4 h-4 text-green-600" /></div></div>
          <p className="text-xl font-bold">{totalReceived}</p><p className="text-[11px] text-muted-foreground font-medium">Qty Received</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><div className="p-2 rounded-lg bg-destructive/10"><AlertTriangle className="w-4 h-4 text-destructive" /></div></div>
          <p className="text-xl font-bold">{totalRejected}</p><p className="text-[11px] text-muted-foreground font-medium">Qty Rejected</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/20"><Package className="w-4 h-4 text-amber-600" /></div></div>
          <p className="text-xl font-bold">{pendingVerification}</p><p className="text-[11px] text-muted-foreground font-medium">Pending Verification</p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <Card className="border-none shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search GRNs..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 bg-muted/30 border-0" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] h-9 bg-muted/30 border-0"><Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {Object.entries(GRN_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{filtered.length} of {grns.length} GRNs</p>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-none shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-[40px]"><Checkbox checked={filtered.length > 0 && selectedIds.length === filtered.length} onCheckedChange={toggleAll} /></TableHead>
                <TableHead className="font-semibold text-xs">GRN #</TableHead>
                <TableHead className="font-semibold text-xs">Vendor</TableHead>
                <TableHead className="font-semibold text-xs">PO #</TableHead>
                <TableHead className="font-semibold text-xs">Received Date</TableHead>
                <TableHead className="font-semibold text-xs">Ordered</TableHead>
                <TableHead className="font-semibold text-xs">Received</TableHead>
                <TableHead className="font-semibold text-xs">Rejected</TableHead>
                <TableHead className="font-semibold text-xs">Quality</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={11} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={11} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 rounded-full bg-muted"><Package className="w-6 h-6 text-muted-foreground" /></div>
                    <p className="text-sm font-medium">No goods received notes found</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.map(g => (
                <TableRow key={g.id} className="cursor-pointer hover:bg-primary/[0.02] transition-colors group" onClick={() => setViewItem(g)}>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Checkbox checked={selectedIds.includes(g.id)} onCheckedChange={() => toggleSelect(g.id)} />
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-primary">GRN-{g.grn_number}</TableCell>
                  <TableCell className="font-medium text-sm">{g.vendor?.vendor_name || '—'}</TableCell>
                  <TableCell className="text-xs">{g.purchase_order ? `PO-${g.purchase_order.po_number}` : '—'}</TableCell>
                  <TableCell className="text-xs">{format(new Date(g.received_date), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="tabular-nums">{g.total_ordered_qty}</TableCell>
                  <TableCell className="tabular-nums font-medium">{g.total_received_qty}</TableCell>
                  <TableCell className="tabular-nums">{Number(g.total_rejected_qty) > 0 ? <span className="text-destructive">{g.total_rejected_qty}</span> : '0'}</TableCell>
                  <TableCell><Badge className={cn('text-[10px]', QUALITY_STATUS_COLORS[g.quality_status])}>{QUALITY_STATUS_LABELS[g.quality_status] || g.quality_status}</Badge></TableCell>
                  <TableCell><Badge className={cn('text-[10px]', GRN_STATUS_COLORS[g.status])}>{GRN_STATUS_LABELS[g.status] || g.status}</Badge></TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => setViewItem(g)}><Eye className="h-3.5 w-3.5 mr-2" />View Details</DropdownMenuItem>
                        {canEdit(g) && g.status === 'draft' && (
                          <DropdownMenuItem onClick={() => setStatusChange({ grn: g, newStatus: 'submitted' })}>
                            <RefreshCw className="h-3.5 w-3.5 mr-2" />Submit
                          </DropdownMenuItem>
                        )}
                        {g.status === 'submitted' && (
                          <DropdownMenuItem onClick={() => setStatusChange({ grn: g, newStatus: 'verified' })}>
                            <CheckCircle className="h-3.5 w-3.5 mr-2" />Verify
                          </DropdownMenuItem>
                        )}
                        {g.status === 'verified' && (
                          <DropdownMenuItem onClick={() => setStatusChange({ grn: g, newStatus: 'closed' })}>
                            <CheckCircle className="h-3.5 w-3.5 mr-2" />Close
                          </DropdownMenuItem>
                        )}
                        {canDelete(g) && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setDeleteItem(g)} className="text-destructive focus:text-destructive">
                              <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                            </DropdownMenuItem>
                          </>
                        )}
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

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteItem} onOpenChange={open => { if (!open) setDeleteItem(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete GRN</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">GRN-{deleteItem?.grn_number}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Change Confirmation */}
      <AlertDialog open={!!statusChange} onOpenChange={open => { if (!open) setStatusChange(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change GRN Status</AlertDialogTitle>
            <AlertDialogDescription>
              Update <span className="font-semibold">GRN-{statusChange?.grn?.grn_number}</span> status to <span className="font-semibold">{statusChange ? GRN_STATUS_LABELS[statusChange.newStatus] : ''}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleStatusChange}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Dialog */}
      <Dialog open={!!viewItem} onOpenChange={open => { if (!open) setViewItem(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>GRN-{viewItem?.grn_number} Details</DialogTitle></DialogHeader>
          {viewItem && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-muted-foreground">Vendor:</span> <span className="font-medium">{viewItem.vendor?.vendor_name}</span></div>
                <div><span className="text-muted-foreground">PO:</span> <span className="font-medium">{viewItem.purchase_order ? `PO-${viewItem.purchase_order.po_number}` : '—'}</span></div>
                <div><span className="text-muted-foreground">Received:</span> <span className="font-medium">{format(new Date(viewItem.received_date), 'dd MMM yyyy')}</span></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge className={cn('text-[10px] ml-1', GRN_STATUS_COLORS[viewItem.status])}>{GRN_STATUS_LABELS[viewItem.status]}</Badge></div>
                <div><span className="text-muted-foreground">Ordered Qty:</span> <span className="font-medium">{viewItem.total_ordered_qty}</span></div>
                <div><span className="text-muted-foreground">Received Qty:</span> <span className="font-medium">{viewItem.total_received_qty}</span></div>
                <div><span className="text-muted-foreground">Rejected Qty:</span> <span className="font-medium text-destructive">{viewItem.total_rejected_qty}</span></div>
                <div><span className="text-muted-foreground">Quality:</span> <Badge className={cn('text-[10px] ml-1', QUALITY_STATUS_COLORS[viewItem.quality_status])}>{QUALITY_STATUS_LABELS[viewItem.quality_status]}</Badge></div>
              </div>
              {viewItem.inspection_notes && <div><span className="text-muted-foreground">Inspection Notes:</span><p className="mt-1">{viewItem.inspection_notes}</p></div>}
              {viewItem.notes && <div><span className="text-muted-foreground">Notes:</span><p className="mt-1">{viewItem.notes}</p></div>}
              {viewItem.items?.length > 0 && (
                <div>
                  <span className="text-muted-foreground font-medium">Items:</span>
                  <div className="mt-1 border rounded-md overflow-hidden">
                    <Table>
                      <TableHeader><TableRow className="bg-muted/30"><TableHead className="text-xs">Item</TableHead><TableHead className="text-xs">Ordered</TableHead><TableHead className="text-xs">Received</TableHead><TableHead className="text-xs">Rejected</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {viewItem.items.map((item: any, idx: number) => (
                          <TableRow key={idx}>
                            <TableCell className="text-xs">{item.item_name || item.name || `Item ${idx + 1}`}</TableCell>
                            <TableCell className="text-xs tabular-nums">{item.ordered_qty || item.quantity || '—'}</TableCell>
                            <TableCell className="text-xs tabular-nums">{item.received_qty || '—'}</TableCell>
                            <TableCell className="text-xs tabular-nums">{item.rejected_qty || '0'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setViewItem(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AddGRNDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default GoodsReceivedTab;
