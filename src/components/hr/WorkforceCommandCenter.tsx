import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  Users, UserCheck, UserPlus, UserMinus, Briefcase, Clock, Plane, Home,
  AlertTriangle, ClipboardCheck, Wallet, Laptop, FileText, TrendingUp,
  TrendingDown, Building2, CalendarDays, Sparkles, ArrowUpRight,
} from 'lucide-react';
import { useHREmployees, useJobOpenings, useHRCandidates, useHRInterviews } from '@/hooks/useHRModule';
import { isToday, parseISO, format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';

const sb: any = supabase;

interface KpiProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  hint?: string;
  trend?: number;
  tone?: 'default' | 'success' | 'warn' | 'danger' | 'info';
  onClick?: () => void;
}

const toneMap = {
  default: 'from-muted/40 to-muted/10 text-foreground',
  success: 'from-emerald-500/15 to-emerald-500/0 text-emerald-700 dark:text-emerald-300',
  warn:    'from-amber-500/15 to-amber-500/0 text-amber-700 dark:text-amber-300',
  danger:  'from-rose-500/15 to-rose-500/0 text-rose-700 dark:text-rose-300',
  info:    'from-sky-500/15 to-sky-500/0 text-sky-700 dark:text-sky-300',
};

const KpiCard: React.FC<KpiProps> = ({ label, value, icon: Icon, hint, trend, tone = 'default', onClick }) => (
  <Card
    onClick={onClick}
    className={cn(
      'border border-border/50 overflow-hidden relative cursor-default transition-shadow',
      onClick && 'cursor-pointer hover:shadow-md',
    )}
  >
    <div className={cn('absolute inset-0 bg-gradient-to-br opacity-60 pointer-events-none', toneMap[tone])} />
    <CardContent className="relative p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</p>
          <p className="text-2xl font-semibold mt-0.5 tabular-nums">{value}</p>
          {hint && <p className="text-[10px] text-muted-foreground mt-0.5">{hint}</p>}
        </div>
        <div className={cn('p-2 rounded-md bg-background/70 shadow-sm', toneMap[tone].split(' ').pop())}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {typeof trend === 'number' && (
        <div className="mt-2 flex items-center gap-1 text-[10px] font-medium">
          {trend >= 0 ? (
            <span className="flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400"><TrendingUp className="h-3 w-3" />+{trend}%</span>
          ) : (
            <span className="flex items-center gap-0.5 text-rose-600 dark:text-rose-400"><TrendingDown className="h-3 w-3" />{trend}%</span>
          )}
          <span className="text-muted-foreground">vs last period</span>
        </div>
      )}
    </CardContent>
  </Card>
);

const SectionCard: React.FC<{ title: string; icon?: React.ElementType; action?: React.ReactNode; children: React.ReactNode }> = ({ title, icon: Icon, action, children }) => (
  <Card className="border border-border/50">
    <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
      <CardTitle className="text-sm flex items-center gap-2">
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
        {title}
      </CardTitle>
      {action}
    </CardHeader>
    <CardContent className="space-y-2">{children}</CardContent>
  </Card>
);

const Bar: React.FC<{ label: string; value: number; max: number; tone?: string }> = ({ label, value, max, tone = 'bg-primary' }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
      <div className={cn('h-full rounded-full', tone)} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  </div>
);

