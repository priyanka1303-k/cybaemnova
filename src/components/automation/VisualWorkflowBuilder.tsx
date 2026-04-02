import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import {
  Plus, Trash2, ArrowDown, Zap, Filter, GitBranch, Play,
  Bell, Mail, Users, CheckCircle2, Clock, Settings, X, Save,
  AlertTriangle, MessageSquare, ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// --- Types ---
type NodeType = 'trigger' | 'condition' | 'action' | 'delay';

interface WorkflowNode {
  id: string;
  type: NodeType;
  config: Record<string, any>;
  children?: WorkflowNode[]; // For condition nodes (if/else branches)
}

const TRIGGER_OPTIONS = [
  { value: 'lead_created', label: 'Lead Created' },
  { value: 'lead_status_changed', label: 'Lead Status Changed' },
  { value: 'deal_created', label: 'Deal Created' },
  { value: 'deal_stage_changed', label: 'Deal Stage Changed' },
  { value: 'deal_won', label: 'Deal Won' },
  { value: 'deal_lost', label: 'Deal Lost' },
  { value: 'task_overdue', label: 'Task Overdue' },
  { value: 'no_activity', label: 'No Activity (X days)' },
  { value: 'prospect_converted', label: 'Prospect Converted' },
];

const ACTION_OPTIONS = [
  { value: 'send_email', label: 'Send Email', icon: Mail },
  { value: 'send_notification', label: 'Send Notification', icon: Bell },
  { value: 'assign_user', label: 'Assign to User', icon: Users },
  { value: 'create_task', label: 'Create Task', icon: CheckCircle2 },
  { value: 'update_status', label: 'Update Status', icon: Settings },
  { value: 'send_whatsapp', label: 'Send WhatsApp', icon: MessageSquare },
  { value: 'add_tag', label: 'Add Tag', icon: Zap },
];

const CONDITION_FIELDS = [
  { value: 'status', label: 'Status' },
  { value: 'source', label: 'Source' },
  { value: 'amount', label: 'Deal Amount' },
  { value: 'lead_score', label: 'Lead Score' },
  { value: 'assigned_to', label: 'Assigned To' },
  { value: 'priority', label: 'Priority' },
  { value: 'days_since_activity', label: 'Days Since Activity' },
];

const OPERATORS = [
  { value: 'equals', label: '=' },
  { value: 'not_equals', label: '≠' },
  { value: 'greater_than', label: '>' },
  { value: 'less_than', label: '<' },
  { value: 'contains', label: 'Contains' },
];

let nodeCounter = 0;
const genId = () => `node_${++nodeCounter}_${Date.now()}`;

const nodeStyles: Record<NodeType, { bg: string; border: string; icon: React.ReactNode; label: string }> = {
  trigger: { bg: 'bg-blue-500/10', border: 'border-blue-300 dark:border-blue-700', icon: <Zap className="h-4 w-4 text-blue-600" />, label: 'Trigger' },
  condition: { bg: 'bg-amber-500/10', border: 'border-amber-300 dark:border-amber-700', icon: <GitBranch className="h-4 w-4 text-amber-600" />, label: 'Condition' },
  action: { bg: 'bg-emerald-500/10', border: 'border-emerald-300 dark:border-emerald-700', icon: <Play className="h-4 w-4 text-emerald-600" />, label: 'Action' },
  delay: { bg: 'bg-purple-500/10', border: 'border-purple-300 dark:border-purple-700', icon: <Clock className="h-4 w-4 text-purple-600" />, label: 'Delay' },
};

interface VisualWorkflowBuilderProps {
  onSave?: (name: string, nodes: WorkflowNode[]) => void;
}

const VisualWorkflowBuilder: React.FC<VisualWorkflowBuilderProps> = ({ onSave }) => {
  const [workflowName, setWorkflowName] = useState('New Workflow');
  const [nodes, setNodes] = useState<WorkflowNode[]>([
    { id: genId(), type: 'trigger', config: { event: '' } },
  ]);
  const [editingNode, setEditingNode] = useState<string | null>(null);

  const addNode = (type: NodeType, afterIndex: number) => {
    const newNode: WorkflowNode = {
      id: genId(),
      type,
      config: type === 'condition' ? { field: '', operator: 'equals', value: '' } :
              type === 'delay' ? { hours: 24 } :
              type === 'action' ? { action: '' } : {},
      children: type === 'condition' ? [
        { id: genId(), type: 'action', config: { action: '', label: 'If True' } },
        { id: genId(), type: 'action', config: { action: '', label: 'If False' } },
      ] : undefined,
    };
    setNodes(prev => {
      const next = [...prev];
      next.splice(afterIndex + 1, 0, newNode);
      return next;
    });
  };

  const removeNode = (index: number) => {
    if (index === 0) return; // Can't remove trigger
    setNodes(prev => prev.filter((_, i) => i !== index));
  };

  const updateNodeConfig = (index: number, config: Record<string, any>) => {
    setNodes(prev => prev.map((n, i) => i === index ? { ...n, config: { ...n.config, ...config } } : n));
  };

  const updateBranchConfig = (nodeIndex: number, branchIndex: number, config: Record<string, any>) => {
    setNodes(prev => prev.map((n, i) => {
      if (i !== nodeIndex || !n.children) return n;
      const children = n.children.map((c, ci) => ci === branchIndex ? { ...c, config: { ...c.config, ...config } } : c);
      return { ...n, children };
    }));
  };

  const getNodeSummary = (node: WorkflowNode) => {
    if (node.type === 'trigger') {
      const opt = TRIGGER_OPTIONS.find(t => t.value === node.config.event);
      return opt?.label || 'Select trigger…';
    }
    if (node.type === 'condition') {
      const field = CONDITION_FIELDS.find(f => f.value === node.config.field)?.label || '…';
      const op = OPERATORS.find(o => o.value === node.config.operator)?.label || '…';
      return node.config.field ? `${field} ${op} ${node.config.value || '…'}` : 'Define condition…';
    }
    if (node.type === 'action') {
      const act = ACTION_OPTIONS.find(a => a.value === node.config.action);
      return act?.label || 'Select action…';
    }
    if (node.type === 'delay') return `Wait ${node.config.hours || 0} hours`;
    return '';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Input
          value={workflowName}
          onChange={e => setWorkflowName(e.target.value)}
          className="text-lg font-semibold border-0 bg-transparent px-0 h-auto focus-visible:ring-0 max-w-xs"
        />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => onSave?.(workflowName, nodes)}>
            <Save className="h-4 w-4 mr-1" /> Save
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[600px]">
        <div className="flex flex-col items-center py-4">
          {nodes.map((node, idx) => {
            const style = nodeStyles[node.type];
            const isEditing = editingNode === node.id;
            return (
              <React.Fragment key={node.id}>
                {idx > 0 && (
                  <div className="flex flex-col items-center my-1">
                    <ArrowDown className="h-5 w-5 text-muted-foreground/50" />
                  </div>
                )}
                <div className={cn(
                  'w-full max-w-md border-2 rounded-xl p-4 relative transition-all',
                  style.bg, style.border,
                  isEditing && 'ring-2 ring-primary'
                )}>
                  {/* Remove button */}
                  {idx > 0 && (
                    <button
                      onClick={() => removeNode(idx)}
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-xs hover:scale-110 transition"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}

                  <div className="flex items-center gap-2 mb-2">
                    {style.icon}
                    <Badge variant="outline" className="text-[10px]">{style.label}</Badge>
                    <span className="text-sm font-medium flex-1">{getNodeSummary(node)}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingNode(isEditing ? null : node.id)}>
                      <Settings className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  {/* Inline editing */}
                  {isEditing && (
                    <div className="space-y-3 pt-2 border-t border-border/50">
                      {node.type === 'trigger' && (
                        <div>
                          <Label className="text-xs">Event</Label>
                          <Select value={node.config.event} onValueChange={v => updateNodeConfig(idx, { event: v })}>
                            <SelectTrigger><SelectValue placeholder="Select event" /></SelectTrigger>
                            <SelectContent>
                              {TRIGGER_OPTIONS.map(t => (
                                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {node.config.event === 'no_activity' && (
                            <div className="mt-2">
                              <Label className="text-xs">Days</Label>
                              <Input type="number" value={node.config.days || 3} onChange={e => updateNodeConfig(idx, { days: +e.target.value })} />
                            </div>
                          )}
                        </div>
                      )}

                      {node.type === 'condition' && (
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label className="text-xs">Field</Label>
                            <Select value={node.config.field} onValueChange={v => updateNodeConfig(idx, { field: v })}>
                              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Field" /></SelectTrigger>
                              <SelectContent>
                                {CONDITION_FIELDS.map(f => (
                                  <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Operator</Label>
                            <Select value={node.config.operator} onValueChange={v => updateNodeConfig(idx, { operator: v })}>
                              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {OPERATORS.map(o => (
                                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Value</Label>
                            <Input className="h-8 text-xs" value={node.config.value || ''} onChange={e => updateNodeConfig(idx, { value: e.target.value })} />
                          </div>
                        </div>
                      )}

                      {node.type === 'action' && (
                        <div>
                          <Label className="text-xs">Action</Label>
                          <Select value={node.config.action} onValueChange={v => updateNodeConfig(idx, { action: v })}>
                            <SelectTrigger><SelectValue placeholder="Select action" /></SelectTrigger>
                            <SelectContent>
                              {ACTION_OPTIONS.map(a => (
                                <SelectItem key={a.value} value={a.value}>
                                  <span className="flex items-center gap-2">
                                    <a.icon className="h-3.5 w-3.5" />
                                    {a.label}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {node.config.action === 'send_email' && (
                            <div className="mt-2">
                              <Label className="text-xs">Subject</Label>
                              <Input className="h-8 text-xs" value={node.config.subject || ''} onChange={e => updateNodeConfig(idx, { subject: e.target.value })} />
                            </div>
                          )}
                          {node.config.action === 'assign_user' && (
                            <div className="mt-2">
                              <Label className="text-xs">User / Rule</Label>
                              <Input className="h-8 text-xs" placeholder="user ID or round-robin" value={node.config.assignee || ''} onChange={e => updateNodeConfig(idx, { assignee: e.target.value })} />
                            </div>
                          )}
                        </div>
                      )}

                      {node.type === 'delay' && (
                        <div>
                          <Label className="text-xs">Wait (hours)</Label>
                          <Input type="number" value={node.config.hours || 24} onChange={e => updateNodeConfig(idx, { hours: +e.target.value })} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Condition branches */}
                  {node.type === 'condition' && node.children && (
                    <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-border/50">
                      {node.children.map((branch, bi) => (
                        <div key={branch.id} className={cn(
                          'rounded-lg border p-2.5',
                          bi === 0 ? 'border-emerald-300 bg-emerald-500/5' : 'border-red-300 bg-red-500/5'
                        )}>
                          <span className="text-[10px] font-medium mb-1 block">
                            {bi === 0 ? '✓ If True' : '✗ If False'}
                          </span>
                          <Select value={branch.config.action || ''} onValueChange={v => updateBranchConfig(idx, bi, { action: v })}>
                            <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="Action" /></SelectTrigger>
                            <SelectContent>
                              {ACTION_OPTIONS.map(a => (
                                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add step button */}
                <div className="flex gap-1 my-2">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => addNode('condition', idx)}>
                    <GitBranch className="h-3 w-3 mr-1" />If/Else
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => addNode('action', idx)}>
                    <Play className="h-3 w-3 mr-1" />Action
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => addNode('delay', idx)}>
                    <Clock className="h-3 w-3 mr-1" />Delay
                  </Button>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
};

export default VisualWorkflowBuilder;
