import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useLeadQualification, QualificationRule } from '@/hooks/useLeadQualification';
import { Plus, Trash2, Zap, ArrowRight } from 'lucide-react';

const STAGES = [
  { value: 'new', label: 'New' },
  { value: 'engaged', label: 'Engaged' },
  { value: 'mql', label: 'MQL' },
  { value: 'sql', label: 'SQL' },
];

const QualificationRulesPanel: React.FC = () => {
  const { rules, rulesLoading, createRule, updateRule, deleteRule } = useLeadQualification();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    rule_name: '',
    from_stage: 'engaged',
    to_stage: 'mql',
    score_threshold: 60,
    auto_assign_strategy: 'round_robin',
    notify_on_trigger: true,
  });

  const handleCreate = () => {
    createRule.mutate(form, {
      onSuccess: () => {
        setOpen(false);
        setForm({ rule_name: '', from_stage: 'engaged', to_stage: 'mql', score_threshold: 60, auto_assign_strategy: 'round_robin', notify_on_trigger: true });
      },
    });
  };

  const toggleActive = (rule: QualificationRule) => {
    updateRule.mutate({ id: rule.id, is_active: !rule.is_active });
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-amber-500" />
            Auto-Qualification Rules
          </CardTitle>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 text-xs"><Plus className="h-3 w-3 mr-1" />Add Rule</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle className="text-sm">New Qualification Rule</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Rule Name</Label>
                  <Input value={form.rule_name} onChange={e => setForm(f => ({ ...f, rule_name: e.target.value }))} placeholder="e.g. High-score MQL promotion" className="h-8 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">From Stage</Label>
                    <Select value={form.from_stage} onValueChange={v => setForm(f => ({ ...f, from_stage: v }))}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{STAGES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">To Stage</Label>
                    <Select value={form.to_stage} onValueChange={v => setForm(f => ({ ...f, to_stage: v }))}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{STAGES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Score Threshold (prospect score ≥ this → auto-promote)</Label>
                  <Input type="number" value={form.score_threshold} onChange={e => setForm(f => ({ ...f, score_threshold: parseInt(e.target.value) || 0 }))} className="h-8 text-xs" />
                </div>
                <div>
                  <Label className="text-xs">Assignment Strategy</Label>
                  <Select value={form.auto_assign_strategy} onValueChange={v => setForm(f => ({ ...f, auto_assign_strategy: v }))}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="round_robin">Round Robin</SelectItem>
                      <SelectItem value="least_loaded">Least Loaded</SelectItem>
                      <SelectItem value="specific_user">Specific User</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={form.notify_on_trigger} onCheckedChange={v => setForm(f => ({ ...f, notify_on_trigger: v }))} />
                  <Label className="text-xs">Send notification on trigger</Label>
                </div>
                <Button onClick={handleCreate} disabled={!form.rule_name || createRule.isPending} size="sm" className="w-full">
                  {createRule.isPending ? 'Creating...' : 'Create Rule'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {rulesLoading ? (
          <p className="text-xs text-muted-foreground text-center py-4">Loading rules...</p>
        ) : rules.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No qualification rules configured. Add one to auto-promote prospects based on score.</p>
        ) : (
          rules.map(rule => (
            <div key={rule.id} className="flex items-center gap-3 p-2.5 rounded-md border border-border/60 bg-card">
              <Switch checked={rule.is_active} onCheckedChange={() => toggleActive(rule)} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{rule.rule_name}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Badge variant="secondary" className="text-[10px]">{rule.from_stage.toUpperCase()}</Badge>
                  <ArrowRight className="h-2.5 w-2.5 text-muted-foreground" />
                  <Badge variant="secondary" className="text-[10px]">{rule.to_stage.toUpperCase()}</Badge>
                  <span className="text-[10px] text-muted-foreground ml-1">Score ≥ {rule.score_threshold}</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/70 hover:text-destructive" onClick={() => deleteRule.mutate(rule.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default QualificationRulesPanel;
