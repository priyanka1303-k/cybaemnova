import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Package, Box, UserCheck, MoreHorizontal, Eye, Pencil, Trash2, Filter, ArrowRightLeft } from 'lucide-react';
import { useProcurementInventory, INVENTORY_STATUS_LABELS, INVENTORY_STATUS_COLORS, INVENTORY_CATEGORIES, InventoryItem } from '@/hooks/useProcurementInventory';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';
import { useVendors } from '@/hooks/useVendors';
import { useTeamMembers } from '@/hooks/usePurchaseActivities';
import { cn } from '@/lib/utils';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const InventoryTab: React.FC = () => {
  const { inventory, isLoading, createItem, updateItem, addFromGRN, deleteItem: deleteItemMutation, bulkDeleteItems } = useProcurementInventory();
  const { grns } = useGoodsReceived();
  const { vendors } = useVendors();
  const { data: members = [] } = useTeamMembers();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [showAssign, setShowAssign] = useState<InventoryItem | null>(null);
  const [showSyncGRN, setShowSyncGRN] = useState(false);
  const [selectedGRN, setSelectedGRN] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [viewItem, setViewItem] = useState<InventoryItem | null>(null);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [assignForm, setAssignForm] = useState({ assigned_to: '', assigned_type: 'employee' as string });
  const [form, setForm] = useState({
    item_name: '', item_description: '', category: 'general', quantity: '', unit: 'pcs', unit_cost: '', location: '', vendor_id: '', notes: '',
  });
  const [editForm, setEditForm] = useState<Record<string, any>>({});

  const filtered = inventory.filter(i => {
    if (statusFilter !== 'all' && i.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return i.item_name.toLowerCase().includes(s) || i.sku?.toLowerCase().includes(s) || i.vendor?.vendor_name?.toLowerCase().includes(s);
    }
    return true;
  });

  const stats = useMemo(() => ({
    total: inventory.length,
    inStock: inventory.filter(i => i.status === 'in_stock').length,
    assigned: inventory.filter(i => i.status === 'assigned').length,
    totalValue: inventory.reduce((s, i) => s + Number(i.total_value || 0), 0),
  }), [inventory]);

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(i => i.id));

  const handleCreate = () => {
    if (!form.item_name || !form.quantity) return;
    createItem.mutate({
      item_name: form.item_name, item_description: form.item_description || null, category: form.category,
      quantity: Number(form.quantity), unit: form.unit, unit_cost: Number(form.unit_cost) || 0,
      location: form.location || null, vendor_id: form.vendor_id || null, notes: form.notes || null,
    }, {
      onSuccess: () => {
        setShowAdd(false);
        setForm({ item_name: '', item_description: '', category: 'general', quantity: '', unit: 'pcs', unit_cost: '', location: '', vendor_id: '', notes: '' });
      },
    });
  };

  const handleAssign = () => {
    if (!showAssign || !assignForm.assigned_to) return;
    updateItem.mutate({ id: showAssign.id, assigned_to: assignForm.assigned_to, assigned_type: assignForm.assigned_type, status: 'assigned' },
      { onSuccess: () => { setShowAssign(null); setAssignForm({ assigned_to: '', assigned_type: 'employee' }); } });
  };

  const handleSyncGRN = () => {
    const grn = grns.find(g => g.id === selectedGRN);
    if (!grn) return;
    addFromGRN.mutate({ id: grn.id, vendor_id: grn.vendor_id, purchase_order_id: grn.purchase_order_id, items: grn.items || [], total_received_qty: grn.total_received_qty },
      { onSuccess: () => { setShowSyncGRN(false); setSelectedGRN(''); } });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteItemMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleBulkDelete = async () => {
    await bulkDeleteItems.mutateAsync(selectedIds);
    setSelectedIds([]);
  };

  const handleEditSave = () => {
    if (!editItem) return;
    updateItem.mutate({ id: editItem.id, ...editForm }, { onSuccess: () => setEditItem(null) });
  };

  const openEdit = (item: InventoryItem) => {
    setEditItem(item);
    setEditForm({ item_name: item.item_name, item_description: item.item_description || '', category: item.category, quantity: item.quantity, unit: item.unit, unit_cost: item.unit_cost, location: item.location || '', notes: item.notes || '', status: item.status });
  };

  const unsyncedGRNs = grns.filter(g => g.status === 'verified' && !inventory.some(i => i.grn_id === g.id));

  return (
    <div className="space-y-5 mt-2">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Inventory</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Track procurement inventory and assignments</p>
        </div>
        <div className="flex gap-2">
          {unsyncedGRNs.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => setShowSyncGRN(true)}>
              <ArrowRightLeft className="w-4 h-4 mr-1" />Sync GRN ({unsyncedGRNs.length})
            </Button>
          )}
          <Button size="sm" onClick={() => setShowAdd(true)} className="shadow-sm"><Plus className="w-4 h-4 mr-2" />Add Item</Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-primary/10"><Package className="w-4 h-4 text-primary" /></div></div>
          <p className="text-xl font-bold">{stats.total}</p><p className="text-[11px] text-muted-foreground font-medium">Total Items</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/20"><Box className="w-4 h-4 text-green-600" /></div></div>
          <p className="text-xl font-bold">{stats.inStock}</p><p className="text-[11px] text-muted-foreground font-medium">In Stock</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20"><UserCheck className="w-4 h-4 text-blue-600" /></div></div>
          <p className="text-xl font-bold">{stats.assigned}</p><p className="text-[11px] text-muted-foreground font-medium">Assigned</p>
        </CardContent></Card>
        <Card className="border-none shadow-sm"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/20"><Package className="w-4 h-4 text-purple-600" /></div></div>
          <p className="text-xl font-bold">₹{stats.totalValue.toLocaleString()}</p><p className="text-[11px] text-muted-foreground font-medium">Total Value</p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <Card className="border-none shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search inventory..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 bg-muted/30 border-0" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] h-9 bg-muted/30 border-0"><Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(INVENTORY_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{filtered.length} of {inventory.length} items</p>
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
                <TableHead className="font-semibold text-xs">Item Name</TableHead>
                <TableHead className="font-semibold text-xs">Category</TableHead>
                <TableHead className="font-semibold text-xs">Qty</TableHead>
                <TableHead className="font-semibold text-xs">Unit Cost</TableHead>
                <TableHead className="font-semibold text-xs">Total Value</TableHead>
                <TableHead className="font-semibold text-xs">Location</TableHead>
                <TableHead className="font-semibold text-xs">Assigned To</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 rounded-full bg-muted"><Package className="w-6 h-6 text-muted-foreground" /></div>
                    <p className="text-sm font-medium">No inventory items found</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.map(i => (
                <TableRow key={i.id} className="cursor-pointer hover:bg-primary/[0.02] transition-colors group" onClick={() => setViewItem(i)}>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Checkbox checked={selectedIds.includes(i.id)} onCheckedChange={() => toggleSelect(i.id)} />
                  </TableCell>
                  <TableCell>
                    <div><p className="font-medium text-sm">{i.item_name}</p>{i.sku && <p className="text-[10px] text-muted-foreground">SKU: {i.sku}</p>}</div>
                  </TableCell>
                  <TableCell className="capitalize text-xs">{i.category.replace('_', ' ')}</TableCell>
                  <TableCell className="tabular-nums">{i.quantity} {i.unit}</TableCell>
                  <TableCell className="tabular-nums">₹{Number(i.unit_cost).toLocaleString()}</TableCell>
                  <TableCell className="tabular-nums font-medium">₹{Number(i.total_value).toLocaleString()}</TableCell>
                  <TableCell className="text-xs">{i.location || '—'}</TableCell>
                  <TableCell className="text-xs">{i.assignee?.full_name || '—'}</TableCell>
                  <TableCell><Badge className={cn('text-[10px]', INVENTORY_STATUS_COLORS[i.status])}>{INVENTORY_STATUS_LABELS[i.status]}</Badge></TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => setViewItem(i)}><Eye className="h-3.5 w-3.5 mr-2" />View</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(i)}><Pencil className="h-3.5 w-3.5 mr-2" />Edit</DropdownMenuItem>
                        {i.status === 'in_stock' && (
                          <DropdownMenuItem onClick={() => { setShowAssign(i); setAssignForm({ assigned_to: '', assigned_type: 'employee' }); }}>
                            <UserCheck className="h-3.5 w-3.5 mr-2" />Assign
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setDeleteTarget(i)} className="text-destructive focus:text-destructive">
                          <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <BulkDeleteBar selectedCount={selectedIds.length} entityLabel="Inventory Items" onDelete={handleBulkDelete} onClear={() => setSelectedIds([])} isDeleting={bulkDeleteItems.isPending} />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Inventory Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">{deleteTarget?.item_name}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Dialog */}
      <Dialog open={!!viewItem} onOpenChange={open => { if (!open) setViewItem(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewItem?.item_name}</DialogTitle></DialogHeader>
          {viewItem && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-muted-foreground">Category:</span> <span className="font-medium capitalize">{viewItem.category.replace('_', ' ')}</span></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge className={cn('text-[10px] ml-1', INVENTORY_STATUS_COLORS[viewItem.status])}>{INVENTORY_STATUS_LABELS[viewItem.status]}</Badge></div>
                <div><span className="text-muted-foreground">Quantity:</span> <span className="font-medium">{viewItem.quantity} {viewItem.unit}</span></div>
                <div><span className="text-muted-foreground">Unit Cost:</span> <span className="font-medium">₹{Number(viewItem.unit_cost).toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Total Value:</span> <span className="font-medium">₹{Number(viewItem.total_value).toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Location:</span> <span className="font-medium">{viewItem.location || '—'}</span></div>
                <div><span className="text-muted-foreground">Vendor:</span> <span className="font-medium">{viewItem.vendor?.vendor_name || '—'}</span></div>
                <div><span className="text-muted-foreground">Assigned To:</span> <span className="font-medium">{viewItem.assignee?.full_name || '—'}</span></div>
              </div>
              {viewItem.sku && <div><span className="text-muted-foreground">SKU:</span> <span className="font-medium">{viewItem.sku}</span></div>}
              {viewItem.item_description && <div><span className="text-muted-foreground">Description:</span><p className="mt-1">{viewItem.item_description}</p></div>}
              {viewItem.notes && <div><span className="text-muted-foreground">Notes:</span><p className="mt-1">{viewItem.notes}</p></div>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setViewItem(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editItem} onOpenChange={open => { if (!open) setEditItem(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit: {editItem?.item_name}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2"><Label>Item Name</Label><Input value={editForm.item_name || ''} onChange={e => setEditForm(p => ({ ...p, item_name: e.target.value }))} /></div>
            <div className="grid gap-2"><Label>Description</Label><Textarea value={editForm.item_description || ''} onChange={e => setEditForm(p => ({ ...p, item_description: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2"><Label>Category</Label>
                <Select value={editForm.category || 'general'} onValueChange={v => setEditForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{INVENTORY_CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2"><Label>Quantity</Label><Input type="number" value={editForm.quantity || ''} onChange={e => setEditForm(p => ({ ...p, quantity: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Unit</Label><Input value={editForm.unit || ''} onChange={e => setEditForm(p => ({ ...p, unit: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2"><Label>Unit Cost (₹)</Label><Input type="number" value={editForm.unit_cost || ''} onChange={e => setEditForm(p => ({ ...p, unit_cost: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Location</Label><Input value={editForm.location || ''} onChange={e => setEditForm(p => ({ ...p, location: e.target.value }))} /></div>
            </div>
            <div className="grid gap-2"><Label>Status</Label>
              <Select value={editForm.status || 'in_stock'} onValueChange={v => setEditForm(p => ({ ...p, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(INVENTORY_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditItem(null)}>Cancel</Button>
            <Button onClick={handleEditSave} disabled={updateItem.isPending}>{updateItem.isPending ? 'Saving...' : 'Save Changes'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Item Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Add Inventory Item</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2"><Label>Item Name *</Label><Input value={form.item_name} onChange={e => setForm(p => ({ ...p, item_name: e.target.value }))} /></div>
            <div className="grid gap-2"><Label>Description</Label><Textarea value={form.item_description} onChange={e => setForm(p => ({ ...p, item_description: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2"><Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{INVENTORY_CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2"><Label>Quantity *</Label><Input type="number" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Unit</Label><Input value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2"><Label>Unit Cost (₹)</Label><Input type="number" value={form.unit_cost} onChange={e => setForm(p => ({ ...p, unit_cost: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Location</Label><Input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} /></div>
            </div>
            <div className="grid gap-2"><Label>Vendor</Label>
              <Select value={form.vendor_id} onValueChange={v => setForm(p => ({ ...p, vendor_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent>{vendors.filter(v => v.is_active).map(v => <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.item_name || !form.quantity || createItem.isPending}>
              {createItem.isPending ? 'Saving...' : 'Add Item'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Dialog */}
      <Dialog open={!!showAssign} onOpenChange={v => { if (!v) setShowAssign(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Assign: {showAssign?.item_name}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2"><Label>Assignment Type</Label>
              <Select value={assignForm.assigned_type} onValueChange={v => setAssignForm(p => ({ ...p, assigned_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2"><Label>Assign To</Label>
              <Select value={assignForm.assigned_to} onValueChange={v => setAssignForm(p => ({ ...p, assigned_to: v }))}>
                <SelectTrigger><SelectValue placeholder="Select person" /></SelectTrigger>
                <SelectContent>{members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssign(null)}>Cancel</Button>
            <Button onClick={handleAssign} disabled={!assignForm.assigned_to || updateItem.isPending}>
              {updateItem.isPending ? 'Assigning...' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sync GRN Dialog */}
      <Dialog open={showSyncGRN} onOpenChange={setShowSyncGRN}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Sync Inventory from GRN</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <p className="text-sm text-muted-foreground">{unsyncedGRNs.length} verified GRN(s) available for inventory sync.</p>
            <div className="grid gap-2"><Label>Select GRN</Label>
              <Select value={selectedGRN} onValueChange={setSelectedGRN}>
                <SelectTrigger><SelectValue placeholder="Select GRN" /></SelectTrigger>
                <SelectContent>{unsyncedGRNs.map(g => (
                  <SelectItem key={g.id} value={g.id}>GRN-{g.grn_number} — {g.vendor?.vendor_name} ({g.total_received_qty} items)</SelectItem>
                ))}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSyncGRN(false)}>Cancel</Button>
            <Button onClick={handleSyncGRN} disabled={!selectedGRN || addFromGRN.isPending}>
              {addFromGRN.isPending ? 'Syncing...' : 'Sync to Inventory'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InventoryTab;
