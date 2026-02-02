import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  Settings,
  GitBranch,
  Zap,
  Mail,
  MessageSquare,
  UserPlus,
  Bell,
  Brain,
  Tag,
  ChevronRight,
  ArrowRight,
  Circle,
  Loader2,
} from 'lucide-react';
import { 
  useWorkflows, 
  useWorkflowExecutions, 
  Workflow, 
  WorkflowNode, 
  WorkflowEdge,
  TRIGGER_TYPES,
  ACTION_TYPES,
  WorkflowTriggerType,
  WorkflowActionType,
} from '@/hooks/useWorkflows';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

const TRIGGER_ICONS: Record<string, React.ElementType> = {
  lead_becomes_hot: Zap,
  new_intent_signal: GitBranch,
  job_change_detected: UserPlus,
  website_visit_threshold: Bell,
  form_abandoned: Mail,
  prospect_created: Plus,
  lead_status_changed: Settings,
  manual: Play,
};

const ACTION_ICONS: Record<string, React.ElementType> = {
  assign_lead: UserPlus,
  send_email: Mail,
  send_whatsapp: MessageSquare,
  create_task: Plus,
  notify_manager: Bell,
  start_sequence: Play,
  trigger_research: Brain,
  update_score: Zap,
  add_tag: Tag,
};

interface WorkflowBuilderProps {
  className?: string;
}

