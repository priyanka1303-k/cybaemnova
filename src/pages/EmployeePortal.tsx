import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, isToday, parseISO, startOfMonth, endOfMonth, differenceInDays } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useLeaveTypes, useLeaveRequests, useHolidays } from '@/hooks/useWorkforce';
import { cn } from '@/lib/utils';
import {
  Clock, CalendarDays, FileText, Briefcase, Plane, CheckCircle2, LogIn, LogOut,
  User as UserIcon, LayoutDashboard, Ticket, MapPin, Wallet, GraduationCap, Trophy,
  Building2, Megaphone, Sparkles, ClipboardList, Receipt, FolderKanban, Users2,
  Bell, ShieldCheck, Search, Menu, X, ChevronRight, Send, BookOpen, Gift, HelpCircle,
  TrendingUp, Award, Cake, Calendar, FileCheck, ListTodo,
} from 'lucide-react';

const sb: any = supabase;

// ============= Helpers =============
const initials = (n?: string) =>
  (n || '?').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();

const StatCard: React.FC<{
  icon: any; label: string; value: React.ReactNode; sub?: string; tone?: string; onClick?: () => void;
}> = ({ icon: Icon, label, value, sub, tone = 'text-primary', onClick }) => (
  <Card
    onClick={onClick}
    className={cn('border border-border/60 transition-all', onClick && 'cursor-pointer hover:shadow-md hover:border-primary/30')}
  >
    <CardContent className="p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className={cn('p-2 rounded-lg bg-muted', tone)}><Icon className="w-4 h-4" /></div>
        <p className="text-2xl font-bold tracking-tight">{value}</p>
      </div>
      <p className="text-xs font-medium text-foreground mt-2">{label}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </CardContent>
  </Card>
);

const SectionHeader: React.FC<{ title: string; subtitle?: string; action?: React.ReactNode }> = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
    <div>
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

const Empty: React.FC<{ icon: any; text: string }> = ({ icon: Icon, text }) => (
  <div className="text-center py-10 text-muted-foreground">
    <Icon className="w-8 h-8 mx-auto mb-2 opacity-40" />
    <p className="text-sm">{text}</p>
  </div>
);

// ============= Navigation =============
type NavKey =
  | 'dashboard' | 'profile' | 'attendance' | 'leave' | 'approvals' | 'tasks'
  | 'visits' | 'tickets' | 'assets' | 'documents' | 'payroll' | 'expenses'
  | 'projects' | 'training' | 'performance' | 'directory' | 'company'
  | 'rewards' | 'helpdesk' | 'assistant';

const NAV: { key: NavKey; label: string; icon: any; group: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Workspace' },
  { key: 'profile', label: 'My Profile', icon: UserIcon, group: 'Workspace' },
  { key: 'tasks', label: 'My Tasks', icon: ListTodo, group: 'Workspace' },
  { key: 'approvals', label: 'Approvals', icon: FileCheck, group: 'Workspace' },

  { key: 'attendance', label: 'Attendance', icon: Clock, group: 'Time & Leave' },
  { key: 'leave', label: 'Leave', icon: Plane, group: 'Time & Leave' },

  { key: 'visits', label: 'Visits', icon: MapPin, group: 'Work' },
  { key: 'projects', label: 'Projects', icon: FolderKanban, group: 'Work' },
  { key: 'tickets', label: 'IT Tickets', icon: Ticket, group: 'Work' },
  { key: 'assets', label: 'My Assets', icon: Briefcase, group: 'Work' },

  { key: 'payroll', label: 'Payroll', icon: Wallet, group: 'Finance' },
  { key: 'expenses', label: 'Expenses', icon: Receipt, group: 'Finance' },

  { key: 'documents', label: 'Documents', icon: FileText, group: 'Records' },
  { key: 'training', label: 'Training', icon: GraduationCap, group: 'Growth' },
  { key: 'performance', label: 'Performance', icon: TrendingUp, group: 'Growth' },

  { key: 'directory', label: 'Directory', icon: Users2, group: 'Company' },
  { key: 'company', label: 'Company Hub', icon: Building2, group: 'Company' },
  { key: 'rewards', label: 'Rewards', icon: Trophy, group: 'Company' },

  { key: 'helpdesk', label: 'Helpdesk', icon: HelpCircle, group: 'Support' },
  { key: 'assistant', label: 'AI Assistant', icon: Sparkles, group: 'Support' },
];

