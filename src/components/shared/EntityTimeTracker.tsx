import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTimeEntries } from '@/hooks/useTimeEntries';
import { useProjects } from '@/hooks/useProjects';
import { useAuth } from '@/contexts/AuthContext';
import { Play, Square, Plus, Clock, History } from 'lucide-react';
import { format, differenceInSeconds } from 'date-fns';
import { cn } from '@/lib/utils';

export type TrackerEntityType = 'task' | 'lead' | 'deal' | 'prospect' | 'project' | 'hr_task' | 'hr_subtask' | 'job_opening' | 'hr_activity' | 'purchase_task' | 'quotation';

interface EntityTimeTrackerProps {
  entityType: TrackerEntityType;
  entityId: string;
  entityName: string;
  projectId?: string;
  taskId?: string;
  compact?: boolean;
  className?: string;
}

const MODULE_MAP: Record<TrackerEntityType, string> = {
  task: 'delivery',
  project: 'delivery',
  lead: 'sales',
  deal: 'sales',
  prospect: 'sales',
  hr_task: 'hr',
  hr_subtask: 'hr',
  job_opening: 'hr',
  hr_activity: 'hr',
  purchase_task: 'purchase',
  quotation: 'sales',
};

const EntityTimeTracker = ({
  entityType,
  entityId,
  entityName,
  projectId,
  taskId,
  compact = false,
  className,
}: EntityTimeTrackerProps) => {
  const { user } = useAuth();
  const { projects } = useProjects({ status: ['active'] });
  const moduleType = MODULE_MAP[entityType] || 'general';

  const filters: Record<string, string | undefined> = {};
  if (entityType === 'project') filters.projectId = entityId;
  if (moduleType) filters.moduleType = moduleType;

  const { timeEntries, activeTimer, startTimer, stopTimer, createManualEntry } = useTimeEntries(filters);
  const [elapsed, setElapsed] = useState('00:00:00');
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [manualEntry, setManualEntry] = useState({
    start_time: '', end_time: '', notes: '', is_billable: true,
  });

  // Filter entries for this entity
  const entityEntries = timeEntries.filter((e: any) => {
    if (entityType === 'task') return e.task_id === entityId;
    if (entityType === 'project') return e.project_id === entityId;
    if (e.related_record_id === entityId) return true;
    return e.notes?.includes(`[${entityType}:${entityId}]`);
  });

  const entityTotalMinutes = entityEntries.reduce((sum: number, e: any) => sum + (e.duration_minutes || 0), 0);
  const entityTotalHours = Math.round(entityTotalMinutes / 60 * 10) / 10;

  const isTimerForEntity = activeTimer?.task_id === taskId ||
    activeTimer?.project_id === projectId ||
    (activeTimer as any)?.related_record_id === entityId ||
    activeTimer?.notes?.includes(`[${entityType}:${entityId}]`);

  useEffect(() => {
    if (!activeTimer || !isTimerForEntity) { setElapsed('00:00:00'); return; }
    const interval = setInterval(() => {
      const secs = differenceInSeconds(new Date(), new Date(activeTimer.start_time));
      const h = Math.floor(secs / 3600).toString().padStart(2, '0');
      const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0');
      const s = (secs % 60).toString().padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimer, isTimerForEntity]);

  const handleStart = () => {
    const resolvedProjectId = projectId || (entityType === 'project' ? entityId : undefined);
    // For HR/sales entities, project_id is optional
    const needsProject = moduleType === 'delivery';
    if (needsProject && !resolvedProjectId && projects.length > 0) {
      // fallback to first project for delivery tasks
    }

    startTimer.mutate({
      project_id: resolvedProjectId || (needsProject ? projects[0]?.id : undefined),
      task_id: taskId,
      notes: `[${entityType}:${entityId}] ${entityName}`,
      is_billable: moduleType === 'delivery' || moduleType === 'sales',
      module_type: moduleType,
      related_record_id: entityId,
      related_record_name: entityName,
    });
  };

  const handleStop = () => {
    if (activeTimer) stopTimer.mutate(activeTimer.id);
  };

  const handleManual = () => {
    const resolvedProjectId = projectId || (entityType === 'project' ? entityId : undefined);
    createManualEntry.mutate({
      project_id: resolvedProjectId || undefined,
      task_id: taskId,
      start_time: manualEntry.start_time,
      end_time: manualEntry.end_time,
      notes: `[${entityType}:${entityId}] ${manualEntry.notes || entityName}`,
      is_billable: manualEntry.is_billable,
      module_type: moduleType,
      related_record_id: entityId,
      related_record_name: entityName,
    }, {
      onSuccess: () => {
        setIsManualOpen(false);
        setManualEntry({ start_time: '', end_time: '', notes: '', is_billable: true });
      },
    });
  };

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {isTimerForEntity && activeTimer ? (
          <>
            <span className="text-xs font-mono tabular-nums text-destructive font-semibold animate-pulse">{elapsed}</span>
            <Button variant="destructive" size="xs" onClick={handleStop}>
              <Square className="h-3 w-3" />
            </Button>
          </>
        ) : (
          <Button variant="outline" size="xs" onClick={handleStart} disabled={!!activeTimer} className="gap-1">
            <Play className="h-3 w-3" /> Track
          </Button>
        )}
        {entityTotalHours > 0 && (
          <span className="text-[10px] text-muted-foreground">{entityTotalHours}h logged</span>
        )}
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Timer bar */}
      <div className="flex items-center justify-between p-3 bg-muted/40 border rounded-lg">
        <div className="flex items-center gap-3">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">Time Tracked</p>
            <p className="text-xs text-muted-foreground">{entityTotalHours}h total • {entityEntries.length} entries</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isTimerForEntity && activeTimer ? (
            <>
              <span className="text-lg font-mono tabular-nums font-bold text-destructive">{elapsed}</span>
              <Button variant="destructive" size="sm" onClick={handleStop}>
                <Square className="h-3.5 w-3.5 mr-1" /> Stop
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={handleStart} disabled={!!activeTimer} className="gap-1">
              <Play className="h-3.5 w-3.5" /> Start Timer
            </Button>
          )}
          <Dialog open={isManualOpen} onOpenChange={setIsManualOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm"><Plus className="h-3.5 w-3.5" /></Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Manual Time Entry</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Logging time for: <span className="font-medium text-foreground">{entityName}</span></p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Start *</Label><Input type="datetime-local" value={manualEntry.start_time} onChange={e => setManualEntry({ ...manualEntry, start_time: e.target.value })} /></div>
                  <div><Label>End *</Label><Input type="datetime-local" value={manualEntry.end_time} onChange={e => setManualEntry({ ...manualEntry, end_time: e.target.value })} /></div>
                </div>
                <div><Label>Notes</Label><Textarea value={manualEntry.notes} onChange={e => setManualEntry({ ...manualEntry, notes: e.target.value })} placeholder="What did you work on?" /></div>
                <Button onClick={handleManual} disabled={!manualEntry.start_time || !manualEntry.end_time} className="w-full">Add Entry</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm"><History className="h-3.5 w-3.5" /></Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[70vh]">
              <DialogHeader><DialogTitle>Time Log History</DialogTitle></DialogHeader>
              <div className="space-y-2 overflow-y-auto max-h-[50vh]">
                {entityEntries.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No time logged yet</p>
                ) : entityEntries.map((entry: any) => (
                  <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{entry.user?.full_name || 'You'}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                        {entry.end_time && ` – ${format(new Date(entry.end_time), 'h:mm a')}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {entry.is_running && <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />}
                      <span className="text-sm font-mono tabular-nums">
                        {entry.duration_minutes ? `${Math.floor(entry.duration_minutes / 60)}h ${entry.duration_minutes % 60}m` : '⏱'}
                      </span>
                      <Badge variant={entry.is_billable ? 'default' : 'secondary'} className="text-[10px]">
                        {entry.is_billable ? 'Billable' : 'Non-bill'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
};

export default EntityTimeTracker;