const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({ className }) => {
  const { 
    workflows, 
    isLoading, 
    createWorkflow, 
    updateWorkflow, 
    deleteWorkflow,
    toggleWorkflow,
    isCreating,
  } = useWorkflows();
  
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newWorkflowName, setNewWorkflowName] = useState('');
  const [newTriggerType, setNewTriggerType] = useState<WorkflowTriggerType>('lead_becomes_hot');
  
  const handleCreateWorkflow = () => {
    if (!newWorkflowName.trim()) return;
    
    createWorkflow({
      workflow_name: newWorkflowName,
      trigger_type: newTriggerType,
      status: 'draft',
      nodes: [
        {
          id: 'trigger-1',
          type: 'trigger',
          data: { 
            label: TRIGGER_TYPES[newTriggerType].label,
            triggerType: newTriggerType,
          },
          position: { x: 100, y: 100 },
        },
      ],
      edges: [],
    });
    
    setNewWorkflowName('');
    setIsCreateOpen(false);
  };

  const handleAddAction = (workflow: Workflow, actionType: WorkflowActionType) => {
    const newNode: WorkflowNode = {
      id: `action-${Date.now()}`,
      type: 'action',
      data: {
        label: ACTION_TYPES[actionType].label,
        actionType,
        config: {},
      },
      position: { x: 300, y: 100 + (workflow.nodes.length - 1) * 80 },
    };
    
    const lastNode = workflow.nodes[workflow.nodes.length - 1];
    const newEdge: WorkflowEdge = {
      id: `edge-${Date.now()}`,
      source: lastNode.id,
      target: newNode.id,
    };
    
    updateWorkflow({
      id: workflow.id,
      nodes: [...workflow.nodes, newNode],
      edges: [...workflow.edges, newEdge],
    });
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Workflow Automation</h2>
          <p className="text-sm text-muted-foreground">
            Create automated actions triggered by prospect events
          </p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Workflow
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Workflow</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Workflow Name</Label>
                <Input
                  value={newWorkflowName}
                  onChange={(e) => setNewWorkflowName(e.target.value)}
                  placeholder="e.g., HOT Lead Fast Response"
                />
              </div>
              <div>
                <Label>Trigger</Label>
                <Select value={newTriggerType} onValueChange={(v) => setNewTriggerType(v as WorkflowTriggerType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TRIGGER_TYPES).map(([key, { label, description }]) => (
                      <SelectItem key={key} value={key}>
                        <div>
                          <p>{label}</p>
                          <p className="text-xs text-muted-foreground">{description}</p>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleCreateWorkflow} disabled={isCreating || !newWorkflowName.trim()}>
                {isCreating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Create Workflow
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Workflow List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isLoading ? (
          <p>Loading workflows...</p>
        ) : workflows.length === 0 ? (
          <Card className="col-span-2">
            <CardContent className="py-12 text-center">
              <GitBranch className="w-12 h-12 mx-auto text-muted-foreground opacity-50" />
              <p className="mt-4 text-muted-foreground">No workflows yet</p>
              <Button variant="outline" className="mt-4" onClick={() => setIsCreateOpen(true)}>
                Create your first workflow
              </Button>
            </CardContent>
          </Card>
        ) : (
          workflows.map((workflow) => {
            const TriggerIcon = TRIGGER_ICONS[workflow.trigger_type] || Zap;
            
            return (
              <Card key={workflow.id} className={cn(
                'transition-all',
                workflow.status === 'active' && 'border-green-300 bg-green-50/30 dark:bg-green-950/10',
                workflow.status === 'paused' && 'border-amber-300 bg-amber-50/30 dark:bg-amber-950/10',
              )}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        'p-2 rounded-lg',
                        workflow.status === 'active' && 'bg-green-100',
                        workflow.status === 'paused' && 'bg-amber-100',
                        workflow.status === 'draft' && 'bg-muted',
                      )}>
                        <TriggerIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{workflow.workflow_name}</CardTitle>
                        <CardDescription className="text-xs">
                          {TRIGGER_TYPES[workflow.trigger_type as WorkflowTriggerType]?.description || workflow.trigger_type}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge 
                      variant={workflow.status === 'active' ? 'default' : 'secondary'}
                      className={cn(
                        workflow.status === 'active' && 'bg-green-500',
                        workflow.status === 'paused' && 'bg-amber-500',
                      )}
                    >
                      {workflow.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Visual Flow */}
                  <div className="flex items-center gap-2 py-3 overflow-x-auto">
                    {workflow.nodes.map((node, idx) => {
                      const Icon = node.type === 'trigger' 
                        ? TRIGGER_ICONS[node.data.triggerType || ''] || Zap
                        : ACTION_ICONS[node.data.actionType || ''] || Circle;
                      
                      return (
                        <React.Fragment key={node.id}>
                          <div className={cn(
                            'flex items-center gap-1 px-2 py-1 rounded text-xs whitespace-nowrap',
                            node.type === 'trigger' && 'bg-purple-100 text-purple-700',
                            node.type === 'action' && 'bg-blue-100 text-blue-700',
                            node.type === 'condition' && 'bg-amber-100 text-amber-700',
                          )}>
                            <Icon className="w-3 h-3" />
                            {node.data.label}
                          </div>
                          {idx < workflow.nodes.length - 1 && (
                            <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          )}
                        </React.Fragment>
                      );
                    })}
                    
                    {/* Add Action Button */}
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="flex-shrink-0">
                          <Plus className="w-3 h-3" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Action</DialogTitle>
                        </DialogHeader>
                        <div className="grid grid-cols-2 gap-2 py-4">
                          {Object.entries(ACTION_TYPES).map(([key, { label, description }]) => {
                            const Icon = ACTION_ICONS[key] || Circle;
                            return (
                              <Button
                                key={key}
                                variant="outline"
                                className="h-auto py-3 flex-col items-start"
                                onClick={() => handleAddAction(workflow, key as WorkflowActionType)}
                              >
                                <div className="flex items-center gap-2">
                                  <Icon className="w-4 h-4" />
                                  <span>{label}</span>
                                </div>
                                <span className="text-xs text-muted-foreground font-normal">
                                  {description}
                                </span>
                              </Button>
                            );
                          })}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {/* Stats & Controls */}
                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="text-xs text-muted-foreground">
                      Triggered {workflow.trigger_count} times
                      {workflow.last_triggered_at && (
                        <> • Last: {formatDistanceToNow(new Date(workflow.last_triggered_at), { addSuffix: true })}</>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={workflow.status === 'active'}
                        onCheckedChange={(checked) => 
                          toggleWorkflow({ id: workflow.id, status: checked ? 'active' : 'paused' })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteWorkflow(workflow.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};

export default WorkflowBuilder;
