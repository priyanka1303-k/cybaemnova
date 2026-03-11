import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePurchaseRequests, PR_STATUS_LABELS, PR_PRIORITY_LABELS } from '@/hooks/usePurchaseRequests';
import { format } from 'date-fns';
import AddPurchaseRequestDialog from './AddPurchaseRequestDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const statusColor = (s: string) => {
  if (s === 'approved' || s === 'delivered') return 'default';
  if (s === 'rejected') return 'destructive';
  return 'secondary';
};

const priorityColor = (p: string) => {
  if (p === 'urgent') return 'destructive';
  if (p === 'high') return 'default';
  return 'secondary';
};

const PurchaseRequestsTab: React.FC = () => {
  const { requests, isLoading } = usePurchaseRequests();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = requests.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search && !r.item_name.toLowerCase().includes(search.toLowerCase()) && !r.department?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search requests..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]"><Filter className="w-3.5 h-3.5 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {Object.entries(PR_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No purchase requests found</TableCell></TableRow>
              ) : filtered.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">PR-{r.request_number}</TableCell>
                  <TableCell>
                    <p className="font-medium text-sm">{r.item_name}</p>
                    {r.item_description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{r.item_description}</p>}
                  </TableCell>
                  <TableCell className="text-sm">{r.department || '—'}</TableCell>
                  <TableCell className="text-center">{r.quantity}</TableCell>
                  <TableCell className="text-right font-medium">₹{Number(r.estimated_budget).toLocaleString()}</TableCell>
                  <TableCell><Badge variant={priorityColor(r.priority)} className="text-[10px]">{PR_PRIORITY_LABELS[r.priority] || r.priority}</Badge></TableCell>
                  <TableCell><Badge variant={statusColor(r.status)} className="text-[10px]">{PR_STATUS_LABELS[r.status] || r.status}</Badge></TableCell>
                  <TableCell className="text-xs">{r.required_date ? format(new Date(r.required_date), 'dd MMM yyyy') : '—'}</TableCell>
                  <TableCell className="text-sm">{(r as any).requester?.full_name || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddPurchaseRequestDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default PurchaseRequestsTab;
