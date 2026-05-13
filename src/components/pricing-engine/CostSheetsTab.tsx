import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit, Search, CheckCircle2, XCircle, Trash2, FileText, Sparkles } from 'lucide-react';
import { useCostSheets, useCostSheetStatusTransition, useDeleteCostSheet, type CostSheetStatus } from '@/hooks/useCostSheets';
import { useConvertCostSheetToQuotation } from '@/hooks/useConvertCostSheet';
import CostSheetEditor from './CostSheetEditor';
import CPQWizard from './CPQWizard';

const formatCurrency = (n: number, c = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0);

const statusVariants: Record<CostSheetStatus, string> = {
  draft: 'bg-muted text-foreground',
  pending_approval: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400',
  approved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  rejected: 'bg-destructive/15 text-destructive',
  converted: 'bg-primary/15 text-primary',
};

const CostSheetsTab: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<CostSheetStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [editorId, setEditorId] = useState<string | undefined>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const { data: sheets = [], isLoading } = useCostSheets({
    status: statusFilter === 'all' ? undefined : statusFilter,
  });
  const transition = useCostSheetStatusTransition();
  const del = useDeleteCostSheet();
  const convert = useConvertCostSheetToQuotation();
  const filtered = sheets.filter(s =>
    !search || s.title.toLowerCase().includes(search.toLowerCase())
  );

  const counts = {
    draft: sheets.filter(s => s.status === 'draft').length,
    pending: sheets.filter(s => s.status === 'pending_approval').length,
    approved: sheets.filter(s => s.status === 'approved').length,
    avgMargin: sheets.length ? sheets.reduce((s, x) => s + Number(x.margin_percent), 0) / sheets.length : 0,
  };

  const open = (id?: string) => { setEditorId(id); setEditorOpen(true); };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-xs text-muted-foreground">Drafts</div><div className="text-2xl font-bold">{counts.draft}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Pending Approval</div><div className="text-2xl font-bold">{counts.pending}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Approved</div><div className="text-2xl font-bold">{counts.approved}</div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Avg Margin</div><div className="text-2xl font-bold">{counts.avgMargin.toFixed(1)}%</div></Card>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search…" className="pl-8" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="pending_approval">Pending Approval</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="converted">Converted</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="default" className="gap-2" onClick={() => setWizardOpen(true)}>
          <Sparkles className="h-4 w-4" /> Smart CPQ Wizard
        </Button>
        <Button variant="outline" onClick={() => open()}><Plus className="h-4 w-4 mr-2" /> New Cost Sheet</Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Source</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Final Price</TableHead>
              <TableHead className="text-right">Margin</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading…</TableCell></TableRow>}
            {!isLoading && filtered.length === 0 && <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No cost sheets yet</TableCell></TableRow>}
            {filtered.map(s => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.title}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{s.source_type}</Badge></TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(Number(s.total_cost), s.currency)}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">{formatCurrency(Number(s.final_price), s.currency)}</TableCell>
                <TableCell className="text-right tabular-nums">{Number(s.margin_percent).toFixed(1)}%</TableCell>
                <TableCell><span className={`px-2 py-1 rounded text-xs ${statusVariants[s.status]}`}>{s.status.replace('_', ' ')}</span></TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => open(s.id)}><Edit className="h-4 w-4" /></Button>
                    {s.status === 'pending_approval' && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => transition.mutate({ id: s.id, status: 'approved' })}><CheckCircle2 className="h-4 w-4 text-emerald-600" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => {
                          const reason = window.prompt('Rejection reason?') || '';
                          if (reason) transition.mutate({ id: s.id, status: 'rejected', rejection_reason: reason });
                        }}><XCircle className="h-4 w-4 text-destructive" /></Button>
                      </>
                    )}
                    {s.status === 'approved' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1"
                        disabled={convert.isPending}
                        onClick={() => { if (confirm('Create a draft quotation from this cost sheet?')) convert.mutate(s.id); }}
                      >
                        <FileText className="h-4 w-4" /> To Quotation
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => { if (confirm('Archive this cost sheet?')) del.mutate(s.id); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <CostSheetEditor open={editorOpen} onOpenChange={setEditorOpen} costSheetId={editorId} />
      <CPQWizard open={wizardOpen} onOpenChange={setWizardOpen} />
    </div>
  );
};

export default CostSheetsTab;
