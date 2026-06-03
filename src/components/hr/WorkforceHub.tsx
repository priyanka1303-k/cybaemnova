import React, { useMemo, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarDays, Plane, Clock, Plus, Check, X } from 'lucide-react';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';
import { useLeaveRequests, useLeaveTypes, useHolidays, useShifts } from '@/hooks/useWorkforce';
import { useHREmployees } from '@/hooks/useHRModule';
import { cn } from '@/lib/utils';

const statusColor: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-muted text-muted-foreground',
};

const LeaveTab: React.FC = () => {
  const { data: requests = [], create, updateStatus } = useLeaveRequests();
  const { data: types = [] } = useLeaveTypes();
  const { data: employees = [] } = useHREmployees();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({
    employee_id: '', leave_type_id: '', from_date: '', to_date: '', reason: '',
  });

  const empMap = useMemo(() => Object.fromEntries(employees.map(e => [e.id, e.full_name])), [employees]);
  const typeMap = useMemo(() => Object.fromEntries(types.map(t => [t.id, t.name])), [types]);

  const submit = () => {
    if (!form.employee_id || !form.leave_type_id || !form.from_date || !form.to_date) return;
    const days = Math.max(1, differenceInCalendarDays(parseISO(form.to_date), parseISO(form.from_date)) + 1);
    create.mutate({ ...form, total_days: days }, {
      onSuccess: () => { setOpen(false); setForm({ employee_id: '', leave_type_id: '', from_date: '', to_date: '', reason: '' }); },
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Leave Requests</h3>
          <p className="text-xs text-muted-foreground">Apply, approve and sync leave with Zoho People.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1" />New Request</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Apply for Leave</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Employee *</Label>
                <Select value={form.employee_id} onValueChange={v => setForm((f: any) => ({ ...f, employee_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {employees.map(e => <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Leave Type *</Label>
                <Select value={form.leave_type_id} onValueChange={v => setForm((f: any) => ({ ...f, leave_type_id: v }))}>
                  <SelectTrigger><SelectValue placeholder={types.length ? 'Select type' : 'Sync leave types from Zoho first'} /></SelectTrigger>
                  <SelectContent>
                    {types.map(t => <SelectItem key={t.id} value={t.id}>{t.name}{t.is_paid ? '' : ' (Unpaid)'}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>From *</Label><Input type="date" value={form.from_date} onChange={e => setForm((f: any) => ({ ...f, from_date: e.target.value }))} /></div>
                <div><Label>To *</Label><Input type="date" value={form.to_date} onChange={e => setForm((f: any) => ({ ...f, to_date: e.target.value }))} /></div>
              </div>
              <div><Label>Reason</Label><Textarea rows={3} value={form.reason} onChange={e => setForm((f: any) => ({ ...f, reason: e.target.value }))} /></div>
              <Button onClick={submit} disabled={create.isPending} className="w-full">Submit Request</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {requests.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No leave requests yet.</div>
            ) : requests.map(r => (
              <div key={r.id} className="p-3 grid grid-cols-1 md:grid-cols-6 gap-2 items-center text-xs">
                <div className="md:col-span-2">
                  <div className="font-medium text-sm">{empMap[r.employee_id] || 'Unknown'}</div>
                  <div className="text-muted-foreground">{typeMap[r.leave_type_id] || 'Leave'}</div>
                </div>
                <div>
                  <div>{format(parseISO(r.from_date), 'dd MMM')} → {format(parseISO(r.to_date), 'dd MMM yyyy')}</div>
                  <div className="text-muted-foreground">{r.total_days} day(s)</div>
                </div>
                <div className="md:col-span-1 truncate text-muted-foreground" title={r.reason || ''}>{r.reason || '—'}</div>
                <div className="flex items-center gap-1">
                  <Badge className={cn('text-[10px]', statusColor[r.status] || statusColor.pending)}>{r.status}</Badge>
                  {r.zoho_leave_id ? <Badge variant="outline" className="text-[10px]">Zoho ✓</Badge> : <Badge variant="secondary" className="text-[10px]">local</Badge>}
                </div>
                <div className="flex justify-end gap-1">
                  {r.status === 'pending' && (
                    <>
                      <Button size="icon" variant="ghost" className="h-7 w-7" title="Approve"
                        onClick={() => updateStatus.mutate({ id: r.id, status: 'approved' })}>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" title="Reject"
                        onClick={() => updateStatus.mutate({ id: r.id, status: 'rejected' })}>
                        <X className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {types.length === 0 && (
        <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded">
          No leave types found. Run a Zoho sync with mode <code>leave_types</code> from the Zoho People tab to import them.
        </div>
      )}
    </div>
  );
};

const HolidaysTab: React.FC = () => {
  const { data: holidays = [] } = useHolidays();
  const year = new Date().getFullYear();
  const grouped = useMemo(() => {
    const map: Record<string, typeof holidays> = {};
    holidays.filter(h => h.holiday_date.startsWith(String(year))).forEach(h => {
      const m = format(parseISO(h.holiday_date), 'MMMM');
      map[m] = map[m] || []; map[m].push(h);
    });
    return map;
  }, [holidays, year]);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">Holiday Calendar — {year}</h3>
        <p className="text-xs text-muted-foreground">Synced from Zoho People. {holidays.length} total entries.</p>
      </div>
      {Object.keys(grouped).length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No holidays synced. Run Zoho sync with mode <code>holidays</code>.</CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(grouped).map(([month, items]) => (
            <Card key={month}>
              <CardHeader className="pb-2"><CardTitle className="text-sm">{month}</CardTitle></CardHeader>
              <CardContent className="space-y-1.5">
                {items.map(h => (
                  <div key={h.id} className="flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium">{h.name}</div>
                      <div className="text-muted-foreground">{format(parseISO(h.holiday_date), 'EEE, dd MMM')}{h.region ? ` · ${h.region}` : ''}</div>
                    </div>
                    <Badge variant={h.is_optional ? 'secondary' : 'default'} className="text-[10px]">
                      {h.is_optional ? 'Optional' : h.holiday_type}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const ShiftsTab: React.FC = () => {
  const { data: shifts = [] } = useShifts();
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">Shifts</h3>
        <p className="text-xs text-muted-foreground">Synced from Zoho People. Assign employees from each shift card.</p>
      </div>
      {shifts.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No shifts synced. Run Zoho sync with mode <code>shifts</code>.</CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {shifts.map(s => (
            <Card key={s.id}>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center justify-between">
                {s.name}
                {s.is_night_shift && <Badge variant="secondary" className="text-[10px]">Night</Badge>}
              </CardTitle></CardHeader>
              <CardContent className="space-y-1 text-xs">
                <div className="flex items-center gap-2"><Clock className="h-3 w-3" />{s.start_time} → {s.end_time}</div>
                <div className="text-muted-foreground">Break {s.break_minutes}m · Grace {s.grace_minutes}m</div>
                {s.weekly_off?.length ? <div className="text-muted-foreground">Off: {s.weekly_off.join(', ')}</div> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const WorkforceHub: React.FC = () => (
  <div className="space-y-4">
    <div>
      <h2 className="text-lg font-semibold">Workforce</h2>
      <p className="text-sm text-muted-foreground">Leave, holidays and shifts — managed in Nova, synced with Zoho People.</p>
    </div>
    <Tabs defaultValue="leave" className="space-y-3">
      <TabsList>
        <TabsTrigger value="leave" className="gap-2"><Plane className="h-3.5 w-3.5" />Leave</TabsTrigger>
        <TabsTrigger value="holidays" className="gap-2"><CalendarDays className="h-3.5 w-3.5" />Holidays</TabsTrigger>
        <TabsTrigger value="shifts" className="gap-2"><Clock className="h-3.5 w-3.5" />Shifts</TabsTrigger>
      </TabsList>
      <TabsContent value="leave"><LeaveTab /></TabsContent>
      <TabsContent value="holidays"><HolidaysTab /></TabsContent>
      <TabsContent value="shifts"><ShiftsTab /></TabsContent>
    </Tabs>
  </div>
);

export default WorkforceHub;
