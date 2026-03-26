import React, { useMemo } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Calendar, AlertTriangle, Package, FileText, Truck } from 'lucide-react';
import { PurchaseActivity, PurchaseActivityStatus } from '@/hooks/usePurchaseActivities';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface PurchaseTaskKanbanProps {
  activities: PurchaseActivity[];
  onStatusChange: (id: string, status: PurchaseActivityStatus) => void;
  onTaskClick: (task: PurchaseActivity) => void;
}

const COLUMNS: { id: PurchaseActivityStatus; label: string; accent: string }[] = [
  { id: 'pending', label: 'To Do', accent: 'border-t-amber-400' },
  { id: 'in_progress', label: 'In Progress', accent: 'border-t-blue-400' },
  { id: 'on_hold', label: 'Waiting / Blocked', accent: 'border-t-muted-foreground' },
  { id: 'completed', label: 'Completed', accent: 'border-t-green-400' },
];

const priorityDot: Record<string, string> = {
  urgent: 'bg-destructive',
  high: 'bg-warning',
  medium: 'bg-primary',
  low: 'bg-muted-foreground',
};

const isSLABreached = (a: PurchaseActivity) => {
  if (a.status === 'completed') return a.sla_breached;
  if (!a.created_at || !a.sla_hours) return false;
  return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const LinkedBadge = ({ activity }: { activity: PurchaseActivity }) => {
  if (activity.purchase_request) {
    return (
      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
        <FileText className="h-2.5 w-2.5" />PR: {activity.purchase_request.item_name}
      </span>
    );
  }
  if (activity.purchase_order) {
    return (
      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
        <Truck className="h-2.5 w-2.5" />PO-{activity.purchase_order.po_number}
      </span>
    );
  }
  if (activity.vendor) {
    return (
      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
        <Package className="h-2.5 w-2.5" />{activity.vendor.vendor_name}
      </span>
    );
  }
  return null;
};

const PurchaseTaskKanban: React.FC<PurchaseTaskKanbanProps> = ({
  activities,
  onStatusChange,
  onTaskClick,
}) => {
  const columnTasks = useMemo(() => {
    const map: Record<PurchaseActivityStatus, PurchaseActivity[]> = {
      pending: [],
      in_progress: [],
      on_hold: [],
      completed: [],
    };
    activities.forEach(a => {
      if (map[a.status]) map[a.status].push(a);
      else map.pending.push(a);
    });
    return map;
  }, [activities]);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const newStatus = result.destination.droppableId as PurchaseActivityStatus;
    const taskId = result.draggableId;
    const task = activities.find(a => a.id === taskId);
    if (task && task.status !== newStatus) {
      onStatusChange(taskId, newStatus);
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 min-h-[55vh]">
        {COLUMNS.map(col => {
          const tasks = columnTasks[col.id];
          return (
            <div key={col.id} className={cn('flex flex-col bg-muted/30 rounded-lg border border-border/50 border-t-2', col.accent)}>
              <div className="px-3 py-2.5 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-foreground uppercase tracking-wide">{col.label}</h3>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {tasks.length}
                  </span>
                </div>
              </div>

              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      'p-2 space-y-2 min-h-[180px] flex-1 transition-colors duration-150',
                      snapshot.isDraggingOver && 'bg-primary/[0.04]'
                    )}
                  >
                    {tasks.map((task, index) => {
                      const breached = isSLABreached(task);
                      return (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={cn(
                                'p-3 rounded-lg border bg-card cursor-pointer transition-all duration-150',
                                'hover:shadow-md hover:border-primary/30',
                                snapshot.isDragging && 'shadow-lg ring-1 ring-primary/20',
                                breached && task.status !== 'completed' && 'border-destructive/50 bg-destructive/[0.03]'
                              )}
                              onClick={() => onTaskClick(task)}
                            >
                              <div className="space-y-2">
                                {/* Priority dot + title */}
                                <div className="flex items-start gap-2">
                                  <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0', priorityDot[task.priority] || priorityDot.medium)} />
                                  <h4 className="text-[13px] font-medium leading-snug line-clamp-2 flex-1">{task.title}</h4>
                                </div>

                                {/* SLA breach warning */}
                                {breached && task.status !== 'completed' && (
                                  <div className="flex items-center gap-1 text-[10px] text-destructive font-medium">
                                    <AlertTriangle className="h-3 w-3" />
                                    SLA Breached
                                  </div>
                                )}

                                {/* Linked module */}
                                <LinkedBadge activity={task} />

                                {/* Priority badge */}
                                <Badge variant="outline" className="text-[9px] px-1.5 py-0 capitalize">
                                  {task.priority}
                                </Badge>

                                {/* Footer: due date + assignee */}
                                <div className="flex items-center justify-between pt-1">
                                  {task.due_date ? (
                                    <span className={cn(
                                      'text-[10px] flex items-center gap-1',
                                      breached && task.status !== 'completed' ? 'text-destructive' : 'text-muted-foreground'
                                    )}>
                                      <Calendar className="h-2.5 w-2.5" />
                                      {format(parseISO(task.due_date), 'MMM d')}
                                    </span>
                                  ) : <span />}
                                  {task.assigned_user && (
                                    <Avatar className="h-5 w-5">
                                      <AvatarFallback className="text-[9px] bg-muted text-muted-foreground font-medium">
                                        {getInitials(task.assigned_user.full_name)}
                                      </AvatarFallback>
                                    </Avatar>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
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

export default PurchaseTaskKanban;
