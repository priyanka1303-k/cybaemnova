import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter, MoreHorizontal, Eye, Pencil, Trash2, FileText, Clock, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';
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

interface PurchaseRequestsTabProps {
  title?: string;
  subtitle?: string;
  defaultDepartment?: string;
  lockDepartment?: boolean;
  filterDepartment?: string;
  headerAction?: React.ReactNode;
}

const PurchaseRequestsTab: React.FC<PurchaseRequestsTabProps> = ({
  title = 'Purchase Requests',
  subtitle = 'Manage procurement requests and approvals',
  defaultDepartment,
  lockDepartment,
  filterDepartment,
  headerAction,
}) => {
  const { requests: allRequests, isLoading, deleteRequest, bulkDeleteRequests } = usePurchaseRequests();
  const requests = filterDepartment
    ? allRequests.filter(r => (r.department || '').toLowerCase() === filterDepartment.toLowerCase())
    : allRequests;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dateField, setDateField] = useState<'created_at' | 'required_date'>('created_at');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequest | null>(null);
  const [editPR, setEditPR] = useState<PurchaseRequest | null>(null);
  const [deletePR, setDeletePR] = useState<PurchaseRequest | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const departments = [...new Set(requests.map(r => r.department).filter(Boolean))] as string[];

  const clearFilters = () => {
    setSearch(''); setStatusFilter('all'); setDepartmentFilter('all');
    setPriorityFilter('all'); setDateFrom(''); setDateTo('');
  };
  const hasActiveFilters = search || statusFilter !== 'all' || departmentFilter !== 'all'
    || priorityFilter !== 'all' || dateFrom || dateTo;

  const filtered = requests.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (departmentFilter !== 'all' && r.department !== departmentFilter) return false;
    if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
    if (dateFrom || dateTo) {
      const raw = dateField === 'required_date' ? r.required_date : r.created_at;
      if (!raw) return false;
      const d = new Date(raw).getTime();
      if (dateFrom && d < new Date(dateFrom).getTime()) return false;
      // include the whole "to" day
      if (dateTo && d > new Date(dateTo).getTime() + 24 * 60 * 60 * 1000 - 1) return false;
    }
    if (search) {
      const s = search.toLowerCase();
      const num = `pr-${r.request_number}`;
      if (
        !r.item_name.toLowerCase().includes(s)
        && !r.department?.toLowerCase().includes(s)
        && !(r as any).requester?.full_name?.toLowerCase().includes(s)
        && !num.includes(s)
        && !r.item_description?.toLowerCase().includes(s)
      ) return false;
    }
    return true;
  });


  const canEdit = (r: PurchaseRequest) => ['draft', 'requested', 'rejected'].includes(r.status);
  const canDelete = (r: PurchaseRequest) => ['draft', 'requested', 'rejected'].includes(r.status);
  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(r => r.id));
  const handleDelete = async () => { if (!deletePR) return; await deleteRequest.mutateAsync(deletePR.id); setDeletePR(null); };
  const handleBulkDelete = async () => { await bulkDeleteRequests.mutateAsync(selectedIds); setSelectedIds([]); };

  const statusCounts = requests.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {} as Record<string, number>);

  const kpis = [
    { label: 'Total Requests', value: requests.length, icon: FileText, gradient: 'from-blue-500/15 to-blue-600/5', iconBg: 'bg-blue-500/10', iconColor: 'text-blue-600' },
    { label: 'Pending Review', value: (statusCounts['requested'] || 0) + (statusCounts['under_review'] || 0), icon: Clock, gradient: 'from-amber-500/15 to-amber-600/5', iconBg: 'bg-amber-500/10', iconColor: 'text-amber-600' },
    { label: 'Approved', value: statusCounts['approved'] || 0, icon: CheckCircle2, gradient: 'from-green-500/15 to-green-600/5', iconBg: 'bg-green-500/10', iconColor: 'text-green-600' },
    { label: 'Rejected', value: statusCounts['rejected'] || 0, icon: AlertTriangle, gradient: 'from-red-500/15 to-red-600/5', iconBg: 'bg-red-500/10', iconColor: 'text-red-600' },
  ];

  return (
    <div className="space-y-5 mt-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {headerAction}
          <Button onClick={() => setShowAdd(true)} className="shadow-sm rounded-xl gap-2"><Plus className="w-4 h-4" />New Request</Button>
        </div>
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
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-1 flex-wrap">
              <div className="relative flex-1 max-w-sm min-w-[180px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search requests..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 bg-muted/30 border-0 rounded-lg" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px] h-9 bg-muted/30 border-0 rounded-lg"><Filter className="w-3.5 h-3.5 mr-1" /><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">All Status</SelectItem>{Object.entries(PR_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-[140px] h-9 bg-muted/30 border-0 rounded-lg"><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent><SelectItem value="all">All Depts</SelectItem>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[120px] h-9 bg-muted/30 border-0 rounded-lg"><SelectValue placeholder="Priority" /></SelectTrigger>
                <SelectContent><SelectItem value="all">All Priority</SelectItem>{Object.entries(PR_PRIORITY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={dateField} onValueChange={(v: 'created_at' | 'required_date') => setDateField(v)}>
                <SelectTrigger className="w-[130px] h-9 bg-muted/30 border-0 rounded-lg"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">Created date</SelectItem>
                  <SelectItem value="required_date">Required date</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="w-[140px] h-9 bg-muted/30 border-0 rounded-lg"
                aria-label="Date from"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="w-[140px] h-9 bg-muted/30 border-0 rounded-lg"
                aria-label="Date to"
              />
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 rounded-lg text-xs">
                  Clear
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">{filtered.length} of {requests.length}</p>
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
                <TableHead className="w-[70px] font-semibold text-xs text-muted-foreground">#</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Item</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Department</TableHead>
                <TableHead className="text-center font-semibold text-xs text-muted-foreground">Qty</TableHead>
                <TableHead className="text-right font-semibold text-xs text-muted-foreground">Budget</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Priority</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Status</TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground">Required</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-muted-foreground text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-20">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-20">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-4 rounded-2xl bg-muted/50"><FileText className="w-8 h-8 text-muted-foreground/50" /></div>
                    <p className="text-sm font-medium">No purchase requests found</p>
                  </div>
                </TableCell></TableRow>
              ) : filtered.map(r => (
                <TableRow key={r.id} className="cursor-pointer hover:bg-muted/20 transition-colors group border-b border-border/50" onClick={() => setSelectedPR(r)}>
                  <TableCell onClick={e => e.stopPropagation()}><Checkbox checked={selectedIds.includes(r.id)} onCheckedChange={() => toggleSelect(r.id)} /></TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-primary">PR-{r.request_number}</TableCell>
                  <TableCell>
                    <p className="font-medium text-sm">{r.item_name}</p>
                    {r.item_description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{r.item_description}</p>}
                  </TableCell>
                  <TableCell className="text-sm">{r.department || '—'}</TableCell>
                  <TableCell className="text-center tabular-nums">{r.quantity}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">₹{Number(r.estimated_budget).toLocaleString()}</TableCell>
                  <TableCell><Badge className={cn('text-[10px] border-0', priorityColors[r.priority])}>{PR_PRIORITY_LABELS[r.priority] || r.priority}</Badge></TableCell>
                  <TableCell><Badge className={cn('text-[10px] border-0', PR_STATUS_COLORS[r.status])}>{PR_STATUS_LABELS[r.status] || r.status}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.required_date ? format(new Date(r.required_date), 'dd MMM yyyy') : '—'}</TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40 rounded-xl">
                        <DropdownMenuItem onClick={() => setSelectedPR(r)} className="rounded-lg"><Eye className="h-3.5 w-3.5 mr-2" />View</DropdownMenuItem>
                        {canEdit(r) && <DropdownMenuItem onClick={() => setEditPR(r)} className="rounded-lg"><Pencil className="h-3.5 w-3.5 mr-2" />Edit</DropdownMenuItem>}
                        {canDelete(r) && <><DropdownMenuSeparator /><DropdownMenuItem onClick={() => setDeletePR(r)} className="text-destructive focus:text-destructive rounded-lg"><Trash2 className="h-3.5 w-3.5 mr-2" />Delete</DropdownMenuItem></>}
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
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Purchase Request</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete <span className="font-semibold">PR-{deletePR?.request_number}</span>? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddPurchaseRequestDialog open={showAdd} onOpenChange={setShowAdd} defaultDepartment={defaultDepartment} lockDepartment={lockDepartment} />
      {editPR && <EditPurchaseRequestDialog request={editPR} open={!!editPR} onOpenChange={open => { if (!open) setEditPR(null); }} />}
      {selectedPR && <PurchaseRequestDetailDialog request={selectedPR} open={!!selectedPR} onOpenChange={open => { if (!open) setSelectedPR(null); }} />}
    </div>
  );
};

export default PurchaseRequestsTab;
