import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter, FileText, TrendingUp, Clock, CheckCircle2, Truck, IndianRupee, Pencil, Trash2, MoreHorizontal } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePurchaseOrders, PO_STATUS_LABELS } from '@/hooks/usePurchaseOrders';
import { TEMPLATE_TYPE_LABELS, TEMPLATE_TYPE_ICONS } from '@/hooks/usePOTemplates';
import { format } from 'date-fns';
import AddPurchaseOrderDialog from './AddPurchaseOrderDialog';
import EditPurchaseOrderDialog from './EditPurchaseOrderDialog';
import PurchaseOrderDetailDialog from './PurchaseOrderDetailDialog';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const EXTENDED_STATUSES: Record<string, string> = {
  ...PO_STATUS_LABELS,
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  closed: 'Closed',
};

const statusVariant = (s: string): 'default' | 'destructive' | 'secondary' | 'outline' => {
  if (['approved', 'delivered', 'closed'].includes(s)) return 'default';
  if (['rejected', 'cancelled'].includes(s)) return 'destructive';
  if (['pending_approval', 'draft'].includes(s)) return 'outline';
  return 'secondary';
};

const PurchaseOrdersTab: React.FC = () => {
  const { orders, isLoading, deleteOrder, bulkDeleteOrders } = usePurchaseOrders();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedPO, setSelectedPO] = useState<any>(null);
  const [editPO, setEditPO] = useState<any>(null);
  const [deletePO, setDeletePO] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = orders.filter(o => {
    if (search && !(o as any).vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase()) &&
        !`PO-${o.po_number}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    return true;
  });

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalValue = orders.reduce((s, o) => s + Number(o.grand_total), 0);

  const kpis = [
    { label: 'Total Orders', value: orders.length, icon: FileText, color: 'text-primary', bgColor: 'bg-primary/10' },
    { label: 'Pending Approval', value: statusCounts['pending_approval'] || 0, icon: Clock, color: 'text-warning', bgColor: 'bg-warning/10' },
    { label: 'Approved', value: statusCounts['approved'] || 0, icon: CheckCircle2, color: 'text-success', bgColor: 'bg-success/10' },
    { label: 'Delivered', value: statusCounts['delivered'] || 0, icon: Truck, color: 'text-accent', bgColor: 'bg-accent/10' },
    { label: 'Total Value', value: `₹${totalValue.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-primary', bgColor: 'bg-primary/10' },
  ];

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const toggleAll = () => {
    setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(o => o.id));
  };

  const handleDelete = async () => {
    if (!deletePO) return;
    await deleteOrder.mutateAsync(deletePO.id);
    setDeletePO(null);
  };

  const handleBulkDelete = async () => {
    await bulkDeleteOrders.mutateAsync(selectedIds);
    setSelectedIds([]);
  };

  const canEdit = (o: any) => ['draft', 'pending_approval', 'approved', 'rejected', 'sent'].includes(o.status);

  return (
    <div className="space-y-6 mt-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Purchase Orders</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Manage and track all purchase orders</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="shadow-sm">
          <Plus className="w-4 h-4 mr-2" />Create New PO
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <TrendingUp className="w-3.5 h-3.5 text-muted-foreground/40" />
              </div>
              <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-0.5">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="border-none shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by vendor or PO number..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 h-9 bg-muted/30 border-0 focus-visible:bg-background focus-visible:ring-1"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px] h-9 bg-muted/30 border-0">
                  <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {Object.entries(EXTENDED_STATUSES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{filtered.length} of {orders.length} orders</p>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-none shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onCheckedChange={toggleAll}
                  />
                </TableHead>
                <TableHead className="w-[100px] font-semibold text-xs">PO Number</TableHead>
                <TableHead className="font-semibold text-xs">Vendor</TableHead>
                <TableHead className="font-semibold text-xs">Template</TableHead>
                <TableHead className="text-right font-semibold text-xs">Amount</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
                <TableHead className="font-semibold text-xs">Payment</TableHead>
                <TableHead className="font-semibold text-xs">Delivery</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                      <p className="text-sm text-muted-foreground">Loading purchase orders...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-3 rounded-full bg-muted">
                        <FileText className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">No purchase orders found</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Create a new PO to get started</p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.map(o => (
                <TableRow
                  key={o.id}
                  className="cursor-pointer hover:bg-primary/[0.02] transition-colors group"
                  onClick={() => setSelectedPO(o)}
                >
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.includes(o.id)}
                      onCheckedChange={() => toggleSelect(o.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs font-semibold text-primary">PO-{o.po_number}</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-sm">{(o as any).vendor?.vendor_name || '—'}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">{TEMPLATE_TYPE_ICONS[(o as any).template_type || 'standard'] || '📄'}</span>
                      <span className="text-xs text-muted-foreground">{TEMPLATE_TYPE_LABELS[(o as any).template_type || 'standard'] || 'Standard'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-semibold text-sm tabular-nums">₹{Number(o.grand_total).toLocaleString('en-IN')}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(o.status)} className="text-[10px] font-medium">
                      {EXTENDED_STATUSES[o.status] || o.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={o.payment_status === 'paid' ? 'default' : 'outline'}
                      className="text-[10px] capitalize font-medium"
                    >
                      {o.payment_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {o.delivery_date ? format(new Date(o.delivery_date), 'dd MMM yyyy') : '—'}
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        {canEdit(o) && (
                          <DropdownMenuItem onClick={() => setEditPO(o)}>
                            <Pencil className="h-3.5 w-3.5 mr-2" />Edit
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setSelectedPO(o)}>
                          <FileText className="h-3.5 w-3.5 mr-2" />View
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeletePO(o)} className="text-destructive focus:text-destructive">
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

      {/* Bulk Delete Bar */}
      <BulkDeleteBar
        selectedCount={selectedIds.length}
        entityLabel="Purchase Orders"
        onDelete={handleBulkDelete}
        onClear={() => setSelectedIds([])}
        isDeleting={bulkDeleteOrders.isPending}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletePO} onOpenChange={open => { if (!open) setDeletePO(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Purchase Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">PO-{deletePO?.po_number}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddPurchaseOrderDialog open={showAdd} onOpenChange={setShowAdd} />
      <EditPurchaseOrderDialog open={!!editPO} onOpenChange={open => { if (!open) setEditPO(null); }} order={editPO} />
      <PurchaseOrderDetailDialog open={!!selectedPO} onOpenChange={open => { if (!open) setSelectedPO(null); }} order={selectedPO} />
    </div>
  );
};

export default PurchaseOrdersTab;
