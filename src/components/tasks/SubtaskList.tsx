import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Progress } from '@/components/ui/progress';
import { Plus, ChevronDown, ChevronRight, CheckCircle2, Clock, Trash2, Play } from 'lucide-react';
import { Subtask } from '@/hooks/useTaskDetail';
import { useUsers } from '@/hooks/useUsers';
import { format } from 'date-fns';

interface SubtaskListProps {
  subtasks: Subtask[];
  progress: number;
  onCreateSubtask: (subtask: Partial<Subtask>) => void;
  onUpdateSubtask: (data: Partial<Subtask> & { id: string }) => void;
  onDeleteSubtask: (id: string) => void;
  onStartTimer?: (subtaskId: string) => void;
  isCreating?: boolean;
}

const STATUS_OPTIONS = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
];

const SubtaskList = ({
  subtasks,
  progress,
  onCreateSubtask,
  onUpdateSubtask,
  onDeleteSubtask,
  onStartTimer,
  isCreating,
}: SubtaskListProps) => {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [newTitle, setNewTitle] = useState('');
  const [newAssignee, setNewAssignee] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const { activeUsers } = useUsers();

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    onCreateSubtask({
      title: newTitle,
      assigned_to: newAssignee || undefined,
      priority: newPriority,
    });
    setNewTitle('');
    setNewAssignee('');
    setNewPriority('medium');
    setIsAddOpen(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'in_progress': return 'secondary';
      case 'on_hold': return 'outline';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold">Subtasks</h3>
          <Badge variant="outline">{subtasks.length}</Badge>
        </div>
        <Button size="sm" variant="outline" onClick={() => setIsAddOpen(true)}>
          <Plus className="h-3 w-3 mr-1" /> Add
        </Button>
      </div>

      {subtasks.length > 0 && (
        <div className="flex items-center gap-3">
          <Progress value={progress} className="flex-1" />
          <span className="text-sm text-muted-foreground">{progress}%</span>
        </div>
      )}

      {isAddOpen && (
        <div className="border rounded-lg p-3 space-y-2 bg-muted/30">
          <Input
            placeholder="Subtask title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            autoFocus
          />
          <div className="flex gap-2">
            <Select value={newAssignee} onValueChange={setNewAssignee}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Assign to" />
              </SelectTrigger>
              <SelectContent>
                {activeUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={newPriority} onValueChange={setNewPriority}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={handleAdd} disabled={!newTitle.trim() || isCreating}>Add</Button>
            <Button size="sm" variant="ghost" onClick={() => setIsAddOpen(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-1">
        {subtasks.map((subtask) => (
          <Collapsible
            key={subtask.id}
            open={expandedIds.has(subtask.id)}
            onOpenChange={() => toggleExpand(subtask.id)}
          >
            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 group">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  {expandedIds.has(subtask.id) ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </Button>
              </CollapsibleTrigger>

              <button
                className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  subtask.status === 'completed' ? 'bg-green-500 border-green-500' : 'border-muted-foreground'
                }`}
                onClick={() => onUpdateSubtask({
                  id: subtask.id,
                  status: subtask.status === 'completed' ? 'todo' : 'completed',
                })}
              >
                {subtask.status === 'completed' && <CheckCircle2 className="h-3 w-3 text-white" />}
              </button>

              <span className={`flex-1 text-sm ${subtask.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                {subtask.title}
              </span>

              {subtask.assignee && (
                <span className="text-xs text-muted-foreground">{subtask.assignee.full_name}</span>
              )}

              {subtask.due_date && (
                <span className="text-xs text-muted-foreground">
                  {format(new Date(subtask.due_date), 'MMM d')}
                </span>
              )}

              <Badge variant={getStatusColor(subtask.status)} className="text-xs">
                {subtask.status.replace('_', ' ')}
              </Badge>

              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1">
                {onStartTimer && subtask.status !== 'completed' && (
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onStartTimer(subtask.id)}>
                    <Play className="h-3 w-3" />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => onDeleteSubtask(subtask.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>

            <CollapsibleContent className="pl-12 pb-2">
              <div className="flex gap-2 items-center">
                <Select
                  value={subtask.status}
                  onValueChange={(v) => onUpdateSubtask({ id: subtask.id, status: v })}
                >
                  <SelectTrigger className="w-32 h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map(s => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {subtask.estimated_hours && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {subtask.estimated_hours}h est.
                  </span>
                )}
                {subtask.description && (
                  <span className="text-xs text-muted-foreground">{subtask.description}</span>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>

      {subtasks.length === 0 && !isAddOpen && (
        <p className="text-sm text-muted-foreground text-center py-4">No subtasks yet</p>
      )}
    </div>
  );
};

export default SubtaskList;
