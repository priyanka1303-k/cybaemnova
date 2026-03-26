import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Plus, Search, Package, CheckCircle, AlertTriangle } from 'lucide-react';
import { useGoodsReceived, GRN_STATUS_LABELS, GRN_STATUS_COLORS, QUALITY_STATUS_LABELS, QUALITY_STATUS_COLORS } from '@/hooks/useGoodsReceived';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import AddGRNDialog from './AddGRNDialog';

const GoodsReceivedTab: React.FC = () => {
  const { grns, isLoading } = useGoodsReceived();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = grns.filter(g =>
    g.vendor?.vendor_name?.toLowerCase().includes(search.toLowerCase()) ||
    String(g.grn_number).includes(search)
  );

  const totalReceived = grns.reduce((s, g) => s + Number(g.total_received_qty || 0), 0);
  const totalRejected = grns.reduce((s, g) => s + Number(g.total_rejected_qty || 0), 0);
  const pendingVerification = grns.filter(g => g.status === 'submitted').length;

  return (
    <div className="space-y-4 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Package className="w-4 h-4 text-primary" /><span className="text-xs text-muted-foreground">Total GRNs</span></div>
          <p className="text-xl font-bold">{grns.length}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><CheckCircle className="w-4 h-4 text-green-500" /><span className="text-xs text-muted-foreground">Qty Received</span></div>
          <p className="text-xl font-bold">{totalReceived}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><AlertTriangle className="w-4 h-4 text-destructive" /><span className="text-xs text-muted-foreground">Qty Rejected</span></div>
          <p className="text-xl font-bold">{totalRejected}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1"><Package className="w-4 h-4 text-amber-500" /><span className="text-xs text-muted-foreground">Pending Verification</span></div>
          <p className="text-xl font-bold">{pendingVerification}</p>
        </CardContent></Card>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search GRNs..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="w-4 h-4 mr-1" />Record GRN</Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>GRN #</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>PO #</TableHead>
                <TableHead>Received Date</TableHead>
                <TableHead>Ordered</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Rejected</TableHead>
                <TableHead>Quality</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No goods received notes found</TableCell></TableRow>
              ) : filtered.map(g => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium">GRN-{g.grn_number}</TableCell>
                  <TableCell>{g.vendor?.vendor_name || '—'}</TableCell>
                  <TableCell>{g.purchase_order ? `PO-${g.purchase_order.po_number}` : '—'}</TableCell>
                  <TableCell>{format(new Date(g.received_date), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="tabular-nums">{g.total_ordered_qty}</TableCell>
                  <TableCell className="tabular-nums font-medium">{g.total_received_qty}</TableCell>
                  <TableCell className="tabular-nums">{Number(g.total_rejected_qty) > 0 ? <span className="text-destructive">{g.total_rejected_qty}</span> : '0'}</TableCell>
                  <TableCell><Badge className={cn('text-[10px]', QUALITY_STATUS_COLORS[g.quality_status])}>{QUALITY_STATUS_LABELS[g.quality_status] || g.quality_status}</Badge></TableCell>
                  <TableCell><Badge className={cn('text-[10px]', GRN_STATUS_COLORS[g.status])}>{GRN_STATUS_LABELS[g.status] || g.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddGRNDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default GoodsReceivedTab;
