import { useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Calendar, FolderOpen } from 'lucide-react';
import { Task, TaskStatus, TaskPriority } from '@/hooks/useTasks';
import { format } from 'date-fns';

interface TaskKanbanBoardProps {
  tasks: Task[];
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'open', label: 'To Do', color: 'border-t-blue-500' },
  { id: 'in_progress', label: 'In Progress', color: 'border-t-yellow-500' },
  { id: 'done', label: 'Completed', color: 'border-t-green-500' },
  { id: 'cancelled', label: 'On Hold', color: 'border-t-muted-foreground' },
];

const getPriorityColor = (priority: TaskPriority) => {
  switch (priority) {
    case 'urgent': return 'destructive';
    case 'high': return 'default';
    case 'medium': return 'secondary';
    case 'low': return 'outline';
  }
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 min-h-[60vh]">
        {COLUMNS.map((col) => {
          const columnTasks = getColumnTasks(col.id);
          return (
            <div key={col.id} className={`rounded-lg border border-t-4 ${col.color} bg-muted/20`}>
              <div className="p-3 border-b">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{col.label}</h3>
                  <Badge variant="outline" className="text-xs">{columnTasks.length}</Badge>
                </div>
              </div>

              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`p-2 space-y-2 min-h-[200px] transition-colors ${
                      snapshot.isDraggingOver ? 'bg-primary/5' : ''
                    }`}
                  >
                    {columnTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`p-3 rounded-md border bg-background shadow-sm cursor-pointer hover:shadow-md transition-shadow ${
                              snapshot.isDragging ? 'shadow-lg ring-2 ring-primary/20' : ''
                            }`}
                            onClick={() => navigate(`/tasks/${task.id}`)}
                          >
                            <div className="space-y-2">
                              <h4 className="text-sm font-medium line-clamp-2">{task.title}</h4>

                              <div className="flex items-center gap-1 flex-wrap">
                                <Badge variant={getPriorityColor(task.priority)} className="text-xs">
                                  {task.priority}
                                </Badge>
                                {task.project && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-0.5">
                                    <FolderOpen className="h-2.5 w-2.5" />
                                    {task.project.project_name}
                                  </Badge>
                                )}
                              </div>

                              <div className="flex items-center justify-between">
                                {task.due_date && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {format(new Date(task.due_date), 'MMM d')}
                                  </span>
                                )}
                                {task.owner && (
                                  <Avatar className="h-6 w-6">
                                    <AvatarFallback className="text-[10px]">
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