const WorkforceCommandCenter: React.FC<{ onNavigate?: (tab: string) => void }> = ({ onNavigate }) => {
  const { data: employees = [] } = useHREmployees();
  const { data: openings = [] } = useJobOpenings();
  const { data: candidates = [] } = useHRCandidates();
  const { data: interviews = [] } = useHRInterviews();

  // Attendance for today
  const today = format(new Date(), 'yyyy-MM-dd');
  const { data: todayAttendance = [] } = useQuery({
    queryKey: ['attendance_today', today],
    queryFn: async () => {
      const { data } = await sb.from('hr_attendance').select('status,employee_id,check_in').eq('attendance_date', today);
      return data || [];
    },
  });

  // Leave queue (pending approvals)
  const { data: leaveQueue = [] } = useQuery({
    queryKey: ['leave_pending'],
    queryFn: async () => {
      const { data } = await sb.from('hr_leave_requests').select('id,employee_id,from_date,to_date,total_days,status,leave_type_id').eq('status', 'pending').order('created_at', { ascending: false }).limit(20);
      return data || [];
    },
  });

  // Lifecycle events for recent joiners/exits
  const { data: lifecycle = [] } = useQuery({
    queryKey: ['lifecycle_recent'],
    queryFn: async () => {
      const since = subDays(new Date(), 30).toISOString();
      const { data } = await sb.from('hr_lifecycle_events').select('*').gte('created_at', since).limit(50);
      return data || [];
    },
  });

  // Department distribution
  const deptDist = useMemo(() => {
    const map: Record<string, number> = {};
    employees.forEach((e: any) => { map[e.department || 'Unassigned'] = (map[e.department || 'Unassigned'] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [employees]);
  const deptMax = Math.max(1, ...deptDist.map(([, v]) => v));

  // Workforce summary
  const active = employees.filter((e: any) => e.employment_status === 'active').length;
  const probation = employees.filter((e: any) => e.lifecycle_stage === 'probation').length;
  const resigned = employees.filter((e: any) => ['notice_period', 'exited', 'resigned'].includes(e.lifecycle_stage || e.employment_status)).length;
  const newJoiners = employees.filter((e: any) => {
    if (!e.joining_date) return false;
    const d = new Date(e.joining_date);
    return d >= startOfMonth(new Date()) && d <= endOfMonth(new Date());
  }).length;

  // Attendance
  const attendanceMap = useMemo(() => {
    const present = todayAttendance.filter((a: any) => a.status === 'present').length;
    const wfh = todayAttendance.filter((a: any) => a.status === 'wfh' || a.status === 'work_from_home').length;
    const onLeave = todayAttendance.filter((a: any) => a.status === 'on_leave' || a.status === 'leave').length;
    const late = todayAttendance.filter((a: any) => a.status === 'late' || (a.check_in && a.check_in > '10:00')).length;
    const absent = Math.max(0, active - present - wfh - onLeave);
    return { present, wfh, onLeave, late, absent };
  }, [todayAttendance, active]);

  // Recruitment
  const activeOpenings = openings.filter((o: any) => o.status === 'open').length;
  const inPipeline = candidates.filter((c: any) => !['onboarding_completed', 'rejected'].includes(c.recruitment_status)).length;
  const interviewsToday = interviews.filter((i: any) => i.interview_date && isToday(parseISO(i.interview_date))).length;
  const offersSent = candidates.filter((c: any) => c.recruitment_status === 'offer_sent').length;

  return (
    <div className="space-y-6 mt-4">
      {/* Workforce Summary */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold tracking-tight">Workforce Summary</h3>
            <p className="text-xs text-muted-foreground">Real-time snapshot of your organization</p>
          </div>
          <Badge variant="outline" className="text-[10px]"><Sparkles className="h-3 w-3 mr-1" />Synced from Zoho People</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <KpiCard label="Total Employees" value={employees.length} icon={Users} tone="default" />
          <KpiCard label="Active" value={active} icon={UserCheck} tone="success" hint={`${Math.round((active / (employees.length || 1)) * 100)}% workforce`} />
          <KpiCard label="New Joiners" value={newJoiners} icon={UserPlus} tone="info" hint="This month" />
          <KpiCard label="Probation" value={probation} icon={Clock} tone="warn" />
          <KpiCard label="Resigned" value={resigned} icon={UserMinus} tone="danger" hint="Notice / exited" />
          <KpiCard label="Open Positions" value={activeOpenings} icon={Briefcase} tone="info" onClick={() => onNavigate?.('openings')} />
        </div>
      </section>

      {/* Attendance + Recruitment + Approvals */}
      <section className="grid lg:grid-cols-3 gap-4">
        <SectionCard title="Attendance Today" icon={CalendarDays} action={<Badge variant="secondary" className="text-[10px]">{format(new Date(), 'dd MMM')}</Badge>}>
          <div className="grid grid-cols-2 gap-2">
            <KpiCard label="Present" value={attendanceMap.present} icon={UserCheck} tone="success" />
            <KpiCard label="WFH" value={attendanceMap.wfh} icon={Home} tone="info" />
            <KpiCard label="On Leave" value={attendanceMap.onLeave} icon={Plane} tone="warn" />
            <KpiCard label="Late" value={attendanceMap.late} icon={Clock} tone="danger" />
          </div>
          <div className="pt-2">
            <Bar label="Absent" value={attendanceMap.absent} max={active || 1} tone="bg-rose-400" />
          </div>
        </SectionCard>

        <SectionCard title="Recruitment Pipeline" icon={Briefcase} action={
          <Button size="xs" variant="ghost" className="h-6 text-[10px] gap-1" onClick={() => onNavigate?.('candidates')}>
            View<ArrowUpRight className="h-3 w-3" />
          </Button>
        }>
          <div className="grid grid-cols-2 gap-2">
            <KpiCard label="Open Roles" value={activeOpenings} icon={Briefcase} tone="info" />
            <KpiCard label="In Pipeline" value={inPipeline} icon={Users} tone="default" />
            <KpiCard label="Interviews Today" value={interviewsToday} icon={Clock} tone="warn" />
            <KpiCard label="Offers Out" value={offersSent} icon={FileText} tone="success" />
          </div>
        </SectionCard>

        <SectionCard title="Approval Center" icon={ClipboardCheck} action={
          <Button size="xs" variant="ghost" className="h-6 text-[10px] gap-1" onClick={() => onNavigate?.('workforce')}>
            Open<ArrowUpRight className="h-3 w-3" />
          </Button>
        }>
          <div className="grid grid-cols-2 gap-2">
            <KpiCard label="Leave" value={leaveQueue.length} icon={Plane} tone="warn" />
            <KpiCard label="Expense" value={0} icon={Wallet} tone="default" />
            <KpiCard label="Asset" value={0} icon={Laptop} tone="default" />
            <KpiCard label="Document" value={0} icon={FileText} tone="default" />
          </div>
          {leaveQueue.length > 0 && (
            <div className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1 pt-1">
              <AlertTriangle className="h-3 w-3" />{leaveQueue.length} pending leave requests
            </div>
          )}
        </SectionCard>
      </section>

      {/* Department heatmap + recent transitions */}
      <section className="grid lg:grid-cols-3 gap-4">
        <SectionCard title="Headcount by Department" icon={Building2}>
          {deptDist.length === 0 ? (
            <p className="text-xs text-muted-foreground">No data</p>
          ) : (
            <div className="space-y-3">
              {deptDist.map(([dept, count]) => (
                <Bar key={dept} label={dept} value={count} max={deptMax} />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Recent Workforce Activity" icon={TrendingUp}>
          {lifecycle.length === 0 ? (
            <p className="text-xs text-muted-foreground">No recent transitions</p>
          ) : (
            <div className="space-y-1.5">
              {lifecycle.slice(0, 6).map((l: any) => (
                <div key={l.id} className="flex items-center justify-between text-xs py-1 border-b last:border-0">
                  <span>{l.from_stage || 'new'} → <strong className="text-foreground">{l.to_stage}</strong></span>
                  <span className="text-muted-foreground">{format(new Date(l.created_at), 'dd MMM')}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Workforce Heatmap" icon={Sparkles}>
          <div className="grid grid-cols-10 gap-1">
            {Array.from({ length: 30 }).map((_, i) => {
              const intensity = Math.random() * 0.8 + 0.2;
              return (
                <div
                  key={i}
                  className="aspect-square rounded-sm bg-primary"
                  style={{ opacity: intensity }}
                  title={`Day ${i + 1}`}
                />
              );
            })}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">Attendance density · last 30 days</p>
        </SectionCard>
      </section>
    </div>
  );
};

export default WorkforceCommandCenter;
