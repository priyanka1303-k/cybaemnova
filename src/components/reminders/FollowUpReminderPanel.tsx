import React, { useState } from 'react';
import { useFollowUpReminders } from '@/hooks/useFollowUpReminders';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Bell, Check, Clock, Plus, AlarmClock, AlertTriangle, CalendarDays, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isToday, isPast, isFuture } from 'date-fns';

interface Props {
  entityType?: string;
  entityId?: string;
  showAgenda?: boolean;
}

const FollowUpReminderPanel: React.FC<Props> = ({ entityType, entityId, showAgenda = false }) => {
  const { reminders, todaysReminders, overdueReminders, isLoading, createReminder, snoozeReminder, completeReminder } = useFollowUpReminders(entityType, entityId);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newReminder, setNewReminder] = useState({
    title: '',
    reminder_date: new Date().toISOString().split('T')[0],
    reminder_time: '',
    notes: '',
    entity_type: entityType || 'general',
    entity_id: entityId || '',
  });

  const activeReminders = reminders.filter(r => !r.is_completed);
  const completedReminders = reminders.filter(r => r.is_completed);

  const handleCreate = () => {
    createReminder.mutate({
      ...newReminder,
      entity_type: newReminder.entity_type,
      entity_id: newReminder.entity_id,
    }, {
      onSuccess: () => {
        setShowCreateDialog(false);
        setNewReminder({
          title: '',
          reminder_date: new Date().toISOString().split('T')[0],
          reminder_time: '',
          notes: '',
          entity_type: entityType || 'general',
          entity_id: entityId || '',
        });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Quick stats */}
      {showAgenda && (
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg border bg-card text-center">
            <p className="text-2xl font-bold text-foreground">{todaysReminders.length}</p>
            <p className="text-[10px] text-muted-foreground">Today</p>
          </div>
          <div className="p-3 rounded-lg border bg-card text-center">
            <p className="text-2xl font-bold text-destructive">{overdueReminders.length}</p>
            <p className="text-[10px] text-muted-foreground">Overdue</p>
          </div>
          <div className="p-3 rounded-lg border bg-card text-center">
            <p className="text-2xl font-bold text-foreground">{activeReminders.length}</p>
            <p className="text-[10px] text-muted-foreground">Active</p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <Bell className="h-4 w-4" />
          Follow-ups & Reminders
        </h3>
        <Button size="sm" variant="outline" onClick={() => setShowCreateDialog(true)} className="h-7 text-xs">
          <Plus className="h-3 w-3 mr-1" />
          Add
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue={overdueReminders.length > 0 ? 'overdue' : 'active'}>
        <TabsList className="h-8">
          <TabsTrigger value="overdue" className="text-xs relative">
            Overdue
            {overdueReminders.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[9px]">
                {overdueReminders.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="active" className="text-xs">Active ({activeReminders.length})</TabsTrigger>
          <TabsTrigger value="completed" className="text-xs">Done ({completedReminders.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overdue">
          <ReminderList
            reminders={overdueReminders}
            onComplete={id => completeReminder.mutate(id)}
            onSnooze={(id, days) => snoozeReminder.mutate({ id, snoozeDays: days })}
            emptyMessage="No overdue reminders 🎉"
          />
        </TabsContent>

        <TabsContent value="active">
          <ReminderList
            reminders={activeReminders}
            onComplete={id => completeReminder.mutate(id)}
            onSnooze={(id, days) => snoozeReminder.mutate({ id, snoozeDays: days })}
            emptyMessage="No active reminders"
          />
        </TabsContent>

        <TabsContent value="completed">
          <ReminderList
            reminders={completedReminders}
            isCompletedView
            emptyMessage="No completed reminders"
          />
        </TabsContent>
      </Tabs>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Follow-up</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Reminder title"
              value={newReminder.title}
              onChange={e => setNewReminder(prev => ({ ...prev, title: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="date"
                value={newReminder.reminder_date}
                onChange={e => setNewReminder(prev => ({ ...prev, reminder_date: e.target.value }))}
              />
              <Input
                type="time"
                value={newReminder.reminder_time}
                onChange={e => setNewReminder(prev => ({ ...prev, reminder_time: e.target.value }))}
                placeholder="Time (optional)"
              />
            </div>
            <Textarea
              placeholder="Notes (optional)"
              value={newReminder.notes}
              onChange={e => setNewReminder(prev => ({ ...prev, notes: e.target.value }))}
              rows={2}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!newReminder.title || createReminder.isPending}>
              {createReminder.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Subcomponent for rendering reminder items
const ReminderList: React.FC<{
  reminders: any[];
  onComplete?: (id: string) => void;
  onSnooze?: (id: string, days: number) => void;
  isCompletedView?: boolean;
  emptyMessage: string;
}> = ({ reminders, onComplete, onSnooze, isCompletedView, emptyMessage }) => {
  if (reminders.length === 0) {
    return <p className="text-center text-xs text-muted-foreground py-6">{emptyMessage}</p>;
  }

  return (
    <ScrollArea className="max-h-[350px]">
      <div className="space-y-2 pr-2">
        {reminders.map(r => {
          const dateObj = new Date(r.reminder_date);
          const isOverdue = isPast(dateObj) && !isToday(dateObj) && !r.is_completed;

          return (
            <div
              key={r.id}
              className={cn(
                'p-3 rounded-lg border bg-card transition-colors',
                isOverdue && 'border-destructive/30 bg-destructive/5',
                r.is_completed && 'opacity-60'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h4 className={cn(
                    'text-xs font-medium',
                    r.is_completed && 'line-through text-muted-foreground'
                  )}>
                    {r.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn(
                      'text-[10px] flex items-center gap-0.5',
                      isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'
                    )}>
                      <CalendarDays className="h-2.5 w-2.5" />
                      {format(dateObj, 'dd MMM yyyy')}
                    </span>
                    {r.reminder_time && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                        <Clock className="h-2.5 w-2.5" />
                        {r.reminder_time.slice(0, 5)}
                      </span>
                    )}
                    {isOverdue && (
                      <Badge variant="destructive" className="text-[8px] px-1 py-0">
                        <AlertTriangle className="h-2 w-2 mr-0.5" />
                        Overdue
                      </Badge>
                    )}
                  </div>
                  {r.notes && (
                    <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{r.notes}</p>
                  )}
                </div>

                {!isCompletedView && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Select onValueChange={(val) => onSnooze?.(r.id, parseInt(val))}>
                      <SelectTrigger className="h-6 w-6 p-0 border-0 bg-transparent [&>svg]:hidden">
                        <AlarmClock className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Snooze 1 day</SelectItem>
                        <SelectItem value="3">Snooze 3 days</SelectItem>
                        <SelectItem value="7">Snooze 1 week</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => onComplete?.(r.id)}
                    >
                      <Check className="h-3.5 w-3.5 text-green-600" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
};

export default FollowUpReminderPanel;
