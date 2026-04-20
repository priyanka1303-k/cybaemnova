import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, Save, Calculator } from 'lucide-react';
import { usePeriodIncentives, type IncentiveSlab, type PeriodIncentiveRule } from '@/hooks/usePeriodIncentives';
import { formatCurrency } from '@/lib/formatters';

const blankSlab = (): IncentiveSlab => ({ min: 0, max: 100, percentage: 2, label: 'Tier 1' });

const RulesTab: React.FC = () => {
  const { periodRules, createPeriodRule, updatePeriodRule } = usePeriodIncentives();

  const [periodType, setPeriodType] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const activeRule = useMemo(
    () => periodRules.find((r) => r.period_type === periodType && r.is_active),
    [periodRules, periodType],
  );

  const [draft, setDraft] = useState<Partial<PeriodIncentiveRule>>({});
  React.useEffect(() => {
    if (activeRule) {
      setDraft(activeRule);
    } else {
      setDraft({
        period_type: periodType,
        rule_name: `${periodType} default`,
        target_type: 'revenue',
        slabs: [
          { min: 0, max: 50, percentage: 2, label: '0–50%' },
          { min: 50, max: 100, percentage: 5, label: '50–100%' },
          { min: 100, max: null, percentage: 10, label: '100%+' },
        ],
        carry_forward_enabled: false,
        carry_forward_percentage: 0,
        is_active: true,
      });
    }
  }, [activeRule, periodType]);

  const slabs = (draft.slabs ?? []) as IncentiveSlab[];

  const updateSlab = (i: number, patch: Partial<IncentiveSlab>) => {
    setDraft((d) => ({ ...d, slabs: slabs.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }));
  };
  const addSlab = () => setDraft((d) => ({ ...d, slabs: [...slabs, blankSlab()] }));
  const removeSlab = (i: number) => setDraft((d) => ({ ...d, slabs: slabs.filter((_, idx) => idx !== i) }));

  const save = () => {
    if (activeRule?.id) {
      updatePeriodRule.mutate({ id: activeRule.id, ...draft });
    } else {
      createPeriodRule.mutate(draft as Omit<PeriodIncentiveRule, 'id' | 'created_at' | 'updated_at'>);
    }
  };

  // Simulator
  const [simRevenue, setSimRevenue] = useState<number>(100000);
  const [simTarget, setSimTarget] = useState<number>(100000);
  const simAchievement = simTarget > 0 ? (simRevenue / simTarget) * 100 : 0;
  const simSlab = useMemo(() => {
    return [...slabs].reverse().find((s) => simAchievement >= s.min && (s.max === null || simAchievement <= s.max));
  }, [slabs, simAchievement]);
  const simAmount = simSlab ? simRevenue * (Number(simSlab.percentage ?? 0) / 100) + Number(simSlab.fixed ?? 0) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Compensation Rules</h2>
        <p className="text-sm text-muted-foreground">Define slabs by achievement %. Includes a live simulator.</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Rule Editor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Period</Label>
              <Select value={periodType} onValueChange={(v) => setPeriodType(v as 'monthly' | 'quarterly' | 'yearly')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Rule Name</Label>
              <Input value={draft.rule_name ?? ''} onChange={(e) => setDraft({ ...draft, rule_name: e.target.value })} />
            </div>
            <div className="flex items-end gap-2">
              <Switch checked={!!draft.is_active} onCheckedChange={(v) => setDraft({ ...draft, is_active: v })} id="active" />
              <Label htmlFor="active" className="text-xs">Active</Label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs">Slabs (Achievement %)</Label>
              <Button size="sm" variant="outline" onClick={addSlab}><Plus className="h-3 w-3 mr-1" />Add</Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Label</TableHead>
                  <TableHead className="text-right">Min %</TableHead>
                  <TableHead className="text-right">Max %</TableHead>
                  <TableHead className="text-right">Incentive %</TableHead>
                  <TableHead className="text-right">Fixed (₹)</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slabs.map((s, i) => (
                  <TableRow key={i}>
                    <TableCell><Input className="h-8" value={s.label} onChange={(e) => updateSlab(i, { label: e.target.value })} /></TableCell>
                    <TableCell><Input type="number" className="h-8 text-right" value={s.min} onChange={(e) => updateSlab(i, { min: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input type="number" className="h-8 text-right" value={s.max ?? ''} placeholder="∞" onChange={(e) => updateSlab(i, { max: e.target.value === '' ? null : Number(e.target.value) })} /></TableCell>
                    <TableCell><Input type="number" step="0.1" className="h-8 text-right" value={s.percentage ?? 0} onChange={(e) => updateSlab(i, { percentage: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input type="number" className="h-8 text-right" value={s.fixed ?? 0} onChange={(e) => updateSlab(i, { fixed: Number(e.target.value) })} /></TableCell>
                    <TableCell className="w-10"><Button size="icon" variant="ghost" onClick={() => removeSlab(i)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-end">
            <Button onClick={save} disabled={createPeriodRule.isPending || updatePeriodRule.isPending}>
              <Save className="h-3.5 w-3.5 mr-1.5" />Save Rule
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Calculator className="h-4 w-4" />Live Simulator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-3">
            <div>
              <Label className="text-xs">Revenue (₹)</Label>
              <Input type="number" value={simRevenue} onChange={(e) => setSimRevenue(Number(e.target.value))} />
            </div>
            <div>
              <Label className="text-xs">Target (₹)</Label>
              <Input type="number" value={simTarget} onChange={(e) => setSimTarget(Number(e.target.value))} />
            </div>
            <div className="rounded-md border bg-muted/40 p-3">
              <p className="text-[10px] uppercase font-semibold text-muted-foreground">Achievement</p>
              <p className="text-xl font-bold">{simAchievement.toFixed(1)}%</p>
              <p className="text-[11px] text-muted-foreground">Slab: {simSlab?.label ?? 'none'}</p>
            </div>
            <div className="rounded-md border bg-primary/5 p-3">
              <p className="text-[10px] uppercase font-semibold text-muted-foreground">Incentive</p>
              <p className="text-xl font-bold text-primary">{formatCurrency(simAmount)}</p>
              <p className="text-[11px] text-muted-foreground">{simSlab?.percentage ?? 0}% + ₹{simSlab?.fixed ?? 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RulesTab;
