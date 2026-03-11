import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePurchaseRequests, PR_STATUS_LABELS, PR_STATUS_COLORS, PR_PRIORITY_LABELS, PurchaseRequest } from '@/hooks/usePurchaseRequests';
import { format } from 'date-fns';
import AddPurchaseRequestDialog from './AddPurchaseRequestDialog';
import PurchaseRequestDetailDialog from './PurchaseRequestDetailDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const PurchaseRequestsTab: React.FC = () => {
  const { requests, isLoading } = usePurchaseRequests();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedPR, setSelectedPR] = useState<PurchaseRequest | null>(null);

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

  return (
    <div className="space-y-4 mt-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto flex-wrap">
          <div className="relative flex-1 max-w-sm min-w-[180px]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search requests..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><Filter className="w-3.5 h-3.5 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {Object.entries(PR_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Depts</SelectItem>
              {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              {Object.entries(PR_PRIORITY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setShowAdd(true)} size="sm"><Plus className="w-4 h-4 mr-1" />New Request</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">#</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-center">Qty</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Required</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead className="w-[30px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">No purchase requests found</TableCell></TableRow>
              ) : filtered.map(r => (
                <TableRow key={r.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedPR(r)}>
                  <TableCell className="font-mono text-xs">PR-{r.request_number}</TableCell>
                  <TableCell>
                    <p className="font-medium text-sm">{r.item_name}</p>
                    {r.item_description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{r.item_description}</p>}
                  </TableCell>
                  <TableCell className="text-sm">{r.department || '—'}</TableCell>
                  <TableCell className="text-center">{r.quantity}</TableCell>
                  <TableCell className="text-right font-medium">₹{Number(r.estimated_budget).toLocaleString()}</TableCell>
                  <TableCell><Badge className={cn('text-[10px]', priorityColors[r.priority])}>{PR_PRIORITY_LABELS[r.priority] || r.priority}</Badge></TableCell>
                  <TableCell><Badge className={cn('text-[10px]', PR_STATUS_COLORS[r.status])}>{PR_STATUS_LABELS[r.status] || r.status}</Badge></TableCell>
                  <TableCell className="text-xs">{r.required_date ? format(new Date(r.required_date), 'dd MMM yyyy') : '—'}</TableCell>
                  <TableCell className="text-sm">{(r as any).requester?.full_name || '—'}</TableCell>
                  <TableCell><ChevronRight className="w-4 h-4 text-muted-foreground" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddPurchaseRequestDialog open={showAdd} onOpenChange={setShowAdd} />
      {selectedPR && (
        <PurchaseRequestDetailDialog
          request={selectedPR}
          open={!!selectedPR}
          onOpenChange={(open) => { if (!open) setSelectedPR(null); }}
        />
      )}
    </div>
  );
};

export default PurchaseRequestsTab;