// ============= Main Component =============
const EmployeePortal: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [active, setActive] = useState<NavKey>('dashboard');
  const [navOpen, setNavOpen] = useState(false);

  // Resolve employee
  const { data: employee, isLoading: empLoading } = useQuery({
    queryKey: ['emp_portal_me', user?.email],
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

  // ============= Queries =============
  const { data: attendance = [] } = useQuery({
    queryKey: ['ep_attendance', empId, monthRange.from],
    queryFn: async () => {
      const { data } = await sb.from('hr_attendance').select('*')
        .eq('employee_id', empId)
        .gte('attendance_date', monthRange.from).lte('attendance_date', monthRange.to)
        .order('attendance_date', { ascending: false });
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['ep_assets', empId],
    queryFn: async () => {
      const { data } = await sb.from('assets').select('id,name,asset_tag,status,category,warranty_expiry,purchase_date')
        .eq('assigned_to', empId);
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ['ep_tickets', user?.id],
    queryFn: async () => {
      const { data } = await sb.from('it_tickets').select('id,ticket_number,title,status,priority,created_at,assigned_to')
        .eq('reported_by', user!.id)
        .order('created_at', { ascending: false }).limit(50);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: visits = [] } = useQuery({
    queryKey: ['ep_visits', user?.id],
    queryFn: async () => {
      const { data } = await sb.from('field_service_visits').select('id,visit_number,visit_type,status,scheduled_at,client_name,location')
        .eq('engineer_id', user!.id)
        .order('scheduled_at', { ascending: false }).limit(50);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: docs = [] } = useQuery({
    queryKey: ['ep_docs', empId],
    queryFn: async () => {
      const { data } = await sb.from('hr_employee_documents').select('*').eq('employee_id', empId);
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: training = [] } = useQuery({
    queryKey: ['ep_training', empId],
    queryFn: async () => {
      const { data } = await sb.from('hr_employee_training').select('*').eq('employee_id', empId);
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: performance = [] } = useQuery({
    queryKey: ['ep_performance', empId],
    queryFn: async () => {
      const { data } = await sb.from('hr_employee_performance').select('*').eq('employee_id', empId)
        .order('review_date', { ascending: false });
      return data || [];
    },
    enabled: !!empId,
  });

  const { data: directory = [] } = useQuery({
    queryKey: ['ep_directory'],
    queryFn: async () => {
      const { data } = await sb.from('hr_employees').select('id,full_name,designation,department,email,phone,employment_status')
        .eq('employment_status', 'active').limit(200);
      return data || [];
    },
  });

  const { data: holidays = [] } = useHolidays();
  const { data: leaveTypes = [] } = useLeaveTypes();
  const { data: allLeaves = [], create: createLeave } = useLeaveRequests();

  const myLeaves = useMemo(() => allLeaves.filter((l: any) => l.employee_id === empId), [allLeaves, empId]);
  const todayAtt = attendance.find((a: any) => isToday(parseISO(a.attendance_date)));
  const presentDays = attendance.filter((a: any) => a.status === 'present').length;
  const pendingLeaves = myLeaves.filter((l: any) => l.status === 'pending').length;
  const openTickets = tickets.filter((t: any) => !['resolved', 'closed'].includes(t.status)).length;
  const upcomingHolidays = holidays.filter((h: any) => new Date(h.holiday_date) >= new Date()).slice(0, 5);
  const upcomingVisits = visits.filter((v: any) => v.scheduled_at && new Date(v.scheduled_at) >= new Date()).slice(0, 5);

  // ============= Actions =============
  const checkIn = async () => {
    if (!empId) return;
    const now = new Date();
    const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
    const { error } = await sb.from('hr_attendance').upsert({
      employee_id: empId, tenant_id: (profile as any)?.tenant_id, attendance_date: format(now, 'yyyy-MM-dd'),
      check_in_time: now.toISOString(), status: 'present',
    }, { onConflict: 'employee_id,attendance_date' });
    if (error) toast({ title: 'Check-in failed', description: error.message, variant: 'destructive' });
    else toast({ title: '✓ Checked in', description: format(now, 'HH:mm') });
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
    else toast({ title: '✓ Checked out', description: hours ? `${hours}h logged` : '' });
  };

  // Leave dialog
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ leave_type_id: '', from_date: '', to_date: '', reason: '' });
  const submitLeave = () => {
    if (!empId || !leaveForm.leave_type_id || !leaveForm.from_date || !leaveForm.to_date) {
      toast({ title: 'Fill all required fields', variant: 'destructive' }); return;
    }
    const days = Math.max(1, differenceInDays(new Date(leaveForm.to_date), new Date(leaveForm.from_date)) + 1);
    createLeave.mutate({ employee_id: empId, ...leaveForm, total_days: days, status: 'pending' } as any, {
      onSuccess: () => { setLeaveOpen(false); setLeaveForm({ leave_type_id: '', from_date: '', to_date: '', reason: '' }); }
    });
  };

  // AI Assistant
  const [aiInput, setAiInput] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const askAi = () => {
    const q = aiInput.toLowerCase();
    let ans = "I can help with leave, attendance, holidays, assets, and policy questions.";
    if (q.includes('leave') && q.includes('balance')) ans = `You have ${pendingLeaves} pending leave requests. View the Leave section for detailed balance per leave type.`;
    else if (q.includes('attendance')) ans = `You have marked ${presentDays} present days this month. Today: ${todayAtt?.check_in_time ? '✓ Checked in at ' + format(parseISO(todayAtt.check_in_time), 'HH:mm') : 'Not checked in yet.'}`;
    else if (q.includes('holiday')) ans = upcomingHolidays.length ? `Next holiday: ${upcomingHolidays[0].name} on ${format(parseISO(upcomingHolidays[0].holiday_date), 'dd MMM')}` : 'No upcoming holidays.';
    else if (q.includes('asset')) ans = `${assets.length} assets are assigned to you. Check the My Assets section for details.`;
    else if (q.includes('ticket')) ans = `You have ${openTickets} open IT tickets.`;
    setAiAnswer(ans);
  };

  if (empLoading) {
    return <MainLayout><div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-96" /></div></MainLayout>;
  }

  if (!employee) {
    return (
      <MainLayout>
        <Card className="max-w-xl mx-auto mt-12">
          <CardContent className="pt-6 text-center space-y-3">
            <UserIcon className="w-12 h-12 mx-auto text-muted-foreground" />
            <h2 className="text-lg font-semibold">Employee Profile Not Linked</h2>
            <p className="text-sm text-muted-foreground">
              No HR record found for <span className="font-medium">{user?.email}</span>.<br />
              Contact your HR admin to link your profile.
            </p>
          </CardContent>
        </Card>
      </MainLayout>
    );
  }

  // ============= Section Renderers =============
  const renderDashboard = () => (
    <div className="space-y-5">
      {/* Hero */}
      <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20">
        <CardContent className="p-5 flex items-center gap-4 flex-wrap">
          <Avatar className="h-16 w-16 ring-2 ring-primary/20">
            <AvatarImage src={(employee as any).photo_url} />
            <AvatarFallback className="bg-primary/10 text-primary font-bold">{initials(employee.full_name)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-[180px]">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},</p>
            <h1 className="text-2xl font-bold">{employee.full_name?.split(' ')[0]}</h1>
            <p className="text-sm text-muted-foreground">{employee.designation || 'Employee'} • {employee.department || '—'}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {!todayAtt?.check_in_time && <Button onClick={checkIn}><LogIn className="w-4 h-4 mr-1.5" />Check In</Button>}
            {todayAtt?.check_in_time && !todayAtt?.check_out_time && (
              <Button variant="outline" onClick={checkOut}><LogOut className="w-4 h-4 mr-1.5" />Check Out</Button>
            )}
            {todayAtt?.check_out_time && (
              <Badge variant="secondary" className="px-3 py-2"><CheckCircle2 className="w-3.5 h-3.5 mr-1" />Day Complete · {todayAtt.total_hours}h</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Today's Summary */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Today's Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard icon={Clock} label="Status" value={todayAtt?.check_in_time ? 'Present' : '—'}
            sub={todayAtt?.check_in_time ? `In ${format(parseISO(todayAtt.check_in_time), 'HH:mm')}` : 'Not checked in'}
            tone="text-emerald-600" onClick={() => setActive('attendance')} />
          <StatCard icon={ListTodo} label="My Tasks" value={0} sub="No pending tasks" tone="text-blue-600" onClick={() => setActive('tasks')} />
          <StatCard icon={FileCheck} label="Approvals" value={pendingLeaves} sub="Awaiting review" tone="text-amber-600" onClick={() => setActive('approvals')} />
          <StatCard icon={Calendar} label="Meetings" value={upcomingVisits.length} sub="Upcoming today" tone="text-purple-600" onClick={() => setActive('visits')} />
        </div>
      </div>

      {/* Employee Summary */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Employee Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard icon={Plane} label="Leave Balance" value="—" sub="View details" tone="text-cyan-600" onClick={() => setActive('leave')} />
          <StatCard icon={Briefcase} label="Assets" value={assets.length} tone="text-blue-600" onClick={() => setActive('assets')} />
          <StatCard icon={Ticket} label="Open Tickets" value={openTickets} tone="text-orange-600" onClick={() => setActive('tickets')} />
          <StatCard icon={MapPin} label="Visits" value={visits.length} tone="text-rose-600" onClick={() => setActive('visits')} />
          <StatCard icon={TrendingUp} label="Performance" value={performance[0]?.overall_rating || '—'} tone="text-emerald-600" onClick={() => setActive('performance')} />
          <StatCard icon={GraduationCap} label="Training" value={training.length} tone="text-violet-600" onClick={() => setActive('training')} />
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {[
            { icon: LogIn, label: 'Check In', onClick: checkIn },
            { icon: Plane, label: 'Apply Leave', onClick: () => { setActive('leave'); setLeaveOpen(true); } },
            { icon: Ticket, label: 'Raise Ticket', onClick: () => setActive('tickets') },
            { icon: MapPin, label: 'Schedule Visit', onClick: () => setActive('visits') },
            { icon: Receipt, label: 'Submit Expense', onClick: () => setActive('expenses') },
            { icon: FileText, label: 'Documents', onClick: () => setActive('documents') },
          ].map((a) => (
            <Button key={a.label} variant="outline" className="h-auto py-3 flex-col gap-1.5" onClick={a.onClick}>
              <a.icon className="w-4 h-4" /><span className="text-xs">{a.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Two col bottom */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CalendarDays className="w-4 h-4" />Upcoming Holidays</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {upcomingHolidays.length === 0 && <p className="text-xs text-muted-foreground py-4 text-center">No upcoming holidays</p>}
            {upcomingHolidays.map((h: any) => (
              <div key={h.id} className="flex justify-between py-1.5 text-sm border-b last:border-0">
                <span>{h.name}</span>
                <span className="text-xs text-muted-foreground">{format(parseISO(h.holiday_date), 'dd MMM, EEE')}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Megaphone className="w-4 h-4" />Announcements</CardTitle></CardHeader>
          <CardContent><Empty icon={Megaphone} text="No announcements right now" /></CardContent>
        </Card>
      </div>
    </div>
  );

  const renderAttendance = () => (
    <div>
      <SectionHeader title="Attendance" subtitle={`${presentDays} present days this month`}
        action={<div className="flex gap-2">
          {!todayAtt?.check_in_time && <Button size="sm" onClick={checkIn}><LogIn className="w-3.5 h-3.5 mr-1.5" />Check In</Button>}
          {todayAtt?.check_in_time && !todayAtt?.check_out_time && <Button size="sm" variant="outline" onClick={checkOut}><LogOut className="w-3.5 h-3.5 mr-1.5" />Check Out</Button>}
        </div>} />
      <Card>
        <CardContent className="p-0">
          {attendance.length === 0 ? <Empty icon={Clock} text="No attendance records this month" /> : (
            <div className="divide-y">
              {attendance.map((a: any) => (
                <div key={a.id} className="flex justify-between items-center px-4 py-2.5 text-sm hover:bg-muted/40">
                  <span className="font-medium">{format(parseISO(a.attendance_date), 'EEE, dd MMM')}</span>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {a.check_in_time && <span>In {format(parseISO(a.check_in_time), 'HH:mm')}</span>}
                    {a.check_out_time && <span>Out {format(parseISO(a.check_out_time), 'HH:mm')}</span>}
                    {a.total_hours && <span className="font-semibold text-foreground">{a.total_hours}h</span>}
                    <Badge variant="outline" className="text-[10px]">{a.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderLeave = () => (
    <div>
      <SectionHeader title="Leave Management" subtitle="Apply, track and manage your leave"
        action={<Dialog open={leaveOpen} onOpenChange={setLeaveOpen}>
          <DialogTrigger asChild><Button size="sm"><Plane className="w-3.5 h-3.5 mr-1.5" />Apply Leave</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Apply for Leave</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Leave Type</Label>
                <Select value={leaveForm.leave_type_id} onValueChange={v => setLeaveForm(f => ({ ...f, leave_type_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>{leaveTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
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
        </Dialog>} />

      <div className="grid md:grid-cols-3 gap-3 mb-4">
        {leaveTypes.slice(0, 3).map((t: any) => (
          <Card key={t.id}><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{t.name}</p>
            <p className="text-2xl font-bold mt-1">{t.annual_allowance || 0}<span className="text-xs text-muted-foreground font-normal ml-1">days/year</span></p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">My Leave Requests</CardTitle></CardHeader>
        <CardContent className="p-0">
          {myLeaves.length === 0 ? <Empty icon={Plane} text="No leave requests yet" /> : (
            <div className="divide-y">
              {myLeaves.map((l: any) => (
                <div key={l.id} className="flex justify-between items-center px-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium">{l.from_date} → {l.to_date} <span className="text-xs text-muted-foreground">({l.total_days}d)</span></p>
                    {l.reason && <p className="text-xs text-muted-foreground truncate max-w-md">{l.reason}</p>}
                  </div>
                  <Badge variant={l.status === 'approved' ? 'default' : l.status === 'rejected' ? 'destructive' : 'outline'}>{l.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderApprovals = () => (
    <div>
      <SectionHeader title="Approval Center" subtitle="Track the status of all your requests" />
      <Card>
        <CardContent className="p-0">
          {myLeaves.length === 0 ? <Empty icon={FileCheck} text="No approval requests yet" /> : (
            <div className="divide-y">
              {myLeaves.map((l: any) => (
                <div key={l.id} className="flex justify-between items-center px-4 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-muted"><Plane className="w-4 h-4 text-cyan-600" /></div>
                    <div>
                      <p className="font-medium">Leave Request</p>
                      <p className="text-xs text-muted-foreground">{l.from_date} → {l.to_date} • {l.total_days}d</p>
                    </div>
                  </div>
                  <Badge variant={l.status === 'approved' ? 'default' : l.status === 'rejected' ? 'destructive' : 'outline'}>{l.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderProfile = () => {
    const blocks: [string, [string, any][]][] = [
      ['Personal Information', [
        ['Full Name', employee.full_name], ['Employee Code', employee.employee_code],
        ['Date of Birth', (employee as any).date_of_birth], ['Gender', (employee as any).gender],
        ['Blood Group', (employee as any).blood_group], ['Marital Status', (employee as any).marital_status],
      ]],
      ['Contact Details', [
        ['Email', employee.email], ['Official Email', employee.official_email],
        ['Phone', employee.phone], ['Personal Mobile', (employee as any).personal_mobile],
      ]],
      ['Employment Information', [
        ['Designation', employee.designation], ['Department', employee.department],
        ['Joining Date', employee.joining_date], ['Work Mode', (employee as any).work_mode],
        ['Grade', (employee as any).grade], ['Cost Center', (employee as any).cost_center],
        ['Status', employee.employment_status], ['Zoho Linked', employee.zoho_employee_id ? '✓ Yes' : 'No'],
      ]],
    ];
    return (
      <div>
        <SectionHeader title="My Profile" subtitle="Employee 360° view" />
        <div className="grid md:grid-cols-2 gap-4">
          {blocks.map(([title, rows]) => (
            <Card key={title}>
              <CardHeader className="pb-2"><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
              <CardContent>
                {rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1.5 border-b last:border-0 text-sm">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="font-medium text-right truncate ml-2">{v || '—'}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderList = <T extends { id: string }>(items: T[], emptyIcon: any, emptyText: string, row: (i: T) => React.ReactNode) => (
    <Card>
      <CardContent className="p-0">
        {items.length === 0 ? <Empty icon={emptyIcon} text={emptyText} /> : <div className="divide-y">{items.map(i => <div key={i.id}>{row(i)}</div>)}</div>}
      </CardContent>
    </Card>
  );

  const renderTickets = () => (
    <div>
      <SectionHeader title="IT Tickets" subtitle={`${openTickets} open • ${tickets.length} total`}
        action={<Button size="sm" onClick={() => window.location.assign('/itsm/tickets')}><Ticket className="w-3.5 h-3.5 mr-1.5" />Raise Ticket</Button>} />
      {renderList(tickets, Ticket, 'No tickets raised', (t: any) => (
        <div className="flex justify-between items-center px-4 py-2.5 text-sm hover:bg-muted/40">
          <div>
            <p className="font-medium">{t.ticket_number} · {t.title}</p>
            <p className="text-xs text-muted-foreground">{format(parseISO(t.created_at), 'dd MMM yyyy')} • Priority: {t.priority}</p>
          </div>
          <Badge variant="outline">{t.status}</Badge>
        </div>
      ))}
    </div>
  );

  const renderVisits = () => (
    <div>
      <SectionHeader title="Visit Management" subtitle={`${upcomingVisits.length} upcoming • ${visits.length} total`} />
      {renderList(visits, MapPin, 'No visits scheduled', (v: any) => (
        <div className="flex justify-between items-center px-4 py-2.5 text-sm">
          <div>
            <p className="font-medium">{v.visit_number || 'Visit'} · {v.client_name || v.location || '—'}</p>
            <p className="text-xs text-muted-foreground">{v.scheduled_at && format(parseISO(v.scheduled_at), 'dd MMM yyyy HH:mm')} • {v.visit_type}</p>
          </div>
          <Badge variant="outline">{v.status}</Badge>
        </div>
      ))}
    </div>
  );

  const renderAssets = () => (
    <div>
      <SectionHeader title="My Assets" subtitle={`${assets.length} items assigned to you`} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {assets.length === 0 && <div className="col-span-full"><Empty icon={Briefcase} text="No assets assigned" /></div>}
        {assets.map((a: any) => (
          <Card key={a.id}><CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="p-2 rounded-lg bg-muted"><Briefcase className="w-4 h-4 text-blue-600" /></div>
              <Badge variant="outline" className="text-[10px]">{a.status}</Badge>
            </div>
            <p className="font-semibold mt-2">{a.name}</p>
            <p className="text-xs text-muted-foreground">{a.asset_tag || '—'} • {a.category || 'general'}</p>
            {a.warranty_expiry && <p className="text-[10px] text-muted-foreground mt-1">Warranty: {format(parseISO(a.warranty_expiry), 'dd MMM yyyy')}</p>}
          </CardContent></Card>
        ))}
      </div>
    </div>
  );

  const renderDocuments = () => (
    <div>
      <SectionHeader title="Document Center" subtitle="Offer letters, payslips, certificates & policies" />
      {renderList(docs, FileText, 'No documents available', (d: any) => (
        <div className="flex justify-between items-center px-4 py-2.5 text-sm">
          <div className="flex items-center gap-3">
            <FileText className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="font-medium">{d.document_name || d.document_type}</p>
              <p className="text-xs text-muted-foreground">{d.document_type} • {d.uploaded_at && format(parseISO(d.uploaded_at), 'dd MMM yyyy')}</p>
            </div>
          </div>
          {d.document_url && <Button size="xs" variant="outline" asChild><a href={d.document_url} target="_blank" rel="noreferrer">Download</a></Button>}
        </div>
      ))}
    </div>
  );

  const renderTraining = () => (
    <div>
      <SectionHeader title="Training & Learning" subtitle={`${training.length} trainings assigned`} />
      <div className="grid md:grid-cols-2 gap-3">
        {training.length === 0 && <div className="md:col-span-2"><Empty icon={GraduationCap} text="No trainings assigned yet" /></div>}
        {training.map((t: any) => (
          <Card key={t.id}><CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold">{t.training_name}</p>
                <p className="text-xs text-muted-foreground">{t.provider || '—'}</p>
              </div>
              <Badge variant={t.status === 'completed' ? 'default' : 'outline'}>{t.status}</Badge>
            </div>
            {typeof t.completion_percentage === 'number' && (
              <div className="mt-3"><Progress value={t.completion_percentage} /><p className="text-[10px] text-muted-foreground mt-1">{t.completion_percentage}% complete</p></div>
            )}
          </CardContent></Card>
        ))}
      </div>
    </div>
  );

  const renderPerformance = () => (
    <div>
      <SectionHeader title="Performance Management" subtitle="Goals, KPIs and reviews" />
      {renderList(performance, TrendingUp, 'No performance reviews yet', (p: any) => (
        <div className="flex justify-between items-center px-4 py-3 text-sm">
          <div>
            <p className="font-medium">{p.review_period || 'Review'}</p>
            <p className="text-xs text-muted-foreground">{p.review_date && format(parseISO(p.review_date), 'dd MMM yyyy')} • By {p.reviewer_name || '—'}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-lg">{p.overall_rating || '—'}</p>
            <p className="text-[10px] text-muted-foreground">Rating</p>
          </div>
        </div>
      ))}
    </div>
  );

  const renderDirectory = () => {
    const [q, setQ] = [(globalThis as any)._dirQ || '', (v: string) => ((globalThis as any)._dirQ = v)];
    return <DirectoryView directory={directory} />;
  };

  const renderProjects = () => (
    <div>
      <SectionHeader title="Project Workspace" subtitle="Assigned projects, tasks and milestones" />
      <Empty icon={FolderKanban} text="Visit the Projects module for full workspace" />
      <div className="text-center mt-3"><Button variant="outline" onClick={() => window.location.assign('/projects')}>Open Projects</Button></div>
    </div>
  );

  const renderTasks = () => (
    <div>
      <SectionHeader title="My Tasks" subtitle="All assigned tasks across modules" />
      <Empty icon={ListTodo} text="No pending tasks" />
      <div className="text-center mt-3"><Button variant="outline" onClick={() => window.location.assign('/tasks')}>Open Tasks</Button></div>
    </div>
  );

  const renderPayroll = () => (
    <div>
      <SectionHeader title="Payroll Portal" subtitle="Salary, payslips and tax details" />
      <div className="grid md:grid-cols-3 gap-3 mb-4">
        <StatCard icon={Wallet} label="Current CTC" value="—" tone="text-emerald-600" />
        <StatCard icon={Receipt} label="YTD Earnings" value="—" tone="text-blue-600" />
        <StatCard icon={FileText} label="Tax Filed" value="—" tone="text-amber-600" />
      </div>
      <Empty icon={Wallet} text="Payslips will appear here once payroll is processed" />
    </div>
  );

  const renderExpenses = () => (
    <div>
      <SectionHeader title="Expense Management" subtitle="Submit travel, food and project expenses"
        action={<Button size="sm"><Receipt className="w-3.5 h-3.5 mr-1.5" />Submit Expense</Button>} />
      <Empty icon={Receipt} text="No expenses submitted yet" />
    </div>
  );

  const renderCompany = () => (
    <div className="space-y-4">
      <SectionHeader title="Company Hub" subtitle="Announcements, events & celebrations" />
      <div className="grid md:grid-cols-3 gap-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Cake className="w-4 h-4 text-pink-600" />Today's Birthdays</CardTitle></CardHeader>
          <CardContent><Empty icon={Cake} text="No birthdays today" /></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Award className="w-4 h-4 text-amber-600" />Work Anniversaries</CardTitle></CardHeader>
          <CardContent><Empty icon={Award} text="No anniversaries today" /></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CalendarDays className="w-4 h-4 text-purple-600" />Upcoming Holidays</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {upcomingHolidays.length === 0 ? <Empty icon={CalendarDays} text="None" /> : upcomingHolidays.map((h: any) => (
              <div key={h.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                <span>{h.name}</span><span className="text-xs text-muted-foreground">{format(parseISO(h.holiday_date), 'dd MMM')}</span>
              </div>
            ))}
          </CardContent></Card>
      </div>
      <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Megaphone className="w-4 h-4" />Announcements</CardTitle></CardHeader>
        <CardContent><Empty icon={Megaphone} text="No announcements" /></CardContent></Card>
    </div>
  );

  const renderRewards = () => (
    <div>
      <SectionHeader title="Rewards & Recognition" subtitle="Celebrate achievements" />
      <div className="grid md:grid-cols-4 gap-3 mb-4">
        <StatCard icon={Trophy} label="Awards" value={0} tone="text-amber-600" />
        <StatCard icon={Award} label="Badges" value={0} tone="text-purple-600" />
        <StatCard icon={Gift} label="Points" value={0} tone="text-pink-600" />
        <StatCard icon={TrendingUp} label="Leaderboard" value="—" tone="text-emerald-600" />
      </div>
      <Empty icon={Trophy} text="No recognitions yet — keep up the great work!" />
    </div>
  );

  const renderHelpdesk = () => (
    <div>
      <SectionHeader title="Helpdesk & Support" subtitle="HR, IT, Admin & Facility requests" />
      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: Users2, label: 'HR Request', tone: 'text-cyan-600' },
          { icon: Ticket, label: 'IT Request', tone: 'text-blue-600' },
          { icon: ShieldCheck, label: 'Admin Request', tone: 'text-purple-600' },
          { icon: Building2, label: 'Facility Request', tone: 'text-amber-600' },
        ].map(c => (
          <Card key={c.label} className="cursor-pointer hover:border-primary/40 hover:shadow-md transition-all">
            <CardContent className="p-4 flex flex-col items-center text-center gap-2">
              <div className={cn('p-2.5 rounded-lg bg-muted', c.tone)}><c.icon className="w-5 h-5" /></div>
              <p className="font-medium text-sm">{c.label}</p>
              <Button size="xs" variant="outline">New Request</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderAssistant = () => (
    <div>
      <SectionHeader title="AI Employee Assistant" subtitle="Ask anything about leave, attendance, policies & more" />
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Ask: What is my leave balance? When is the next holiday?"
              value={aiInput} onChange={e => setAiInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && askAi()} />
            <Button onClick={askAi}><Send className="w-4 h-4" /></Button>
          </div>
          {aiAnswer && (
            <div className="p-3 rounded-lg bg-muted/60 border border-border/60 flex gap-3">
              <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-sm">{aiAnswer}</p>
            </div>
          )}
          <div className="flex gap-2 flex-wrap pt-2">
            {['What is my leave balance?', 'How many attendance days this month?', 'When is the next holiday?', 'How many assets do I have?'].map(s => (
              <Button key={s} size="xs" variant="outline" onClick={() => { setAiInput(s); setTimeout(askAi, 0); }}>{s}</Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // ============= Section Map =============
  const renderSection = () => {
    switch (active) {
      case 'dashboard': return renderDashboard();
      case 'profile': return renderProfile();
      case 'attendance': return renderAttendance();
      case 'leave': return renderLeave();
      case 'approvals': return renderApprovals();
      case 'tasks': return renderTasks();
      case 'visits': return renderVisits();
      case 'tickets': return renderTickets();
      case 'assets': return renderAssets();
      case 'documents': return renderDocuments();
      case 'payroll': return renderPayroll();
      case 'expenses': return renderExpenses();
      case 'projects': return renderProjects();
      case 'training': return renderTraining();
      case 'performance': return renderPerformance();
      case 'directory': return <DirectoryView directory={directory} />;
      case 'company': return renderCompany();
      case 'rewards': return renderRewards();
      case 'helpdesk': return renderHelpdesk();
      case 'assistant': return renderAssistant();
    }
  };

  const groups = useMemo(() => {
    const g: Record<string, typeof NAV> = {};
    NAV.forEach(n => { (g[n.group] = g[n.group] || []).push(n); });
    return g;
  }, []);

  // ============= Layout =============
  return (
    <MainLayout>
      <div className="flex gap-5">
        {/* Sidebar */}
        <aside className={cn(
          'shrink-0 transition-all',
          'lg:w-60 lg:block',
          navOpen ? 'fixed inset-0 z-40 bg-background/95 backdrop-blur w-full p-4' : 'hidden',
        )}>
          {navOpen && (
            <div className="flex justify-between items-center lg:hidden mb-3">
              <p className="font-semibold">Employee Portal</p>
              <Button size="icon" variant="ghost" onClick={() => setNavOpen(false)}><X className="w-4 h-4" /></Button>
            </div>
          )}
          <ScrollArea className="lg:h-[calc(100vh-8rem)]">
            <div className="space-y-4 pr-2">
              {Object.entries(groups).map(([group, items]) => (
                <div key={group}>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-1">{group}</p>
                  <div className="space-y-0.5">
                    {items.map(n => (
                      <button key={n.key}
                        onClick={() => { setActive(n.key); setNavOpen(false); }}
                        className={cn(
                          'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors text-left',
                          active === n.key
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}>
                        <n.icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{n.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </aside>

        {/* Mobile open button */}
        <Button
          size="icon" variant="outline"
          className="lg:hidden fixed bottom-20 right-4 z-30 shadow-lg rounded-full h-12 w-12"
          onClick={() => setNavOpen(true)}><Menu className="w-5 h-5" /></Button>

        {/* Main */}
        <main className="flex-1 min-w-0">{renderSection()}</main>
      </div>
    </MainLayout>
  );
};

// ============= Sub: Directory =============
const DirectoryView: React.FC<{ directory: any[] }> = ({ directory }) => {
  const [q, setQ] = useState('');
  const filtered = directory.filter((e: any) =>
    !q || `${e.full_name} ${e.designation} ${e.department} ${e.email}`.toLowerCase().includes(q.toLowerCase())
  );
  return (
    <div>
      <SectionHeader title="Organization Directory" subtitle={`${directory.length} active employees`} />
      <div className="relative mb-3">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search by name, designation, department..." className="pl-9" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((e: any) => (
          <Card key={e.id} className="hover:shadow-md transition-all">
            <CardContent className="p-4 flex gap-3 items-start">
              <Avatar className="h-10 w-10"><AvatarFallback className="bg-primary/10 text-primary text-xs">{initials(e.full_name)}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-semibold truncate">{e.full_name}</p>
                <p className="text-xs text-muted-foreground truncate">{e.designation || '—'}</p>
                <p className="text-[10px] text-muted-foreground truncate">{e.department || '—'}</p>
                {e.email && <p className="text-[10px] text-muted-foreground truncate mt-1">{e.email}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <div className="col-span-full"><Empty icon={Users2} text="No employees found" /></div>}
      </div>
    </div>
  );
};

export default EmployeePortal;
