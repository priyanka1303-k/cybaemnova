import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { useEmailSequences, useSequenceSteps } from '@/hooks/useEmailSequences';
import { Plus, Mail, Trash2, Play, Pause, Loader2, ChevronRight, Clock, MessageSquare, Smartphone } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const TRIGGER_LABELS: Record<string, string> = {
  manual: 'Manual',
  lead_created: 'Lead Created',
  deal_stage_change: 'Deal Stage Change',
  follow_up_due: 'Follow-up Due',
  lead_status_change: 'Lead Status Change',
};

const CHANNEL_ICONS: Record<string, React.ElementType> = {
  email: Mail,
  whatsapp: MessageSquare,
  sms: Smartphone,
};

const EmailDripSequences: React.FC = () => {
  const { sequences, isLoading, createSequence, toggleSequence, deleteSequence } = useEmailSequences();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { steps, addStep, deleteStep } = useSequenceSteps(selectedId || undefined);
  const [showCreate, setShowCreate] = useState(false);
  const [showAddStep, setShowAddStep] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', trigger_type: 'manual' });
  const [stepForm, setStepForm] = useState({ subject: '', body_template: '', delay_days: 0, delay_hours: 0, channel: 'email' });

  const handleCreate = async () => {
    await createSequence.mutateAsync(form);
    setShowCreate(false);
    setForm({ name: '', description: '', trigger_type: 'manual' });
  };

  const handleAddStep = async () => {
    if (!selectedId) return;
    await addStep.mutateAsync({
      sequence_id: selectedId,
      step_order: steps.length + 1,
      ...stepForm,
      delay_days: Number(stepForm.delay_days),
      delay_hours: Number(stepForm.delay_hours),
    } as any);
    setShowAddStep(false);
    setStepForm({ subject: '', body_template: '', delay_days: 0, delay_hours: 0, channel: 'email' });
  };

  const selected = sequences.find(s => s.id === selectedId);

  return (
    <MainLayout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Mail className="h-6 w-6 text-primary" />
              Email Drip Sequences
            </h1>
            <p className="text-muted-foreground text-sm">Automated multi-step communication campaigns</p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" /> New Sequence</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Sequence</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Welcome Series" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
                </div>
                <div>
                  <Label>Trigger</Label>
                  <Select value={form.trigger_type} onValueChange={v => setForm(p => ({ ...p, trigger_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(TRIGGER_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleCreate} disabled={!form.name || createSequence.isPending}>
                  {createSequence.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                  Create
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {/* Sequence List */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase">Sequences ({sequences.length})</h3>
              {sequences.map(seq => (
                <Card
                  key={seq.id}
                  className={`cursor-pointer transition-colors hover:border-primary/50 ${selectedId === seq.id ? 'border-primary' : ''}`}
                  onClick={() => setSelectedId(seq.id)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{seq.name}</p>
                        <p className="text-xs text-muted-foreground">{TRIGGER_LABELS[seq.trigger_type]}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={seq.is_active ? 'default' : 'outline'} className="text-xs">
                          {seq.is_active ? 'Active' : 'Draft'}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {sequences.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">No sequences yet</p>
              )}
            </div>

            {/* Sequence Detail */}
            <div className="md:col-span-2">
              {selected ? (
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{selected.name}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={selected.is_active}
                          onCheckedChange={v => toggleSequence.mutate({ id: selected.id, is_active: v })}
                        />
                        <Button variant="ghost" size="icon" onClick={() => {
                          deleteSequence.mutate(selected.id);
                          setSelectedId(null);
                        }}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    {selected.description && <p className="text-sm text-muted-foreground">{selected.description}</p>}
                    <Badge variant="outline">{TRIGGER_LABELS[selected.trigger_type]}</Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-sm">Steps ({steps.length})</h4>
                      <Dialog open={showAddStep} onOpenChange={setShowAddStep}>
                        <DialogTrigger asChild>
                          <Button size="sm"><Plus className="h-3 w-3 mr-1" /> Add Step</Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader><DialogTitle>Add Step</DialogTitle></DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label>Delay (days)</Label>
                                <Input type="number" min={0} value={stepForm.delay_days} onChange={e => setStepForm(p => ({ ...p, delay_days: Number(e.target.value) }))} />
                              </div>
                              <div>
                                <Label>Delay (hours)</Label>
                                <Input type="number" min={0} value={stepForm.delay_hours} onChange={e => setStepForm(p => ({ ...p, delay_hours: Number(e.target.value) }))} />
                              </div>
                            </div>
                            <div>
                              <Label>Channel</Label>
                              <Select value={stepForm.channel} onValueChange={v => setStepForm(p => ({ ...p, channel: v }))}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="email">Email</SelectItem>
                                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                                  <SelectItem value="sms">SMS</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>Subject</Label>
                              <Input value={stepForm.subject} onChange={e => setStepForm(p => ({ ...p, subject: e.target.value }))} placeholder="Follow-up on {{company}}" />
                            </div>
                            <div>
                              <Label>Body Template</Label>
                              <Textarea rows={5} value={stepForm.body_template} onChange={e => setStepForm(p => ({ ...p, body_template: e.target.value }))} placeholder="Hi {{name}}, ..." />
                              <p className="text-xs text-muted-foreground mt-1">Variables: {'{{name}}'}, {'{{company}}'}, {'{{email}}'}</p>
                            </div>
                            <Button onClick={handleAddStep} disabled={!stepForm.subject || !stepForm.body_template}>Add Step</Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>

                    <div className="space-y-3">
                      {steps.map((step, idx) => {
                        const Icon = CHANNEL_ICONS[step.channel] || Mail;
                        return (
                          <div key={step.id} className="flex items-start gap-3 p-3 border border-border rounded-lg">
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">{idx + 1}</div>
                              {idx < steps.length - 1 && <div className="w-0.5 h-6 bg-border" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="text-sm font-medium">{step.subject}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {step.delay_days > 0 && `${step.delay_days}d`}
                                {step.delay_hours > 0 && ` ${step.delay_hours}h`}
                                {step.delay_days === 0 && step.delay_hours === 0 && 'Immediately'}
                                <span>after previous</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{step.body_template}</p>
                            </div>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteStep.mutate(step.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        );
                      })}
                      {steps.length === 0 && (
                        <p className="text-center text-muted-foreground text-sm py-6">No steps yet. Add your first step above.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="flex items-center justify-center h-64 text-muted-foreground">
                  <p>Select a sequence to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default EmailDripSequences;
