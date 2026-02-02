import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useEntityChat, EntityType } from '@/hooks/useEntityChat';
import { useTasks } from '@/hooks/useTasks';
import { useToast } from '@/hooks/use-toast';
import { 
  MoreHorizontal, 
  ListTodo, 
  UserPlus, 
  RefreshCw, 
  StickyNote, 
  Bot, 
  Paperclip,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatActionButtonsProps {
  roomId: string;
  entityType?: EntityType;
  entityId?: string;
  entityName?: string;
  compact?: boolean;
  onAskAI?: () => void;
}

const ChatActionButtons: React.FC<ChatActionButtonsProps> = ({
  roomId,
  entityType,
  entityId,
  entityName,
  compact = false,
  onAskAI,
}) => {
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [noteContent, setNoteContent] = useState('');
  
  const { logChatAction } = useEntityChat();
  const { createTask } = useTasks();
  const { toast } = useToast();

  const handleCreateTask = async () => {
    if (!taskTitle.trim()) return;

    try {
      await createTask.mutateAsync({
        title: taskTitle,
        description: taskDescription,
        priority: taskPriority,
        linked_entity_type: entityType,
        linked_entity_id: entityId,
      });

      await logChatAction.mutateAsync({
        roomId,
        actionType: 'create_task',
        actionData: { title: taskTitle, priority: taskPriority, entity_type: entityType },
      });

      toast({ title: 'Task created successfully' });
      setShowTaskDialog(false);
      setTaskTitle('');
      setTaskDescription('');
      setTaskPriority('medium');
    } catch (error) {
      toast({ title: 'Failed to create task', variant: 'destructive' });
    }
  };

  const handleAddNote = async () => {
    if (!noteContent.trim()) return;

    try {
      await logChatAction.mutateAsync({
        roomId,
        actionType: 'add_note',
        actionData: { content: noteContent, entity_type: entityType, entity_id: entityId },
      });

      toast({ title: 'Note added' });
      setShowNoteDialog(false);
      setNoteContent('');
    } catch (error) {
      toast({ title: 'Failed to add note', variant: 'destructive' });
    }
  };

  const handleTriggerAI = () => {
    if (onAskAI) {
      onAskAI();
    }
  };

  const actions = [
    { icon: ListTodo, label: 'Create Task', onClick: () => setShowTaskDialog(true), color: 'text-blue-500' },
    { icon: StickyNote, label: 'Add Note', onClick: () => setShowNoteDialog(true), color: 'text-yellow-500' },
    { icon: Bot, label: 'Ask AI', onClick: handleTriggerAI, color: 'text-primary' },
  ];

  // Show quick action buttons for non-compact mode, dropdown for compact
  if (compact) {
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Quick Actions
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {actions.map((action) => (
              <DropdownMenuItem key={action.label} onClick={action.onClick}>
                <action.icon className={cn('w-4 h-4 mr-2', action.color)} />
                {action.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Paperclip className="w-4 h-4 mr-2" />
              Attach File
            </DropdownMenuItem>
            {entityType && entityType !== 'direct' && entityType !== 'group' && (
              <>
                <DropdownMenuItem>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Assign User
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Update Status
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Task Dialog */}
        <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Task from Chat</DialogTitle>
              <DialogDescription>
                Create a task linked to {entityName || 'this conversation'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Task Title</Label>
                <Input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Enter task title..."
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Enter description..."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={taskPriority} onValueChange={(v) => setTaskPriority(v as 'low' | 'medium' | 'high')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowTaskDialog(false)}>Cancel</Button>
              <Button onClick={handleCreateTask} disabled={!taskTitle.trim()}>
                <ListTodo className="w-4 h-4 mr-2" />
                Create Task
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Note Dialog */}
        <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Internal Note</DialogTitle>
              <DialogDescription>
                Add a note to this conversation
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Enter your note..."
                rows={4}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNoteDialog(false)}>Cancel</Button>
              <Button onClick={handleAddNote} disabled={!noteContent.trim()}>
                <StickyNote className="w-4 h-4 mr-2" />
                Add Note
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Non-compact: show inline buttons
  return (
    <div className="flex items-center gap-1">
      {actions.slice(0, 3).map((action) => (
        <Button
          key={action.label}
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          onClick={action.onClick}
        >
          <action.icon className={cn('w-3.5 h-3.5 mr-1', action.color)} />
          {action.label}
        </Button>
      ))}
    </div>
  );
};

export default ChatActionButtons;
