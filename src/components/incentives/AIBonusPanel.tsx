import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Brain, Plus, Sparkles, TrendingUp, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const AIBonusPanel: React.FC = () => {
  const { tenantId, user } = useAuth();
  const { aiBonus, createAIBonus, markAsPaid } = useIncentiveEngine();
  const { users } = useUsers();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    user_id: '', ai_score: '', bonus_amount: '', calculation_reason: '',
    win_rate_improvement: '', sales_cycle_reduction: '', upsell_success_rate: '', churn_prevention_score: '',
    period_start: '', period_end: '',
  });

  const salesUsers = users.filter(u => u.role === 'sales_executive');

  const handleSubmit = async () => {
    if (!tenantId || !form.user_id) return;
    await createAIBonus.mutateAsync({
      tenant_id: tenantId,
      user_id: form.user_id,
      ai_score: Number(form.ai_score || 0),
      bonus_amount: Number(form.bonus_amount || 0),
      calculation_reason: form.calculation_reason || null,
      win_rate_improvement: form.win_rate_improvement ? Number(form.win_rate_improvement) : null,
      sales_cycle_reduction: form.sales_cycle_reduction ? Number(form.sales_cycle_reduction) : null,
      upsell_success_rate: form.upsell_success_rate ? Number(form.upsell_success_rate) : null,
      churn_prevention_score: form.churn_prevention_score ? Number(form.churn_prevention_score) : null,
      payout_status: 'pending',
      period_start: form.period_start || null,
      period_end: form.period_end || null,
    });
    setOpen(false);
  };

  const totalAIBonus = aiBonus.reduce((sum, b) => sum + b.bonus_amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            AI Performance Bonus
          </h2>
          <p className="text-sm text-muted-foreground">Bonuses driven by AI-measured performance improvements</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add AI Bonus
        </Button>
      </div>

      {/* AI Factor Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Win Rate Improvement', icon: TrendingUp },
          { label: 'Sales Cycle Reduction', icon: TrendingUp },
          { label: 'Upsell Success', icon: Sparkles },
          { label: 'Churn Prevention', icon: Brain },
        ].map(({ label, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-4 w-4 text-primary" />
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
              <p className="text-lg font-bold">AI Driven</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {aiBonus.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Brain className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No AI performance bonuses recorded</p>
            <p className="text-xs text-muted-foreground mt-1">Bonuses are calculated based on AI-measured sales improvements</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Bonus Records</CardTitle>
              <span className="text-sm font-semibold text-primary">Total: {formatCurrency(totalAIBonus)}</span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rep</TableHead>
                  <TableHead className="text-right">AI Score</TableHead>
                  <TableHead className="text-right">Bonus</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {aiBonus.map(b => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium text-sm">{b.user_name || '—'}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className="font-mono">{b.ai_score.toFixed(1)}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary">{formatCurrency(b.bonus_amount)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{b.calculation_reason || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={b.payout_status === 'paid' ? 'default' : b.payout_status === 'approved' ? 'secondary' : 'outline'} className="capitalize">
                        {b.payout_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{new Date(b.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Record AI Performance Bonus</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Sales Rep *</Label>
              <Select value={form.user_id} onValueChange={v => setForm(f => ({ ...f, user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select rep..." /></SelectTrigger>
                <SelectContent>
                  {salesUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>AI Score (0–100)</Label>
                <Input type="number" min="0" max="100" placeholder="85" value={form.ai_score} onChange={e => setForm(f => ({ ...f, ai_score: e.target.value }))} />
              </div>
              <div>
                <Label>Bonus Amount (₹)</Label>
                <Input type="number" placeholder="0" value={form.bonus_amount} onChange={e => setForm(f => ({ ...f, bonus_amount: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Win Rate Improvement %</Label>
                <Input type="number" placeholder="0" value={form.win_rate_improvement} onChange={e => setForm(f => ({ ...f, win_rate_improvement: e.target.value }))} />
              </div>
              <div>
                <Label>Sales Cycle Reduction %</Label>
                <Input type="number" placeholder="0" value={form.sales_cycle_reduction} onChange={e => setForm(f => ({ ...f, sales_cycle_reduction: e.target.value }))} />
              </div>
              <div>
                <Label>Upsell Success Rate %</Label>
                <Input type="number" placeholder="0" value={form.upsell_success_rate} onChange={e => setForm(f => ({ ...f, upsell_success_rate: e.target.value }))} />
              </div>
              <div>
                <Label>Churn Prevention Score</Label>
                <Input type="number" placeholder="0" value={form.churn_prevention_score} onChange={e => setForm(f => ({ ...f, churn_prevention_score: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Calculation Reason</Label>
              <Input placeholder="e.g. Reduced avg deal cycle by 30%, increased upsell rate..." value={form.calculation_reason} onChange={e => setForm(f => ({ ...f, calculation_reason: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Period Start</Label>
                <Input type="date" value={form.period_start} onChange={e => setForm(f => ({ ...f, period_start: e.target.value }))} />
              </div>
              <div>
                <Label>Period End</Label>
                <Input type="date" value={form.period_end} onChange={e => setForm(f => ({ ...f, period_end: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createAIBonus.isPending}>
              {createAIBonus.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Bonus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AIBonusPanel;
