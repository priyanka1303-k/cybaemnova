import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Package, Box, UserCheck, AlertTriangle, ArrowRightLeft } from 'lucide-react';
import { useProcurementInventory, INVENTORY_STATUS_LABELS, INVENTORY_STATUS_COLORS, INVENTORY_CATEGORIES, InventoryItem } from '@/hooks/useProcurementInventory';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';
import { useVendors } from '@/hooks/useVendors';
import { useTeamMembers } from '@/hooks/usePurchaseActivities';
import { cn } from '@/lib/utils';

const InventoryTab: React.FC = () => {
  const { inventory, isLoading, createItem, updateItem, addFromGRN } = useProcurementInventory();
  const { grns } = useGoodsReceived();
  const { vendors } = useVendors();
  const { data: members = [] } = useTeamMembers();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [showAssign, setShowAssign] = useState<InventoryItem | null>(null);
  const [showSyncGRN, setShowSyncGRN] = useState(false);
  const [selectedGRN, setSelectedGRN] = useState('');
  const [assignForm, setAssignForm] = useState({ assigned_to: '', assigned_type: 'employee' as string });
  const [form, setForm] = useState({
    item_name: '', item_description: '', category: 'general', quantity: '', unit: 'pcs', unit_cost: '', location: '', vendor_id: '', notes: '',
  });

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

  const handleCreate = () => {
    if (!form.item_name || !form.quantity) return;
    createItem.mutate({
      item_name: form.item_name,
      item_description: form.item_description || null,
      category: form.category,
      quantity: Number(form.quantity),
      unit: form.unit,
      unit_cost: Number(form.unit_cost) || 0,
      location: form.location || null,
      vendor_id: form.vendor_id || null,
      notes: form.notes || null,
    }, {
      onSuccess: () => {
        setShowAdd(false);
        setForm({ item_name: '', item_description: '', category: 'general', quantity: '', unit: 'pcs', unit_cost: '', location: '', vendor_id: '', notes: '' });
      },
    });
  };

  const handleAssign = () => {
    if (!showAssign || !assignForm.assigned_to) return;
    updateItem.mutate({
      id: showAssign.id,
      assigned_to: assignForm.assigned_to,
      assigned_type: assignForm.assigned_type,
      status: 'assigned',
    }, { onSuccess: () => { setShowAssign(null); setAssignForm({ assigned_to: '', assigned_type: 'employee' }); } });
  };

  const handleSyncGRN = () => {
    const grn = grns.find(g => g.id === selectedGRN);
    if (!grn) return;
    addFromGRN.mutate({
      id: grn.id,
      vendor_id: grn.vendor_id,
      purchase_order_id: grn.purchase_order_id,
      items: grn.items || [],
      total_received_qty: grn.total_received_qty,
    }, { onSuccess: () => { setShowSyncGRN(false); setSelectedGRN(''); } });
  };

  // GRNs not yet synced
  const unsyncedGRNs = grns.filter(g => g.status === 'verified' && !inventory.some(i => i.grn_id === g.id));

  return (
    <div className="space-y-4 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Package className="w-4 h-4 text-primary" /><span className="text-xs text-muted-foreground">Total Items</span></div>
          <p className="text-xl font-bold">{stats.total}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Box className="w-4 h-4 text-green-500" /><span className="text-xs text-muted-foreground">In Stock</span></div>
          <p className="text-xl font-bold">{stats.inStock}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><UserCheck className="w-4 h-4 text-blue-500" /><span className="text-xs text-muted-foreground">Assigned</span></div>
          <p className="text-xl font-bold">{stats.assigned}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Package className="w-4 h-4 text-purple-500" /><span className="text-xs text-muted-foreground">Total Value</span></div>
          <p className="text-xl font-bold">₹{stats.totalValue.toLocaleString()}</p>
        </CardContent></Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search inventory..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {Object.entries(INVENTORY_STATUS_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          {unsyncedGRNs.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => setShowSyncGRN(true)}>
              <ArrowRightLeft className="w-4 h-4 mr-1" />Sync GRN ({unsyncedGRNs.length})
            </Button>
          )}
          <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="w-4 h-4 mr-1" />Add Item</Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit Cost</TableHead>
                <TableHead>Total Value</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No inventory items found</TableCell></TableRow>
              ) : filtered.map(i => (
                <TableRow key={i.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{i.item_name}</p>
                      {i.sku && <p className="text-[10px] text-muted-foreground">SKU: {i.sku}</p>}
                    </div>
                  </TableCell>
                  <TableCell className="capitalize text-xs">{i.category.replace('_', ' ')}</TableCell>
                  <TableCell className="tabular-nums">{i.quantity} {i.unit}</TableCell>
                  <TableCell className="tabular-nums">₹{Number(i.unit_cost).toLocaleString()}</TableCell>
                  <TableCell className="tabular-nums font-medium">₹{Number(i.total_value).toLocaleString()}</TableCell>
                  <TableCell className="text-xs">{i.location || '—'}</TableCell>
                  <TableCell className="text-xs">{i.assignee?.full_name || (i.assigned_type !== 'unassigned' ? i.assigned_entity_id : '—')}</TableCell>
                  <TableCell><Badge className={cn('text-[10px]', INVENTORY_STATUS_COLORS[i.status])}>{INVENTORY_STATUS_LABELS[i.status]}</Badge></TableCell>
                  <TableCell>
                    {i.status === 'in_stock' && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setShowAssign(i); setAssignForm({ assigned_to: '', assigned_type: 'employee' }); }}>
                        Assign
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
