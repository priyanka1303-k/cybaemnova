import React from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Calendar, Briefcase, AlertTriangle, Timer } from 'lucide-react';
import { HRActivity } from '@/hooks/useHRActivities';
import { format, parseISO, isPast } from 'date-fns';
import { cn } from '@/lib/utils';

interface HRTaskKanbanBoardProps {
  tasks: HRActivity[];
  onStatusChange: (taskId: string, status: string) => void;
  onTaskClick: (task: HRActivity) => void;
  statusLabels: Record<string, string>;
  statusColors: Record<string, string>;
  priorityColors: Record<string, string>;
}

const BOARD_COLUMNS = ['backlog', 'pending', 'in_progress', 'review', 'completed'];

const priorityDot: Record<string, string> = {
  urgent: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-blue-500',
  low: 'bg-muted-foreground',
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const isSLABreached = (a: HRActivity) => {
  if (a.status === 'completed') return a.sla_breached;
  if (!a.created_at || !a.sla_hours) return false;
  const deadline = new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
  return isPast(deadline);
};

const HRTaskKanbanBoard: React.FC<HRTaskKanbanBoardProps> = ({
  tasks, onStatusChange, onTaskClick, statusLabels, statusColors, priorityColors: _pc,
}) => {
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const newStatus = result.destination.droppableId;
    const taskId = result.draggableId;
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      onStatusChange(taskId, newStatus);
    }
  };

  const getColumnTasks = (status: string) => tasks.filter(t => t.status === status);

  const columnHeaderColor: Record<string, string> = {
    backlog: 'border-t-slate-400',
    pending: 'border-t-amber-400',
    in_progress: 'border-t-blue-500',
    review: 'border-t-purple-500',
    completed: 'border-t-green-500',
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 min-h-[55vh]">
        {BOARD_COLUMNS.map(colId => {
          const colTasks = getColumnTasks(colId);
          return (
            <div key={colId} className={cn('flex flex-col rounded-lg border border-border/50 bg-muted/20 border-t-2', columnHeaderColor[colId])}>
              <div className="px-3 py-2 border-b border-border/30">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold text-foreground uppercase tracking-wider">{statusLabels[colId]}</h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{colTasks.length}</span>
                </div>
              </div>

              <Droppable droppableId={colId}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      'p-1.5 space-y-1.5 min-h-[180px] flex-1 transition-colors duration-150',
                      snapshot.isDraggingOver && 'bg-primary/[0.04]'
                    )}
                  >
                    {colTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={cn(
                              'p-2.5 rounded-md border bg-card cursor-pointer transition-all duration-150',
                              'hover:shadow-md hover:border-primary/30',
                              snapshot.isDragging && 'shadow-lg ring-1 ring-primary/20',
                              isSLABreached(task) && task.status !== 'completed' && 'border-destructive/40'
                            )}
                            onClick={() => onTaskClick(task)}
                          >
                            <div className="space-y-2">
                              {/* Priority dot + title */}
                              <div className="flex items-start gap-2">
                                <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0', priorityDot[task.priority] || priorityDot.medium)} />
                                <h4 className="text-[12px] font-medium leading-snug line-clamp-2 flex-1">{task.title}</h4>
                              </div>

                              {/* Job opening */}
                              {task.job_opening?.title && (
                                <span className="text-[10px] text-primary flex items-center gap-1 font-medium">
                                  <Briefcase className="h-2.5 w-2.5" />
                                  <span className="truncate">{task.job_opening.title}</span>
                                </span>
                              )}

                              {/* Tags row */}
                              <div className="flex items-center gap-1 flex-wrap">
                                {task.activity_type !== 'general' && (
                                  <Badge variant="outline" className="text-[9px] px-1 py-0 capitalize">{task.activity_type.replace(/_/g, ' ')}</Badge>
                                )}
                                {isSLABreached(task) && task.status !== 'completed' && (
                                  <Badge className="text-[9px] px-1 py-0 bg-destructive/10 text-destructive border-0">
                                    <AlertTriangle className="w-2 h-2 mr-0.5" />SLA
                                  </Badge>
                                )}
                              </div>

                              {/* Meta row */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                  {task.due_date && (
                                    <span className={cn('flex items-center gap-0.5',
                                      isPast(parseISO(task.due_date)) && task.status !== 'completed' ? 'text-destructive' : ''
                                    )}>
                                      <Calendar className="h-2.5 w-2.5" />
                                      {format(parseISO(task.due_date), 'dd MMM')}
                                    </span>
                                  )}
                                  {(task.time_spent_minutes || 0) > 0 && (
                                    <span className="flex items-center gap-0.5">
                                      <Timer className="h-2.5 w-2.5" />
                                      {Math.floor(task.time_spent_minutes / 60)}h
                                    </span>
                                  )}
                                </div>
                                {task.assigned_user && (
                                  <Avatar className="h-5 w-5">
                                    <AvatarFallback className="text-[8px] bg-primary/10 text-primary font-semibold">
                                      {getInitials(task.assigned_user.full_name)}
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

export default HRTaskKanbanBoard;
