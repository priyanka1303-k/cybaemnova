import { useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Calendar, FolderOpen } from 'lucide-react';
import { Task, TaskStatus, TaskPriority } from '@/hooks/useTasks';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface TaskKanbanBoardProps {
  tasks: Task[];
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'open', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'done', label: 'Completed' },
  { id: 'cancelled', label: 'On Hold' },
];

const priorityDot: Record<TaskPriority, string> = {
  urgent: 'bg-destructive',
  high: 'bg-warning',
  medium: 'bg-primary',
  low: 'bg-muted-foreground',
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const TaskKanbanBoard = ({ tasks, onStatusChange }: TaskKanbanBoardProps) => {
  const navigate = useNavigate();

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const newStatus = result.destination.droppableId as TaskStatus;
    const taskId = result.draggableId;
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      onStatusChange(taskId, newStatus);
    }
  };

  const getColumnTasks = (status: TaskStatus) =>
    tasks.filter(t => t.status === status);

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 min-h-[60vh]">
        {COLUMNS.map((col) => {
          const columnTasks = getColumnTasks(col.id);
          return (
            <div key={col.id} className="flex flex-col bg-muted/30 rounded-lg border border-border/50">
              {/* Column header */}
              <div className="px-3 py-2.5 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-foreground uppercase tracking-wide">{col.label}</h3>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {columnTasks.length}
                  </span>
                </div>
              </div>

              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      'p-2 space-y-2 min-h-[200px] flex-1 transition-colors duration-150',
                      snapshot.isDraggingOver && 'bg-primary/[0.03]'
                    )}
                  >
                    {columnTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={cn(
                              'p-3 rounded-lg border bg-card cursor-pointer transition-all duration-150',
                              'hover:shadow-md hover:border-primary/30',
                              snapshot.isDragging && 'shadow-lg ring-1 ring-primary/20'
                            )}
                            onClick={() => navigate(`/tasks/${task.id}`)}
                          >
                            <div className="space-y-2">
                              {/* Priority dot + title */}
                              <div className="flex items-start gap-2">
                                <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0', priorityDot[task.priority])} />
                                <h4 className="text-[13px] font-medium leading-snug line-clamp-2 flex-1">{task.title}</h4>
                              </div>

                              {/* Project badge */}
                              {task.project && (
                                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                  <FolderOpen className="h-2.5 w-2.5" />
                                  {task.project.project_name}
                                </span>
                              )}

                              {/* Meta row */}
                              <div className="flex items-center justify-between">
                                {task.due_date && (
                                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                    <Calendar className="h-2.5 w-2.5" />
                                    {format(new Date(task.due_date), 'MMM d')}
                                  </span>
                                )}
                                {task.owner && (
                                  <Avatar className="h-5 w-5">
                                    <AvatarFallback className="text-[9px] bg-muted text-muted-foreground font-medium">
                                      {getInitials(task.owner.full_name)}
                                    </AvatarFallback>
                                  </Avatar>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
};

export default TaskKanbanBoard;
