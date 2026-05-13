import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { useMarginRules, useSaveMarginRule, useDeleteMarginRule, type MarginRule } from '@/hooks/useMarginRules';

const blank: Partial<MarginRule> = {
  industry: '', min_margin_percent: 10, recommended_margin_percent: 25, requires_approval_below: 15, approval_role: 'admin', is_active: true,
};

const MarginRulesTab: React.FC = () => {
  const { data: rules = [] } = useMarginRules();
  const save = useSaveMarginRule();
  const del = useDeleteMarginRule();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<MarginRule>>(blank);

  const edit = (r?: MarginRule) => { setDraft(r ?? blank); setOpen(true); };
  const submit = async () => { await save.mutateAsync({ id: draft.id, payload: draft }); setOpen(false); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">Define minimum and recommended margin thresholds. Sheets below approval threshold require manager sign-off.</p>
        <Button onClick={() => edit()}><Plus className="h-4 w-4 mr-2" /> New Rule</Button>
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Industry</TableHead>
              <TableHead className="text-right">Min %</TableHead>
              <TableHead className="text-right">Recommended %</TableHead>
              <TableHead className="text-right">Approval Below %</TableHead>
              <TableHead>Approval Role</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No rules. Default minimum 10%, recommended 25%, approval &lt; 15%.</TableCell></TableRow>}
            {rules.map(r => (
              <TableRow key={r.id}>
                <TableCell>{r.industry || 'All'}</TableCell>
                <TableCell className="text-right tabular-nums">{Number(r.min_margin_percent)}%</TableCell>
                <TableCell className="text-right tabular-nums">{Number(r.recommended_margin_percent)}%</TableCell>
                <TableCell className="text-right tabular-nums">{Number(r.requires_approval_below)}%</TableCell>
                <TableCell>{r.approval_role}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => edit(r)}><Edit className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => { if (confirm('Delete?')) del.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{draft.id ? 'Edit' : 'New'} Margin Rule</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><Label>Industry (blank = all)</Label><Input value={draft.industry || ''} onChange={e => setDraft({ ...draft, industry: e.target.value })} /></div>
            <div><Label>Min Margin %</Label><Input type="number" value={draft.min_margin_percent ?? 10} onChange={e => setDraft({ ...draft, min_margin_percent: Number(e.target.value) })} /></div>
            <div><Label>Recommended %</Label><Input type="number" value={draft.recommended_margin_percent ?? 25} onChange={e => setDraft({ ...draft, recommended_margin_percent: Number(e.target.value) })} /></div>
            <div><Label>Approval Below %</Label><Input type="number" value={draft.requires_approval_below ?? 15} onChange={e => setDraft({ ...draft, requires_approval_below: Number(e.target.value) })} /></div>
            <div><Label>Approval Role</Label><Input value={draft.approval_role || 'admin'} onChange={e => setDraft({ ...draft, approval_role: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MarginRulesTab;
