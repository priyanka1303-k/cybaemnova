import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter, MoreHorizontal, Eye, Pencil, Trash2, FileText, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { usePurchaseRequests, PR_STATUS_LABELS, PR_STATUS_COLORS, PR_PRIORITY_LABELS, PurchaseRequest } from '@/hooks/usePurchaseRequests';
import { format } from 'date-fns';
import AddPurchaseRequestDialog from './AddPurchaseRequestDialog';
import EditPurchaseRequestDialog from './EditPurchaseRequestDialog';
import PurchaseRequestDetailDialog from './PurchaseRequestDetailDialog';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const PurchaseRequestsTab: React.FC = () => {
  const { requests, isLoading, deleteRequest, bulkDeleteRequests, updateRequest } = usePurchaseRequests();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequest | null>(null);
  const [editPR, setEditPR] = useState<PurchaseRequest | null>(null);
  const [deletePR, setDeletePR] = useState<PurchaseRequest | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const departments = [...new Set(requests.map(r => r.department).filter(Boolean))] as string[];

  const filtered = requests.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (departmentFilter !== 'all' && r.department !== departmentFilter) return false;
    if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!r.item_name.toLowerCase().includes(s) && !r.department?.toLowerCase().includes(s) && !(r as any).requester?.full_name?.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const canEdit = (r: PurchaseRequest) => ['draft', 'requested', 'rejected'].includes(r.status);
  const canDelete = (r: PurchaseRequest) => ['draft', 'requested', 'rejected'].includes(r.status);

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(r => r.id));

  const handleDelete = async () => {
    if (!deletePR) return;
    await deleteRequest.mutateAsync(deletePR.id);
    setDeletePR(null);
  };

  const handleBulkDelete = async () => {
    await bulkDeleteRequests.mutateAsync(selectedIds);
    setSelectedIds([]);
  };

  const statusCounts = requests.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {} as Record<string, number>);

  const kpis = [
    { label: 'Total Requests', value: requests.length, icon: FileText, color: 'text-primary', bgColor: 'bg-primary/10' },
    { label: 'Pending Review', value: (statusCounts['requested'] || 0) + (statusCounts['under_review'] || 0), icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-900/20' },
    { label: 'Approved', value: statusCounts['approved'] || 0, icon: CheckCircle2, color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-900/20' },
    { label: 'Rejected', value: statusCounts['rejected'] || 0, icon: AlertTriangle, color: 'text-destructive', bgColor: 'bg-destructive/10' },
  ];

  return (
    <div className="space-y-5 mt-2">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Purchase Requests</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Manage procurement requests and approvals</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="shadow-sm"><Plus className="w-4 h-4 mr-2" />New Request</Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="border-none shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}><kpi.icon className={`w-4 h-4 ${kpi.color}`} /></div>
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
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-1 flex-wrap">
              <div className="relative flex-1 max-w-sm min-w-[180px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search requests..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 bg-muted/30 border-0" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px] h-9 bg-muted/30 border-0"><Filter className="w-3.5 h-3.5 mr-1" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(PR_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-[140px] h-9 bg-muted/30 border-0"><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Depts</SelectItem>
                  {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[120px] h-9 bg-muted/30 border-0"><SelectValue placeholder="Priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  {Object.entries(PR_PRIORITY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{filtered.length} of {requests.length} requests</p>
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
                  <Checkbox checked={filtered.length > 0 && selectedIds.length === filtered.length} onCheckedChange={toggleAll} />
                </TableHead>
                <TableHead className="w-[70px] font-semibold text-xs">#</TableHead>
                <TableHead className="font-semibold text-xs">Item</TableHead>
                <TableHead className="font-semibold text-xs">Department</TableHead>
                <TableHead className="text-center font-semibold text-xs">Qty</TableHead>
                <TableHead className="text-right font-semibold text-xs">Budget</TableHead>
                <TableHead className="font-semibold text-xs">Priority</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
                <TableHead className="font-semibold text-xs">Required</TableHead>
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
                    <div className="p-3 rounded-full bg-muted"><FileText className="w-6 h-6 text-muted-foreground" /></div>
                    <p className="text-sm font-medium">No purchase requests found</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.map(r => (
                <TableRow key={r.id} className="cursor-pointer hover:bg-primary/[0.02] transition-colors group" onClick={() => setSelectedPR(r)}>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Checkbox checked={selectedIds.includes(r.id)} onCheckedChange={() => toggleSelect(r.id)} />
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-primary">PR-{r.request_number}</TableCell>
                  <TableCell>
                    <p className="font-medium text-sm">{r.item_name}</p>
                    {r.item_description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{r.item_description}</p>}
                  </TableCell>
                  <TableCell className="text-sm">{r.department || '—'}</TableCell>
                  <TableCell className="text-center tabular-nums">{r.quantity}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">₹{Number(r.estimated_budget).toLocaleString()}</TableCell>
                  <TableCell><Badge className={cn('text-[10px]', priorityColors[r.priority])}>{PR_PRIORITY_LABELS[r.priority] || r.priority}</Badge></TableCell>
                  <TableCell><Badge className={cn('text-[10px]', PR_STATUS_COLORS[r.status])}>{PR_STATUS_LABELS[r.status] || r.status}</Badge></TableCell>
                  <TableCell className="text-xs">{r.required_date ? format(new Date(r.required_date), 'dd MMM yyyy') : '—'}</TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => setSelectedPR(r)}>
                          <Eye className="h-3.5 w-3.5 mr-2" />View
                        </DropdownMenuItem>
                        {canEdit(r) && (
                          <DropdownMenuItem onClick={() => setEditPR(r)}>
                            <Pencil className="h-3.5 w-3.5 mr-2" />Edit
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {canDelete(r) && (
                          <DropdownMenuItem onClick={() => setDeletePR(r)} className="text-destructive focus:text-destructive">
                            <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                          </DropdownMenuItem>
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

      <BulkDeleteBar selectedCount={selectedIds.length} entityLabel="Purchase Requests" onDelete={handleBulkDelete} onClear={() => setSelectedIds([])} isDeleting={bulkDeleteRequests.isPending} />

      <AlertDialog open={!!deletePR} onOpenChange={open => { if (!open) setDeletePR(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Purchase Request</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">PR-{deletePR?.request_number}</span>? This will also remove linked tasks and approval history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddPurchaseRequestDialog open={showAdd} onOpenChange={setShowAdd} />
      {editPR && <EditPurchaseRequestDialog request={editPR} open={!!editPR} onOpenChange={open => { if (!open) setEditPR(null); }} />}
      {selectedPR && <PurchaseRequestDetailDialog request={selectedPR} open={!!selectedPR} onOpenChange={open => { if (!open) setSelectedPR(null); }} />}
    </div>
  );
};

export default PurchaseRequestsTab;
