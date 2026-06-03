import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, isToday, parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useLeaveTypes, useLeaveRequests, useHolidays } from '@/hooks/useWorkforce';
import {
  Clock, CalendarDays, FileText, Briefcase, Plane, CheckCircle2, AlertCircle,
  LogIn, LogOut, User as UserIcon,
} from 'lucide-react';

const sb: any = supabase;

const Stat: React.FC<{ icon: any; label: string; value: React.ReactNode; tone?: string }> = ({ icon: Icon, label, value, tone }) => (
  <Card className="border border-border/50">
    <CardContent className="p-3 flex items-center gap-3">
      <div className={`p-2 rounded-lg bg-muted ${tone || 'text-primary'}`}><Icon className="w-4 h-4" /></div>
      <div>
        <p className="text-xl font-bold text-foreground">{value}</p>
        <p className="text-[10px] text-muted-foreground leading-tight">{label}</p>
      </div>
    </CardContent>
  </Card>
);

const HRSelfServicePortal: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [correctOpen, setCorrectOpen] = useState(false);

  // Resolve current employee via email match
  const { data: employee, isLoading: empLoading } = useQuery({
    queryKey: ['hr_me_employee', user?.email],
    queryFn: async () => {
      if (!user?.email) return null;
      const { data } = await sb.from('hr_employees').select('*')
        .or(`email.eq.${user.email},official_email.eq.${user.email}`)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.email,
  });

  const empId = employee?.id;

  const monthRange = useMemo(() => {
    const now = new Date();
    return { from: format(startOfMonth(now), 'yyyy-MM-dd'), to: format(endOfMonth(now), 'yyyy-MM-dd') };
  }, []);

  const { data: attendance = [] } = useQuery({
    queryKey: ['me_attendance', empId, monthRange.from],
    queryFn: async () => {
      const { data } = await sb.from('hr_attendance').select('*')
        .eq('employee_id', empId)
        .gte('attendance_date', monthRange.from)
        .lte('attendance_date', monthRange.to)
        .order('attendance_date', { ascending: false });
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['me_assets', empId],
    queryFn: async () => {
      const { data } = await sb.from('assets').select('id,name,asset_tag,status,category')
        .eq('assigned_to', empId);
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: leaveTypes = [] } = useLeaveTypes();
  const { data: allLeaves = [], create: createLeave } = useLeaveRequests();
  const { data: holidays = [] } = useHolidays();

  const myLeaves = useMemo(() => allLeaves.filter((l: any) => l.employee_id === empId), [allLeaves, empId]);
  const todayAtt = attendance.find((a: any) => isToday(parseISO(a.attendance_date)));
  const presentDays = attendance.filter((a: any) => a.status === 'present').length;
  const pendingLeaves = myLeaves.filter((l: any) => l.status === 'pending').length;
  const upcomingHolidays = holidays.filter((h: any) => new Date(h.holiday_date) >= new Date()).slice(0, 5);

  // Leave form state
  const [leaveForm, setLeaveForm] = useState({ leave_type_id: '', from_date: '', to_date: '', reason: '' });

  const submitLeave = () => {
    if (!empId || !leaveForm.leave_type_id || !leaveForm.from_date || !leaveForm.to_date) {
      toast({ title: 'Fill all fields', variant: 'destructive' }); return;
    }
    const days = Math.max(1, Math.ceil((new Date(leaveForm.to_date).getTime() - new Date(leaveForm.from_date).getTime()) / 86400000) + 1);
    createLeave.mutate({
      employee_id: empId, ...leaveForm, total_days: days, status: 'pending',
    } as any, { onSuccess: () => { setLeaveOpen(false); setLeaveForm({ leave_type_id: '', from_date: '', to_date: '', reason: '' }); } });
  };

  // Attendance check-in/out
  const checkIn = async () => {
    if (!empId) return;
    const now = new Date();
    const today = format(now, 'yyyy-MM-dd');
    const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
    const { error } = await sb.from('hr_attendance').upsert({
      employee_id: empId, tenant_id: (profile as any)?.tenant_id, attendance_date: today,
      check_in_time: now.toISOString(), status: 'present',
    }, { onConflict: 'employee_id,attendance_date' });
    if (error) toast({ title: 'Check-in failed', description: error.message, variant: 'destructive' });
    else toast({ title: 'Checked in' });
  };

  const checkOut = async () => {
    if (!empId || !todayAtt) return;
    const now = new Date();
    const inT = todayAtt.check_in_time ? new Date(todayAtt.check_in_time) : null;
    const hours = inT ? +((now.getTime() - inT.getTime()) / 3600000).toFixed(2) : null;
    const { error } = await sb.from('hr_attendance').update({
      check_out_time: now.toISOString(), total_hours: hours,
    }).eq('id', todayAtt.id);
    if (error) toast({ title: 'Check-out failed', description: error.message, variant: 'destructive' });
    else toast({ title: 'Checked out', description: hours ? `${hours} hours logged` : '' });
  };

  if (empLoading) {
    return <MainLayout><div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div></MainLayout>;
  }

  if (!employee) {
    return (
      <MainLayout>
        <Card className="max-w-xl mx-auto mt-12">
          <CardContent className="pt-6 text-center space-y-2">
            <UserIcon className="w-10 h-10 mx-auto text-muted-foreground" />
            <h2 className="text-lg font-semibold">Employee Profile Not Found</h2>
            <p className="text-sm text-muted-foreground">
              No HR record linked to <span className="font-medium">{user?.email}</span>. Contact your HR admin to link your profile.
            </p>
          </CardContent>
        </Card>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="page-header">My Workspace</h1>
            <p className="text-sm text-muted-foreground">
              {employee.full_name} • {employee.designation || 'Employee'} • {employee.department || '—'}
            </p>
          </div>
          <div className="flex gap-2">
            {!todayAtt?.check_in_time && (
              <Button size="sm" onClick={checkIn}><LogIn className="w-3.5 h-3.5 mr-1.5" />Check In</Button>
            )}
            {todayAtt?.check_in_time && !todayAtt?.check_out_time && (
              <Button size="sm" variant="outline" onClick={checkOut}><LogOut className="w-3.5 h-3.5 mr-1.5" />Check Out</Button>
            )}
            {todayAtt?.check_out_time && (
              <Badge variant="secondary" className="px-3 py-1.5"><CheckCircle2 className="w-3 h-3 mr-1" />Day complete</Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat icon={Clock} label="Present (this month)" value={presentDays} tone="text-emerald-600" />
          <Stat icon={Plane} label="Pending Leaves" value={pendingLeaves} tone="text-amber-600" />
          <Stat icon={Briefcase} label="My Assets" value={assets.length} tone="text-blue-600" />
          <Stat icon={CalendarDays} label="Upcoming Holidays" value={upcomingHolidays.length} tone="text-purple-600" />
        </div>

        <Tabs defaultValue="attendance">
          <TabsList>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="leave">Leave</TabsTrigger>
            <TabsTrigger value="holidays">Holidays</TabsTrigger>
            <TabsTrigger value="assets">Assets</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="attendance" className="mt-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">This Month</CardTitle>
                <Dialog open={correctOpen} onOpenChange={setCorrectOpen}>
                  <DialogTrigger asChild><Button size="xs" variant="outline">Request Correction</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Attendance Correction</DialogTitle></DialogHeader>
                    <p className="text-sm text-muted-foreground">Submit a correction request to your HR admin. They will review and push to Zoho once approved.</p>
                    <Textarea placeholder="Describe the correction needed (date, in/out time, reason)..." rows={4} id="correction-text" />
                    <DialogFooter>
                      <Button onClick={async () => {
                        const txt = (document.getElementById('correction-text') as HTMLTextAreaElement)?.value;
                        if (!txt) return;
                        const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
                        await sb.from('hr_attendance').insert({
                          employee_id: empId, tenant_id: (profile as any)?.tenant_id,
                          attendance_date: format(new Date(), 'yyyy-MM-dd'),
                          status: 'correction_requested', correction_status: 'pending',
                          notes: txt,
                        });
                        toast({ title: 'Correction submitted' });
                        setCorrectOpen(false);
                      }}>Submit</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="space-y-1">
                {attendance.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No attendance records this month</p>}
                {attendance.map((a: any) => (
                  <div key={a.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                    <span className="font-medium">{format(parseISO(a.attendance_date), 'EEE, dd MMM')}</span>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {a.check_in_time && <span>In: {format(parseISO(a.check_in_time), 'HH:mm')}</span>}
                      {a.check_out_time && <span>Out: {format(parseISO(a.check_out_time), 'HH:mm')}</span>}
                      {a.total_hours && <span>{a.total_hours}h</span>}
                      <Badge variant="outline" className="text-[10px]">{a.status}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leave" className="mt-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">My Leave Requests</CardTitle>
                <Dialog open={leaveOpen} onOpenChange={setLeaveOpen}>
                  <DialogTrigger asChild><Button size="xs">Apply Leave</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Apply for Leave</DialogTitle></DialogHeader>
                    <div className="space-y-3">
                      <div>
                        <Label>Leave Type</Label>
                        <Select value={leaveForm.leave_type_id} onValueChange={v => setLeaveForm(f => ({ ...f, leave_type_id: v }))}>
                          <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                          <SelectContent>
                            {leaveTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div><Label>From</Label><Input type="date" value={leaveForm.from_date} onChange={e => setLeaveForm(f => ({ ...f, from_date: e.target.value }))} /></div>
                        <div><Label>To</Label><Input type="date" value={leaveForm.to_date} onChange={e => setLeaveForm(f => ({ ...f, to_date: e.target.value }))} /></div>
                      </div>
                      <div><Label>Reason</Label><Textarea rows={3} value={leaveForm.reason} onChange={e => setLeaveForm(f => ({ ...f, reason: e.target.value }))} /></div>
                    </div>
                    <DialogFooter><Button onClick={submitLeave} disabled={createLeave.isPending}>Submit</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="space-y-1">
                {myLeaves.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No leave requests yet</p>}
                {myLeaves.map((l: any) => (
                  <div key={l.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                    <div>
                      <p className="font-medium">{l.from_date} → {l.to_date} <span className="text-muted-foreground text-xs">({l.total_days}d)</span></p>
                      {l.reason && <p className="text-xs text-muted-foreground truncate max-w-md">{l.reason}</p>}
                    </div>
                    <Badge variant={l.status === 'approved' ? 'default' : l.status === 'rejected' ? 'destructive' : 'outline'}>{l.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="holidays" className="mt-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Upcoming Holidays</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {upcomingHolidays.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No upcoming holidays</p>}
                {upcomingHolidays.map((h: any) => (
                  <div key={h.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                    <div>
                      <p className="font-medium">{h.name}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(h.holiday_date), 'EEEE, dd MMM yyyy')}</p>
                    </div>
                    <Badge variant="outline">{h.holiday_type || 'holiday'}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assets" className="mt-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Assigned Assets</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {assets.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No assets assigned</p>}
                {assets.map((a: any) => (
                  <div key={a.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                    <div>
                      <p className="font-medium">{a.name}</p>
                      <p className="text-xs text-muted-foreground">{a.asset_tag || '—'} • {a.category || 'general'}</p>
                    </div>
                    <Badge variant="outline">{a.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="profile" className="mt-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">My Profile</CardTitle></CardHeader>
              <CardContent>
                {[
                  ['Full Name', employee.full_name],
                  ['Employee Code', employee.employee_code],
                  ['Email', employee.email],
                  ['Official Email', employee.official_email],
                  ['Phone', employee.phone],
                  ['Department', employee.department],
                  ['Designation', employee.designation],
                  ['Joining Date', employee.joining_date && format(parseISO(employee.joining_date), 'dd MMM yyyy')],
                  ['Status', employee.employment_status],
                  ['Zoho Linked', employee.zoho_employee_id ? 'Yes' : 'No'],
                ].map(([label, value]) => (
                  <div key={label as string} className="flex justify-between py-1.5 border-b last:border-0 text-sm">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium text-right">{value || '—'}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default HRSelfServicePortal;
