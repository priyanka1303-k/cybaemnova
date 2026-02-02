import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Plus, Trash2, Play, Pause, Settings, Zap, Filter, ArrowRight,
  Clock, Bell, Mail, MessageSquare, Users, Target, CheckCircle2, XCircle,
  Loader2, ChevronRight, FileText, Bot, AlertTriangle, History
} from 'lucide-react';
import { useAutomationEngine, TRIGGER_EVENTS, ACTION_TYPES, CONDITION_OPERATORS, Automation, AutomationTemplate } from '@/hooks/useAutomationEngine';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

const AutomationBuilder: React.FC = () => {
  const {
    automations,
    templates,
    executions,
    isLoading,
    createAutomation,
    createFromTemplate,
    updateStatus,
    deleteAutomation,
    testAutomation,
  } = useAutomationEngine();

  const [activeTab, setActiveTab] = useState('list');
  const [selectedAutomation, setSelectedAutomation] = useState<Automation | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const activeAutomations = automations.filter(a => a.status === 'active');
  const draftAutomations = automations.filter(a => a.status === 'draft');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-600 border-green-200';
      case 'paused': return 'bg-yellow-500/10 text-yellow-600 border-yellow-200';
      case 'draft': return 'bg-gray-500/10 text-gray-600 border-gray-200';
      default: return 'bg-muted';
    }
  };

  const getModuleIcon = (module: string) => {
    switch (module) {
      case 'prospect': return Users;
      case 'lead': return Target;
      case 'deal': return FileText;
      case 'delivery': return Clock;
      case 'client': return Users;
      case 'finance': return FileText;
      default: return Zap;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Automation Engine</h2>
          <p className="text-muted-foreground">Create and manage automated workflows</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowTemplates(true)}>
            <FileText className="w-4 h-4 mr-2" />
            Templates
          </Button>
          <Button onClick={() => setActiveTab('create')}>
            <Plus className="w-4 h-4 mr-2" />
            New Automation
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 text-green-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeAutomations.length}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gray-100 text-gray-600">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{draftAutomations.length}</p>
                <p className="text-sm text-muted-foreground">Drafts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                <History className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{executions.filter(e => e.status === 'success').length}</p>
                <p className="text-sm text-muted-foreground">Executions Today</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{templates.length}</p>
                <p className="text-sm text-muted-foreground">Templates</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="list">All Automations</TabsTrigger>
          <TabsTrigger value="create">Create New</TabsTrigger>
          <TabsTrigger value="logs">Execution Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-4">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : automations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Zap className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No automations yet</h3>
                <p className="text-muted-foreground mb-4">Create your first automation or start from a template</p>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => setShowTemplates(true)}>
                    Use Template
                  </Button>
                  <Button onClick={() => setActiveTab('create')}>
                    Create New
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {automations.map((automation) => {
                const ModuleIcon = getModuleIcon(automation.module);
                return (
                  <Card key={automation.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-primary/10">
                            <ModuleIcon className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{automation.name}</h4>
                              <Badge variant="outline" className={getStatusColor(automation.status)}>
                                {automation.status}
                              </Badge>
                              <Badge variant="outline" className="capitalize">
                                {automation.priority}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {automation.description || `${automation.module} automation`}
                            </p>
                            <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                              <span>{automation.triggers?.length || 0} triggers</span>
                              <span>{automation.conditions?.length || 0} conditions</span>
                              <span>{automation.actions?.length || 0} actions</span>
                              {automation.last_executed_at && (
                                <span>
                                  Last run: {formatDistanceToNow(new Date(automation.last_executed_at), { addSuffix: true })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {automation.status === 'active' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus.mutate({ id: automation.id, status: 'paused' })}
                            >
                              <Pause className="w-4 h-4 mr-1" />
                              Pause
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus.mutate({ id: automation.id, status: 'active' })}
                            >
                              <Play className="w-4 h-4 mr-1" />
                              Activate
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedAutomation(automation)}
                          >
                            <Settings className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => deleteAutomation.mutate(automation.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="create" className="mt-4">
          <AutomationForm
            onSuccess={() => setActiveTab('list')}
            createAutomation={createAutomation}
          />
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <ExecutionLogs executions={executions} />
        </TabsContent>
      </Tabs>

      {/* Templates Dialog */}
      <Dialog open={showTemplates} onOpenChange={setShowTemplates}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Automation Templates</DialogTitle>
            <DialogDescription>Start with a pre-built automation template</DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-3">
              {templates.map((template) => (
                <Card key={template.id} className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{template.name}</h4>
                          <Badge variant="outline" className="capitalize">{template.category}</Badge>
                          <Badge variant="secondary">{template.module}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{template.description}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Used {template.usage_count} times
                        </p>
                      </div>
                      <Button
                        onClick={() => {
                          createFromTemplate.mutate(template.id);
                          setShowTemplates(false);
                        }}
                        disabled={createFromTemplate.isPending}
                      >
                        {createFromTemplate.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>Use Template</>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Automation Detail Dialog */}
      {selectedAutomation && (
        <Dialog open={!!selectedAutomation} onOpenChange={() => setSelectedAutomation(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedAutomation.name}</DialogTitle>
              <DialogDescription>Automation configuration</DialogDescription>
            </DialogHeader>
            <AutomationDetail automation={selectedAutomation} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

// Automation Form Component
const AutomationForm: React.FC<{
  onSuccess: () => void;
  createAutomation: any;
}> = ({ onSuccess, createAutomation }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    module: 'lead' as Automation['module'],
    priority: 'medium' as Automation['priority'],
    trigger: {
      trigger_type: 'event_based' as 'time_based' | 'event_based' | 'ai_based',
      trigger_event: '',
      trigger_config: {},
    },
    conditions: [] as any[],
    actions: [] as any[],
  });

  const addCondition = () => {
    setFormData({
      ...formData,
      conditions: [
        ...formData.conditions,
        { field_path: '', operator: 'equals', value: '', logic_operator: 'AND' },
      ],
    });
  };

  const addAction = () => {
    setFormData({
      ...formData,
      actions: [
        ...formData.actions,
        { action_type: '', action_category: 'sales', action_config: {}, delay_minutes: 0 },
      ],
    });
  };

  const handleSubmit = async () => {
    await createAutomation.mutateAsync({
      name: formData.name,
      description: formData.description,
      module: formData.module,
      priority: formData.priority,
      triggers: [formData.trigger],
      conditions: formData.conditions,
      actions: formData.actions,
    });
    onSuccess();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Automation</CardTitle>
        <CardDescription>Step {step} of 4</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label>Automation Name</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., HOT Lead Alert"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="What does this automation do?"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Module</Label>
                <Select value={formData.module} onValueChange={(v) => setFormData({ ...formData, module: v as any })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prospect">Prospect</SelectItem>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="deal">Deal</SelectItem>
                    <SelectItem value="delivery">Delivery</SelectItem>
                    <SelectItem value="client">Client</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                    <SelectItem value="incentive">Incentive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v as any })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Trigger */}
        {step === 2 && (
          <div className="space-y-4">
            <Alert>
              <Zap className="w-4 h-4" />
              <AlertDescription>
                Define when this automation should trigger
              </AlertDescription>
            </Alert>
            <div>
              <Label>Trigger Type</Label>
              <Select
                value={formData.trigger.trigger_type}
                onValueChange={(v) => setFormData({
                  ...formData,
                  trigger: { ...formData.trigger, trigger_type: v as any, trigger_event: '' }
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="event_based">Event-Based</SelectItem>
                  <SelectItem value="time_based">Time-Based</SelectItem>
                  <SelectItem value="ai_based">AI-Based</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Trigger Event</Label>
              <Select
                value={formData.trigger.trigger_event}
                onValueChange={(v) => setFormData({
                  ...formData,
                  trigger: { ...formData.trigger, trigger_event: v }
                })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select trigger event" />
                </SelectTrigger>
                <SelectContent>
                  {TRIGGER_EVENTS[formData.trigger.trigger_type].map((event) => (
                    <SelectItem key={event.value} value={event.value}>
                      {event.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {formData.trigger.trigger_type === 'time_based' && (
              <div>
                <Label>Time Threshold</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Value"
                    onChange={(e) => setFormData({
                      ...formData,
                      trigger: {
                        ...formData.trigger,
                        trigger_config: { ...formData.trigger.trigger_config, value: parseInt(e.target.value) }
                      }
                    })}
                  />
                  <Select
                    onValueChange={(v) => setFormData({
                      ...formData,
                      trigger: {
                        ...formData.trigger,
                        trigger_config: { ...formData.trigger.trigger_config, unit: v }
                      }
                    })}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hours">Hours</SelectItem>
                      <SelectItem value="days">Days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Conditions */}
        {step === 3 && (
          <div className="space-y-4">
            <Alert>
              <Filter className="w-4 h-4" />
              <AlertDescription>
                Add conditions to filter when this automation runs (optional)
              </AlertDescription>
            </Alert>
            {formData.conditions.map((condition, idx) => (
              <div key={idx} className="flex gap-2 items-start p-3 border rounded-lg">
                <div className="flex-1 grid grid-cols-3 gap-2">
                  <Input
                    placeholder="Field path (e.g., lead.status)"
                    value={condition.field_path}
                    onChange={(e) => {
                      const newConditions = [...formData.conditions];
                      newConditions[idx].field_path = e.target.value;
                      setFormData({ ...formData, conditions: newConditions });
                    }}
                  />
                  <Select
                    value={condition.operator}
                    onValueChange={(v) => {
                      const newConditions = [...formData.conditions];
                      newConditions[idx].operator = v;
                      setFormData({ ...formData, conditions: newConditions });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CONDITION_OPERATORS.map((op) => (
                        <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Value"
                    value={condition.value}
                    onChange={(e) => {
                      const newConditions = [...formData.conditions];
                      newConditions[idx].value = e.target.value;
                      setFormData({ ...formData, conditions: newConditions });
                    }}
                  />
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    const newConditions = formData.conditions.filter((_, i) => i !== idx);
                    setFormData({ ...formData, conditions: newConditions });
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" onClick={addCondition}>
              <Plus className="w-4 h-4 mr-2" />
              Add Condition
            </Button>
          </div>
        )}

        {/* Step 4: Actions */}
        {step === 4 && (
          <div className="space-y-4">
            <Alert>
              <ArrowRight className="w-4 h-4" />
              <AlertDescription>
                Define actions to execute when conditions are met
              </AlertDescription>
            </Alert>
            {formData.actions.map((action, idx) => (
              <div key={idx} className="p-3 border rounded-lg space-y-2">
                <div className="flex gap-2">
                  <Select
                    value={action.action_category}
                    onValueChange={(v) => {
                      const newActions = [...formData.actions];
                      newActions[idx].action_category = v;
                      newActions[idx].action_type = '';
                      setFormData({ ...formData, actions: newActions });
                    }}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sales">Sales</SelectItem>
                      <SelectItem value="communication">Communication</SelectItem>
                      <SelectItem value="delivery">Delivery</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="ai">AI</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={action.action_type}
                    onValueChange={(v) => {
                      const newActions = [...formData.actions];
                      newActions[idx].action_type = v;
                      setFormData({ ...formData, actions: newActions });
                    }}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select action" />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTION_TYPES[action.action_category as keyof typeof ACTION_TYPES]?.map((a) => (
                        <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      const newActions = formData.actions.filter((_, i) => i !== idx);
                      setFormData({ ...formData, actions: newActions });
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                {/* Action config fields based on type */}
                {action.action_type === 'notify' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Notify role (e.g., manager)"
                      onChange={(e) => {
                        const newActions = [...formData.actions];
                        newActions[idx].action_config = { ...newActions[idx].action_config, notify_role: e.target.value };
                        setFormData({ ...formData, actions: newActions });
                      }}
                    />
                    <Input
                      placeholder="Message template"
                      onChange={(e) => {
                        const newActions = [...formData.actions];
                        newActions[idx].action_config = { ...newActions[idx].action_config, message: e.target.value };
                        setFormData({ ...formData, actions: newActions });
                      }}
                    />
                  </div>
                )}
                {action.action_type === 'create_task' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Task title"
                      onChange={(e) => {
                        const newActions = [...formData.actions];
                        newActions[idx].action_config = { ...newActions[idx].action_config, title: e.target.value };
                        setFormData({ ...formData, actions: newActions });
                      }}
                    />
                    <Select
                      onValueChange={(v) => {
                        const newActions = [...formData.actions];
                        newActions[idx].action_config = { ...newActions[idx].action_config, priority: v };
                        setFormData({ ...formData, actions: newActions });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            ))}
            <Button variant="outline" onClick={addAction}>
              <Plus className="w-4 h-4 mr-2" />
              Add Action
            </Button>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button variant="outline" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}>
            Previous
          </Button>
          {step < 4 ? (
            <Button onClick={() => setStep(step + 1)}>
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={createAutomation.isPending}>
              {createAutomation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Automation'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Automation Detail Component
const AutomationDetail: React.FC<{ automation: Automation }> = ({ automation }) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-muted-foreground">Module</Label>
          <p className="font-medium capitalize">{automation.module}</p>
        </div>
        <div>
          <Label className="text-muted-foreground">Priority</Label>
          <p className="font-medium capitalize">{automation.priority}</p>
        </div>
        <div>
          <Label className="text-muted-foreground">Status</Label>
          <Badge className="mt-1">{automation.status}</Badge>
        </div>
        <div>
          <Label className="text-muted-foreground">Executions Today</Label>
          <p className="font-medium">{automation.executions_today} / {automation.daily_limit}</p>
        </div>
      </div>

      <div>
        <Label className="text-muted-foreground">Triggers</Label>
        <div className="mt-2 space-y-2">
          {automation.triggers?.map((trigger) => (
            <div key={trigger.id} className="p-2 bg-muted rounded-lg text-sm">
              <span className="font-medium capitalize">{trigger.trigger_type}:</span> {trigger.trigger_event}
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-muted-foreground">Conditions ({automation.conditions?.length || 0})</Label>
        <div className="mt-2 space-y-2">
          {automation.conditions?.map((condition) => (
            <div key={condition.id} className="p-2 bg-muted rounded-lg text-sm">
              {condition.field_path} {condition.operator} {JSON.stringify(condition.value)}
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-muted-foreground">Actions ({automation.actions?.length || 0})</Label>
        <div className="mt-2 space-y-2">
          {automation.actions?.map((action) => (
            <div key={action.id} className="p-2 bg-muted rounded-lg text-sm">
              {action.action_order}. [{action.action_category}] {action.action_type}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Execution Logs Component
const ExecutionLogs: React.FC<{ executions: any[] }> = ({ executions }) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'partial': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Execution Logs</CardTitle>
        <CardDescription>Recent automation executions</CardDescription>
      </CardHeader>
      <CardContent>
        {executions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No executions yet
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="space-y-2">
              {executions.map((exec) => (
                <div key={exec.id} className="flex items-center gap-3 p-3 border rounded-lg">
                  {getStatusIcon(exec.status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{exec.automation_name}</span>
                      <Badge variant="outline" className="text-xs">{exec.trigger_event}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {exec.entity_type}:{exec.entity_id?.slice(0, 8)} • {exec.execution_time_ms}ms
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(exec.created_at), { addSuffix: true })}
                  </span>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default AutomationBuilder;
