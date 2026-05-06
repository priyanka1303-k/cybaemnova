import React, { useState } from 'react';
import { Shield, Plus, Trash2, Pencil, Zap, AlertTriangle, PlayCircle, Users } from 'lucide-react';
import AssignmentPoolTab from '@/components/itsm/AssignmentPoolTab';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  useSlaPolicies, useEscalationRules,
  useSavePolicy, useDeletePolicy,
  useSaveRule, useDeleteRule,
  useScanBreaches,
  type SlaPolicy, type EscalationRule,
} from '@/hooks/useSlaEngine';
import { useItsmRole } from '@/hooks/useItsmRole';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const priorityBadge = (p: string) => {
  const cls: Record<string, string> = {
    low: 'bg-muted text-foreground',
    medium: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    high: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
    critical: 'bg-red-500/10 text-red-600 border-red-500/20',
  };
  return <Badge variant="outline" className={cls[p] ?? ''}>{p}</Badge>;
};

const PolicyDialog: React.FC<{
  open: boolean; onClose: () => void; policy?: SlaPolicy | null;
}> = ({ open, onClose, policy }) => {
  const save = useSavePolicy();
  const [form, setForm] = useState<Partial<SlaPolicy>>(
    policy ?? { name: '', priority: 'medium', response_hours: 4, resolution_hours: 24, is_active: true, business_hours_only: false }
  );
  React.useEffect(() => {
    setForm(policy ?? { name: '', priority: 'medium', response_hours: 4, resolution_hours: 24, is_active: true, business_hours_only: false });
  }, [policy, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{policy ? 'Edit' : 'New'} SLA Policy</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea rows={2} value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Response (hrs)</Label>
              <Input type="number" value={form.response_hours ?? 0}
                onChange={(e) => setForm({ ...form, response_hours: parseInt(e.target.value) || 0 })} />
            </div>
            <div>
              <Label>Resolution (hrs)</Label>
              <Input type="number" value={form.resolution_hours ?? 0}
                onChange={(e) => setForm({ ...form, resolution_hours: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch checked={!!form.is_active} onCheckedChange={(c) => setForm({ ...form, is_active: c })} />
              <Label>Active</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={!!form.business_hours_only} onCheckedChange={(c) => setForm({ ...form, business_hours_only: c })} />
              <Label>Business hours only</Label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!form.name || save.isPending}
            onClick={() => save.mutate(form as any, { onSuccess: onClose })}
          >Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RuleDialog: React.FC<{
  open: boolean; onClose: () => void; rule?: EscalationRule | null;
}> = ({ open, onClose, rule }) => {
  const save = useSaveRule();
  const [form, setForm] = useState<Partial<EscalationRule>>(
    rule ?? { name: '', priority: null, trigger_type: 'sla_breach', threshold_percent: 100, escalation_level: 1, bump_priority: false, is_active: true }
  );
  React.useEffect(() => {
    setForm(rule ?? { name: '', priority: null, trigger_type: 'sla_breach', threshold_percent: 100, escalation_level: 1, bump_priority: false, is_active: true });
  }, [rule, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{rule ? 'Edit' : 'New'} Escalation Rule</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Priority (any)</Label>
              <Select value={form.priority ?? 'any'} onValueChange={(v) => setForm({ ...form, priority: v === 'any' ? null : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  {PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Threshold %</Label>
              <Input type="number" value={form.threshold_percent ?? 100}
                onChange={(e) => setForm({ ...form, threshold_percent: parseInt(e.target.value) || 100 })} />
            </div>
            <div>
              <Label>Level</Label>
              <Input type="number" value={form.escalation_level ?? 1}
                onChange={(e) => setForm({ ...form, escalation_level: parseInt(e.target.value) || 1 })} />
            </div>
          </div>
          <div>
            <Label>Trigger Type</Label>
            <Select value={form.trigger_type} onValueChange={(v) => setForm({ ...form, trigger_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sla_breach">SLA Breach</SelectItem>
                <SelectItem value="no_response">No Response</SelectItem>
                <SelectItem value="no_resolution">No Resolution</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch checked={!!form.bump_priority} onCheckedChange={(c) => setForm({ ...form, bump_priority: c })} />
              <Label>Bump priority on breach</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={!!form.is_active} onCheckedChange={(c) => setForm({ ...form, is_active: c })} />
              <Label>Active</Label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={!form.name || save.isPending}
            onClick={() => save.mutate(form as any, { onSuccess: onClose })}
          >Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const SlaEscalationsPage: React.FC = () => {
  const { isItManager } = useItsmRole();
  const { data: policies = [], isLoading: pLoad } = useSlaPolicies();
  const { data: rules = [], isLoading: rLoad } = useEscalationRules();
  const delPolicy = useDeletePolicy();
  const delRule = useDeleteRule();
  const scan = useScanBreaches();

  const [policyDialog, setPolicyDialog] = useState<{ open: boolean; policy?: SlaPolicy | null }>({ open: false });
  const [ruleDialog, setRuleDialog] = useState<{ open: boolean; rule?: EscalationRule | null }>({ open: false });

  return (
    <ItsmPageShell
      title="SLA & Escalations"
      description="Configure SLA policies and escalation matrix"
      icon={<Shield className="h-6 w-6 text-primary" />}
    >
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => scan.mutate()} disabled={scan.isPending}>
          <PlayCircle className="h-4 w-4 mr-1" /> Run breach scan
        </Button>
      </div>

      <Tabs defaultValue="policies">
        <TabsList>
          <TabsTrigger value="policies"><Shield className="h-4 w-4 mr-1" />SLA Policies ({policies.length})</TabsTrigger>
          <TabsTrigger value="rules"><Zap className="h-4 w-4 mr-1" />Escalation Rules ({rules.length})</TabsTrigger>
          <TabsTrigger value="pool"><Users className="h-4 w-4 mr-1" />Assignment Pool</TabsTrigger>
        </TabsList>

        <TabsContent value="policies" className="mt-4">
          <Card className="p-4">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h3 className="font-semibold">SLA Policies</h3>
                <p className="text-sm text-muted-foreground">Auto-applied to tickets based on priority and category.</p>
              </div>
              {isItManager && (
                <Button onClick={() => setPolicyDialog({ open: true, policy: null })}>
                  <Plus className="h-4 w-4 mr-1" /> New Policy
                </Button>
              )}
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Response</TableHead>
                  <TableHead>Resolution</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pLoad ? (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">Loading…</TableCell></TableRow>
                ) : policies.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No policies yet. Defaults apply.</TableCell></TableRow>
                ) : policies.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{priorityBadge(p.priority)}</TableCell>
                    <TableCell>{p.response_hours}h</TableCell>
                    <TableCell>{p.resolution_hours}h</TableCell>
                    <TableCell>
                      {p.is_active
                        ? <Badge className="bg-green-500/10 text-green-600 border-green-500/20" variant="outline">Active</Badge>
                        : <Badge variant="outline">Inactive</Badge>}
                    </TableCell>
                    <TableCell>
                      {isItManager && (
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => setPolicyDialog({ open: true, policy: p })}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => delPolicy.mutate(p.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="rules" className="mt-4">
          <Card className="p-4">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h3 className="font-semibold">Escalation Rules</h3>
                <p className="text-sm text-muted-foreground">Triggered when tickets breach their SLA.</p>
              </div>
              {isItManager && (
                <Button onClick={() => setRuleDialog({ open: true, rule: null })}>
                  <Plus className="h-4 w-4 mr-1" /> New Rule
                </Button>
              )}
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Bump</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rLoad ? (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">Loading…</TableCell></TableRow>
                ) : rules.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">No escalation rules configured.</TableCell></TableRow>
                ) : rules.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.priority ? priorityBadge(r.priority) : <Badge variant="outline">Any</Badge>}</TableCell>
                    <TableCell><Badge variant="outline">{r.trigger_type}</Badge></TableCell>
                    <TableCell>L{r.escalation_level}</TableCell>
                    <TableCell>{r.bump_priority ? <AlertTriangle className="h-4 w-4 text-orange-500" /> : '—'}</TableCell>
                    <TableCell>
                      {r.is_active
                        ? <Badge className="bg-green-500/10 text-green-600 border-green-500/20" variant="outline">Active</Badge>
                        : <Badge variant="outline">Inactive</Badge>}
                    </TableCell>
                    <TableCell>
                      {isItManager && (
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => setRuleDialog({ open: true, rule: r })}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => delRule.mutate(r.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="pool" className="mt-4">
          <AssignmentPoolTab />
        </TabsContent>
      </Tabs>

      <PolicyDialog open={policyDialog.open} onClose={() => setPolicyDialog({ open: false })} policy={policyDialog.policy} />
      <RuleDialog open={ruleDialog.open} onClose={() => setRuleDialog({ open: false })} rule={ruleDialog.rule} />
    </ItsmPageShell>
  );
};

export default SlaEscalationsPage;
