import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMaintenanceWindows, useSaveMaintenanceWindow, type MaintenanceWindow } from '@/hooks/useMaintenanceWindows';
import { useItsmRole } from '@/hooks/useItsmRole';
import { format } from 'date-fns';

const STATUS_TONE: Record<string, string> = {
  scheduled: 'bg-primary/15 text-primary',
  in_progress: 'bg-yellow-500/15 text-yellow-700',
  completed: 'bg-emerald-500/15 text-emerald-600',
  cancelled: 'bg-muted text-muted-foreground',
};

const MaintenanceSchedule: React.FC = () => {
  const { data: windows = [], isLoading } = useMaintenanceWindows();
  const save = useSaveMaintenanceWindow();
  const { isItManager } = useItsmRole();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<MaintenanceWindow>>({
    window_type: 'preventive', status: 'scheduled',
    scheduled_start: new Date().toISOString().slice(0, 16),
    scheduled_end: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
  });

  const stats = useMemo(() => ({
    upcoming: windows.filter(w => w.status === 'scheduled' && new Date(w.scheduled_start) > new Date()).length,
    inProgress: windows.filter(w => w.status === 'in_progress').length,
    thisMonth: windows.filter(w => new Date(w.scheduled_start).getMonth() === new Date().getMonth()).length,
  }), [windows]);

  const handleSave = async () => {
    if (!draft.title) return;
    await save.mutateAsync({
      ...draft,
      scheduled_start: new Date(draft.scheduled_start!).toISOString(),
      scheduled_end: new Date(draft.scheduled_end!).toISOString(),
    });
    setOpen(false);
  };

  return (
    <ItsmPageShell
      title="Maintenance Schedule"
      description="Planned maintenance windows and downtime"
      icon={<CalendarIcon className="h-6 w-6 text-primary" />}
      actions={isItManager ? <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1.5" /> Schedule</Button> : undefined}
    >
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4"><div className="text-sm text-muted-foreground">Upcoming</div><div className="text-2xl font-bold mt-1">{stats.upcoming}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">In Progress</div><div className="text-2xl font-bold mt-1">{stats.inProgress}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">This Month</div><div className="text-2xl font-bold mt-1">{stats.thisMonth}</div></Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr className="text-left">
              <th className="p-3">Title</th>
              <th className="p-3">Type</th>
              <th className="p-3">Start</th>
              <th className="p-3">End</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Loading…</td></tr>
            ) : windows.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No maintenance windows scheduled.</td></tr>
            ) : windows.map(w => (
              <tr key={w.id} className="border-t hover:bg-muted/20">
                <td className="p-3 font-medium">{w.title}</td>
                <td className="p-3"><Badge variant="outline">{w.window_type}</Badge></td>
                <td className="p-3">{format(new Date(w.scheduled_start), 'MMM d, HH:mm')}</td>
                <td className="p-3">{format(new Date(w.scheduled_end), 'MMM d, HH:mm')}</td>
                <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded ${STATUS_TONE[w.status] ?? ''}`}>{w.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Schedule Maintenance Window</DialogTitle>
            <DialogDescription>Plan a maintenance or downtime window.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Title *</Label><Input value={draft.title ?? ''} onChange={e => setDraft({ ...draft, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Type</Label>
                <Select value={draft.window_type} onValueChange={v => setDraft({ ...draft, window_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['preventive','patch','backup','emergency','planned'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={draft.status} onValueChange={v => setDraft({ ...draft, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['scheduled','in_progress','completed','cancelled'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Start</Label><Input type="datetime-local" value={draft.scheduled_start} onChange={e => setDraft({ ...draft, scheduled_start: e.target.value })} /></div>
              <div><Label>End</Label><Input type="datetime-local" value={draft.scheduled_end} onChange={e => setDraft({ ...draft, scheduled_end: e.target.value })} /></div>
            </div>
            <div><Label>Description</Label><Textarea rows={2} value={draft.description ?? ''} onChange={e => setDraft({ ...draft, description: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave} disabled={!draft.title || save.isPending}>Save</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default MaintenanceSchedule;
