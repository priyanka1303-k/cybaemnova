import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { format, differenceInYears } from 'date-fns';
import {
  CalendarDays, Plane, Laptop, TicketCheck, MapPin, Star,
  FileText, Download, User, Briefcase, Building2, GraduationCap,
  Users as UsersIcon, Award, BookOpen, TrendingUp, Wallet, ShieldCheck,
  Sparkles, Phone, Mail, Cake,
} from 'lucide-react';

const sb: any = supabase;

interface Props {
  employeeId: string | null;
  open: boolean;
  onClose: () => void;
}

const Row: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
  <div className="flex justify-between py-1.5 border-b last:border-0 text-sm gap-4">
    <span className="text-muted-foreground shrink-0">{label}</span>
    <span className="font-medium text-right break-words">{value || <span className="text-muted-foreground">—</span>}</span>
  </div>
);

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">{text}</CardContent></Card>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Card>
    <CardContent className="pt-4">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{title}</h4>
      {children}
    </CardContent>
  </Card>
);

const AddressBlock: React.FC<{ label: string; addr: any }> = ({ label, addr }) => (
  <Section title={label}>
    {addr && Object.keys(addr || {}).length ? (
      <>
        <Row label="Line 1" value={addr.line1} />
        <Row label="Line 2" value={addr.line2} />
        <Row label="Area" value={addr.area} />
        <Row label="City" value={addr.city} />
        <Row label="State" value={addr.state} />
        <Row label="Country" value={addr.country} />
        <Row label="Pincode" value={addr.pincode} />
      </>
    ) : <div className="text-sm text-muted-foreground">No address recorded</div>}
  </Section>
);

const safeQuery = async (table: string, employeeId: string, orderBy = 'created_at') => {
  try {
    const { data } = await sb.from(table).select('*').eq('employee_id', employeeId).order(orderBy, { ascending: false }).limit(100);
    return data || [];
  } catch { return []; }
};

const Employee360Profile: React.FC<Props> = ({ employeeId, open, onClose }) => {
  const [tab, setTab] = useState('overview');

  const { data: emp, isLoading } = useQuery({
    queryKey: ['hr_employee_360', employeeId],
    queryFn: async () => {
      if (!employeeId) return null;
      const { data, error } = await sb.from('hr_employees').select('*').eq('id', employeeId).single();
      if (error) throw error;
      return data;
    },
    enabled: !!employeeId,
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ['hr_attendance_emp', employeeId],
    queryFn: async () => {
      const { data } = await sb.from('hr_attendance').select('*').eq('employee_id', employeeId)
        .order('attendance_date', { ascending: false }).limit(60);
      return data || [];
    }, enabled: !!employeeId,
  });

  const { data: leaves = [] } = useQuery({
    queryKey: ['hr_leave_emp', employeeId],
    queryFn: async () => (await sb.from('hr_leave_requests').select('*').eq('employee_id', employeeId).order('created_at', { ascending: false }).limit(50)).data || [],
    enabled: !!employeeId,
  });

  const { data: leaveBalances = [] } = useQuery({
    queryKey: ['hr_leave_balances', employeeId],
    queryFn: async () => (await sb.from('hr_leave_balances').select('*, hr_leave_types(name)').eq('employee_id', employeeId)).data || [],
    enabled: !!employeeId,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['assets_emp', employeeId],
    queryFn: async () => (await sb.from('assets').select('id,name,asset_tag,status,asset_type,warranty_end,assigned_at').eq('assigned_to', employeeId).limit(100)).data || [],
    enabled: !!employeeId,
  });

  const { data: education = [] } = useQuery({ queryKey: ['edu', employeeId], queryFn: () => safeQuery('hr_employee_education', employeeId!), enabled: !!employeeId });
  const { data: experience = [] } = useQuery({ queryKey: ['exp', employeeId], queryFn: () => safeQuery('hr_employee_experience', employeeId!), enabled: !!employeeId });
  const { data: dependents = [] } = useQuery({ queryKey: ['dep', employeeId], queryFn: () => safeQuery('hr_employee_dependents', employeeId!), enabled: !!employeeId });
  const { data: skills = [] } = useQuery({ queryKey: ['skl', employeeId], queryFn: () => safeQuery('hr_employee_skills', employeeId!), enabled: !!employeeId });
  const { data: certifications = [] } = useQuery({ queryKey: ['crt', employeeId], queryFn: () => safeQuery('hr_employee_certifications', employeeId!), enabled: !!employeeId });
  const { data: documents = [] } = useQuery({ queryKey: ['docs', employeeId], queryFn: () => safeQuery('hr_employee_documents', employeeId!, 'uploaded_at'), enabled: !!employeeId });
  const { data: training = [] } = useQuery({ queryKey: ['trn', employeeId], queryFn: () => safeQuery('hr_employee_training', employeeId!), enabled: !!employeeId });
  const { data: performance = [] } = useQuery({ queryKey: ['prf', employeeId], queryFn: () => safeQuery('hr_employee_performance', employeeId!), enabled: !!employeeId });
  const { data: salary = [] } = useQuery({ queryKey: ['sal', employeeId], queryFn: () => safeQuery('hr_employee_salary', employeeId!, 'effective_date'), enabled: !!employeeId });
  const { data: lifecycle = [] } = useQuery({ queryKey: ['lif', employeeId], queryFn: () => safeQuery('hr_lifecycle_events', employeeId!), enabled: !!employeeId });

  // Cross-module: ITSM tickets, projects, visits, CRM (best-effort, gracefully empty)
  const { data: tickets = [] } = useQuery({
    queryKey: ['it_tickets_emp', employeeId, emp?.profile_id],
    queryFn: async () => {
      if (!emp?.profile_id) return [];
      try {
        const { data } = await sb.from('it_tickets').select('id,title,status,priority,created_at').eq('assigned_to', emp.profile_id).order('created_at', { ascending: false }).limit(30);
        return data || [];
      } catch { return []; }
    }, enabled: !!emp,
  });

  const { data: visits = [] } = useQuery({
    queryKey: ['visits_emp', employeeId, emp?.profile_id],
    queryFn: async () => {
      if (!emp?.profile_id) return [];
      try {
        const { data } = await sb.from('field_service_visits').select('id,visit_type,status,scheduled_date,location').eq('technician_id', emp.profile_id).order('scheduled_date', { ascending: false }).limit(30);
        return data || [];
      } catch { return []; }
    }, enabled: !!emp,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects_emp', employeeId, emp?.profile_id],
    queryFn: async () => {
      if (!emp?.profile_id) return [];
      try {
        const { data } = await sb.from('project_assignments').select('id,role,allocation_percent,projects(name,status)').eq('user_id', emp.profile_id).limit(50);
        return data || [];
      } catch { return []; }
    }, enabled: !!emp,
  });

  const { data: deals = [] } = useQuery({
    queryKey: ['deals_emp', employeeId, emp?.profile_id],
    queryFn: async () => {
      if (!emp?.profile_id) return [];
      try {
        const { data } = await sb.from('closures').select('id,title,amount,status,created_at').eq('assigned_to', emp.profile_id).order('created_at', { ascending: false }).limit(50);
        return data || [];
      } catch { return []; }
    }, enabled: !!emp,
  });

  const initials = useMemo(() => (emp?.full_name || '?').split(' ').map((s: string) => s[0]).slice(0, 2).join('').toUpperCase(), [emp]);
  const experienceYears = emp?.joining_date ? differenceInYears(new Date(), new Date(emp.joining_date)) : null;

  // Aggregate scores (lightweight, deterministic)
  const monthly = useMemo(() => {
    const present = attendance.filter((a: any) => a.status === 'present').length;
    const total = attendance.length || 1;
    const attendanceScore = Math.round((present / total) * 100);
    const totalHours = attendance.reduce((s: number, a: any) => s + Number(a.total_hours || 0), 0);
    return { attendanceScore, totalHours: totalHours.toFixed(1), present, total };
  }, [attendance]);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-5xl overflow-y-auto p-0">
        {isLoading || !emp ? (
          <div className="p-6 space-y-3"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>
        ) : (
          <>
            {/* Header */}
            <div className="border-b bg-gradient-to-br from-primary/5 via-background to-background p-6">
              <SheetHeader className="space-y-0">
                <SheetTitle className="sr-only">{emp.full_name} – Employee 360</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col md:flex-row gap-4 md:items-start">
                <Avatar className="h-20 w-20 ring-2 ring-background shadow">
                  <AvatarImage src={emp.photo_url || undefined} />
                  <AvatarFallback className="text-xl">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{emp.full_name}</h2>
                    {emp.employee_code && <Badge variant="outline">{emp.employee_code}</Badge>}
                    <Badge variant={emp.employment_status === 'active' ? 'default' : 'secondary'}>{emp.employment_status}</Badge>
                    {emp.lifecycle_stage && <Badge variant="secondary">{emp.lifecycle_stage}</Badge>}
                    {emp.zoho_employee_id && <Badge variant="secondary">Zoho linked</Badge>}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {emp.designation && <span><Briefcase className="inline h-3 w-3 mr-1" />{emp.designation}</span>}
                    {emp.department && <span><Building2 className="inline h-3 w-3 mr-1" />{emp.department}</span>}
                    {emp.branch && <span><MapPin className="inline h-3 w-3 mr-1" />{emp.branch}</span>}
                    {emp.official_email && <span><Mail className="inline h-3 w-3 mr-1" />{emp.official_email}</span>}
                    {emp.phone && <span><Phone className="inline h-3 w-3 mr-1" />{emp.phone}</span>}
                    {emp.joining_date && <span><Cake className="inline h-3 w-3 mr-1" />Joined {format(new Date(emp.joining_date), 'dd MMM yyyy')}{experienceYears !== null && ` · ${experienceYears}y`}</span>}
                  </div>
                </div>
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
                <Card><CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Attendance</div>
                  <div className="text-lg font-semibold">{monthly.attendanceScore}%</div>
                  <div className="text-[10px] text-muted-foreground">{monthly.present}/{monthly.total} days</div>
                </CardContent></Card>
                <Card><CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Hours Logged</div>
                  <div className="text-lg font-semibold">{monthly.totalHours}h</div>
                </CardContent></Card>
                <Card><CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Assets</div>
                  <div className="text-lg font-semibold">{assets.length}</div>
                </CardContent></Card>
                <Card><CardContent className="p-3">
                  <div className="text-xs text-muted-foreground">Open Tickets</div>
                  <div className="text-lg font-semibold">{tickets.filter((t: any) => t.status !== 'closed').length}</div>
                </CardContent></Card>
              </div>

              {/* Quick actions */}
              <div className="flex flex-wrap gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => setTab('attendance')}><CalendarDays className="h-3.5 w-3.5" />Attendance</Button>
                <Button size="sm" variant="outline" onClick={() => setTab('leave')}><Plane className="h-3.5 w-3.5" />Leave</Button>
                <Button size="sm" variant="outline" onClick={() => setTab('assets')}><Laptop className="h-3.5 w-3.5" />Assets</Button>
                <Button size="sm" variant="outline" onClick={() => setTab('itsm')}><TicketCheck className="h-3.5 w-3.5" />Tickets</Button>
                <Button size="sm" variant="outline" onClick={() => setTab('visits')}><MapPin className="h-3.5 w-3.5" />Visits</Button>
                <Button size="sm" variant="outline" onClick={() => setTab('performance')}><Star className="h-3.5 w-3.5" />Appraisal</Button>
                <Button size="sm" variant="outline" onClick={() => setTab('documents')}><FileText className="h-3.5 w-3.5" />Letters</Button>
                <Button size="sm" variant="outline" onClick={() => window.print()}><Download className="h-3.5 w-3.5" />Profile PDF</Button>
              </div>
            </div>

            {/* Tabs */}
            <div className="p-6">
              <Tabs value={tab} onValueChange={setTab}>
                <ScrollArea className="w-full">
                  <TabsList className="inline-flex h-auto flex-wrap">
                    <TabsTrigger value="overview"><User className="h-3.5 w-3.5 mr-1" />Overview</TabsTrigger>
                    <TabsTrigger value="personal">Personal</TabsTrigger>
                    <TabsTrigger value="address">Address</TabsTrigger>
                    <TabsTrigger value="employment">Employment</TabsTrigger>
                    <TabsTrigger value="org">Org</TabsTrigger>
                    <TabsTrigger value="attendance">Attendance</TabsTrigger>
                    <TabsTrigger value="leave">Leave</TabsTrigger>
                    <TabsTrigger value="visits">Visits</TabsTrigger>
                    <TabsTrigger value="itsm">ITSM</TabsTrigger>
                    <TabsTrigger value="crm">CRM</TabsTrigger>
                    <TabsTrigger value="projects">Projects</TabsTrigger>
                    <TabsTrigger value="assets">Assets</TabsTrigger>
                    <TabsTrigger value="documents">Documents</TabsTrigger>
                    <TabsTrigger value="education">Education</TabsTrigger>
                    <TabsTrigger value="experience">Experience</TabsTrigger>
                    <TabsTrigger value="dependents">Dependents</TabsTrigger>
                    <TabsTrigger value="skills">Skills</TabsTrigger>
                    <TabsTrigger value="training">Training</TabsTrigger>
                    <TabsTrigger value="performance">Performance</TabsTrigger>
                    <TabsTrigger value="payroll">Payroll</TabsTrigger>
                    <TabsTrigger value="approvals">Approvals</TabsTrigger>
                    <TabsTrigger value="ai"><Sparkles className="h-3.5 w-3.5 mr-1" />AI</TabsTrigger>
                  </TabsList>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>

                {/* OVERVIEW */}
                <TabsContent value="overview" className="space-y-3 mt-4">
                  <div className="grid md:grid-cols-2 gap-3">
                    <Section title="Identity">
                      <Row label="Employee ID" value={emp.id?.slice(0, 8)} />
                      <Row label="Employee Code" value={emp.employee_code} />
                      <Row label="Designation" value={emp.designation} />
                      <Row label="Department" value={emp.department} />
                      <Row label="Branch" value={emp.branch} />
                      <Row label="Reporting Manager" value={emp.reporting_manager} />
                    </Section>
                    <Section title="Contact">
                      <Row label="Work Email" value={emp.official_email} />
                      <Row label="Personal Email" value={emp.personal_email} />
                      <Row label="Work Mobile" value={emp.phone} />
                      <Row label="Personal Mobile" value={emp.personal_mobile} />
                      <Row label="Emergency" value={emp.emergency_contact_name && `${emp.emergency_contact_name} · ${emp.emergency_contact_phone || ''}`} />
                    </Section>
                  </div>
                  <Section title="Recent Lifecycle Events">
                    {lifecycle.length === 0 ? <div className="text-sm text-muted-foreground">No transitions recorded</div> :
                      lifecycle.slice(0, 5).map((l: any) => (
                        <div key={l.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{l.from_stage || '—'} → <strong>{l.to_stage}</strong></span>
                          <span className="text-muted-foreground">{format(new Date(l.created_at), 'dd MMM yyyy')}</span>
                        </div>
                      ))}
                  </Section>
                </TabsContent>

                {/* PERSONAL */}
                <TabsContent value="personal" className="mt-4">
                  <div className="grid md:grid-cols-2 gap-3">
                    <Section title="Name">
                      <Row label="First Name" value={emp.first_name} />
                      <Row label="Middle Name" value={emp.middle_name} />
                      <Row label="Last Name" value={emp.last_name} />
                      <Row label="Preferred Name" value={emp.preferred_name} />
                    </Section>
                    <Section title="Identity">
                      <Row label="Gender" value={emp.gender} />
                      <Row label="Date of Birth" value={emp.date_of_birth && format(new Date(emp.date_of_birth), 'dd MMM yyyy')} />
                      <Row label="Blood Group" value={emp.blood_group} />
                      <Row label="Nationality" value={emp.nationality} />
                      <Row label="Marital Status" value={emp.marital_status} />
                    </Section>
                    <Section title="IDs">
                      <Row label="Aadhaar" value={emp.aadhaar} />
                      <Row label="PAN" value={emp.pan} />
                      <Row label="Passport" value={emp.passport_number} />
                      <Row label="Driving License" value={emp.driving_license} />
                    </Section>
                    <Section title="Emergency Contact">
                      <Row label="Name" value={emp.emergency_contact_name} />
                      <Row label="Relation" value={emp.emergency_contact_relation} />
                      <Row label="Phone" value={emp.emergency_contact_phone} />
                    </Section>
                  </div>
                </TabsContent>

                {/* ADDRESS */}
                <TabsContent value="address" className="mt-4">
                  <div className="grid md:grid-cols-3 gap-3">
                    <AddressBlock label="Permanent Address" addr={emp.permanent_address} />
                    <AddressBlock label="Current Address" addr={emp.current_address} />
                    <AddressBlock label="Office Address" addr={emp.office_address} />
                  </div>
                </TabsContent>

                {/* EMPLOYMENT */}
                <TabsContent value="employment" className="mt-4">
                  <div className="grid md:grid-cols-2 gap-3">
                    <Section title="Tenure">
                      <Row label="Employee Code" value={emp.employee_code} />
                      <Row label="Joining Date" value={emp.joining_date && format(new Date(emp.joining_date), 'dd MMM yyyy')} />
                      <Row label="Confirmation Date" value={emp.confirmation_date && format(new Date(emp.confirmation_date), 'dd MMM yyyy')} />
                      <Row label="Probation End" value={emp.probation_end_date && format(new Date(emp.probation_end_date), 'dd MMM yyyy')} />
                      <Row label="Lifecycle Stage" value={emp.lifecycle_stage} />
                    </Section>
                    <Section title="Classification">
                      <Row label="Employee Type" value={emp.employee_type} />
                      <Row label="Employment Category" value={emp.employment_category} />
                      <Row label="Work Mode" value={emp.work_mode} />
                      <Row label="Grade" value={emp.grade} />
                      <Row label="Cost Center" value={emp.cost_center} />
                    </Section>
                    <Section title="Placement">
                      <Row label="Branch" value={emp.branch} />
                      <Row label="Department" value={emp.department} />
                      <Row label="Team" value={emp.team} />
                      <Row label="Designation" value={emp.designation} />
                    </Section>
                    <Section title="Reporting">
                      <Row label="Reporting Manager" value={emp.reporting_manager} />
                      <Row label="Secondary Manager" value={emp.secondary_manager_id} />
                    </Section>
                  </div>
                </TabsContent>

                {/* ORG */}
                <TabsContent value="org" className="mt-4">
                  <Section title="Reporting Chain">
                    <div className="space-y-2 text-sm">
                      <div className="p-2 rounded border bg-muted/30">Business Unit Head</div>
                      <div className="pl-4">↓</div>
                      <div className="p-2 rounded border bg-muted/30">Department Head</div>
                      <div className="pl-4">↓</div>
                      <div className="p-2 rounded border bg-muted/30">{emp.reporting_manager || 'Reporting Manager'}</div>
                      <div className="pl-4">↓</div>
                      <div className="p-2 rounded border bg-primary/10 font-semibold">{emp.full_name} (you)</div>
                    </div>
                  </Section>
                </TabsContent>

                {/* ATTENDANCE */}
                <TabsContent value="attendance" className="mt-4">
                  {attendance.length === 0 ? <Empty text="No attendance records" /> : (
                    <Card><CardContent className="pt-4 space-y-1">
                      {attendance.map((a: any) => (
                        <div key={a.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{a.attendance_date}</span>
                          <span className="text-muted-foreground">{a.status} · {a.check_in || '—'} → {a.check_out || '—'} {a.total_hours ? `· ${a.total_hours}h` : ''}</span>
                        </div>
                      ))}
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* LEAVE */}
                <TabsContent value="leave" className="mt-4 space-y-3">
                  <Section title="Leave Balances">
                    {leaveBalances.length === 0 ? <div className="text-sm text-muted-foreground">No balance configured</div> :
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {leaveBalances.map((b: any) => (
                          <div key={b.id} className="p-2 rounded border">
                            <div className="text-xs text-muted-foreground">{b.hr_leave_types?.name || 'Leave'}</div>
                            <div className="text-lg font-semibold">{b.available ?? b.balance ?? 0}</div>
                          </div>
                        ))}
                      </div>}
                  </Section>
                  <Section title="Leave History">
                    {leaves.length === 0 ? <div className="text-sm text-muted-foreground">No requests</div> :
                      leaves.map((l: any) => (
                        <div key={l.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{l.from_date} → {l.to_date} ({l.total_days}d)</span>
                          <Badge variant="outline">{l.status}</Badge>
                        </div>
                      ))}
                  </Section>
                </TabsContent>

                {/* VISITS */}
                <TabsContent value="visits" className="mt-4">
                  {visits.length === 0 ? <Empty text="No visits recorded" /> : (
                    <Card><CardContent className="pt-4 space-y-1">
                      {visits.map((v: any) => (
                        <div key={v.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{v.scheduled_date} · {v.visit_type} · {v.location}</span>
                          <Badge variant="outline">{v.status}</Badge>
                        </div>
                      ))}
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* ITSM */}
                <TabsContent value="itsm" className="mt-4 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <Card><CardContent className="p-3"><div className="text-xs text-muted-foreground">Assigned</div><div className="text-lg font-semibold">{tickets.length}</div></CardContent></Card>
                    <Card><CardContent className="p-3"><div className="text-xs text-muted-foreground">Open</div><div className="text-lg font-semibold">{tickets.filter((t: any) => t.status !== 'closed' && t.status !== 'resolved').length}</div></CardContent></Card>
                    <Card><CardContent className="p-3"><div className="text-xs text-muted-foreground">Closed</div><div className="text-lg font-semibold">{tickets.filter((t: any) => t.status === 'closed' || t.status === 'resolved').length}</div></CardContent></Card>
                  </div>
                  {tickets.length === 0 ? <Empty text="No tickets assigned" /> :
                    <Card><CardContent className="pt-4 space-y-1">
                      {tickets.map((t: any) => (
                        <div key={t.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span className="truncate">{t.title}</span>
                          <span className="flex gap-2"><Badge variant="outline">{t.priority}</Badge><Badge>{t.status}</Badge></span>
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* CRM */}
                <TabsContent value="crm" className="mt-4">
                  {deals.length === 0 ? <Empty text="No CRM activity" /> : (
                    <Card><CardContent className="pt-4 space-y-1">
                      {deals.map((d: any) => (
                        <div key={d.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span className="truncate">{d.title}</span>
                          <span className="flex gap-2"><span className="text-muted-foreground">₹{Number(d.amount || 0).toLocaleString()}</span><Badge>{d.status}</Badge></span>
                        </div>
                      ))}
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* PROJECTS */}
                <TabsContent value="projects" className="mt-4">
                  {projects.length === 0 ? <Empty text="No project assignments" /> : (
                    <Card><CardContent className="pt-4 space-y-1">
                      {projects.map((p: any) => (
                        <div key={p.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{p.projects?.name || 'Project'} · <span className="text-muted-foreground">{p.role}</span></span>
                          <span className="flex gap-2"><Badge variant="outline">{p.allocation_percent}%</Badge><Badge>{p.projects?.status}</Badge></span>
                        </div>
                      ))}
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* ASSETS */}
                <TabsContent value="assets" className="mt-4">
                  {assets.length === 0 ? <Empty text="No assigned assets" /> : (
                    <Card><CardContent className="pt-4 space-y-1">
                      {assets.map((a: any) => (
                        <div key={a.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{a.name} {a.asset_tag && <span className="text-muted-foreground">· {a.asset_tag}</span>} {a.asset_type && <Badge variant="outline" className="ml-2">{a.asset_type}</Badge>}</span>
                          <span className="flex gap-2"><Badge>{a.status}</Badge></span>
                        </div>
                      ))}
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* DOCUMENTS */}
                <TabsContent value="documents" className="mt-4">
                  {documents.length === 0 ? <Empty text="No documents uploaded" /> : (
                    <Card><CardContent className="pt-4 space-y-1">
                      {documents.map((d: any) => (
                        <div key={d.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span>{d.document_name || d.document_type} <Badge variant="outline" className="ml-2">{d.document_category}</Badge></span>
                          {d.document_url && <a href={d.document_url} target="_blank" rel="noreferrer" className="text-primary text-xs">View</a>}
                        </div>
                      ))}
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* EDUCATION */}
                <TabsContent value="education" className="mt-4">
                  {education.length === 0 ? <Empty text="No education records" /> :
                    <Card><CardContent className="pt-4 space-y-2">
                      {education.map((e: any) => (
                        <div key={e.id} className="text-sm border-b last:border-0 py-2">
                          <div className="font-medium flex items-center gap-2"><GraduationCap className="h-3.5 w-3.5" />{e.degree} {e.specialization && `· ${e.specialization}`}</div>
                          <div className="text-muted-foreground text-xs">{e.institution} · {e.passing_year} · {e.grade}</div>
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* EXPERIENCE */}
                <TabsContent value="experience" className="mt-4">
                  {experience.length === 0 ? <Empty text="No prior experience recorded" /> :
                    <Card><CardContent className="pt-4 space-y-2">
                      {experience.map((x: any) => (
                        <div key={x.id} className="text-sm border-b last:border-0 py-2">
                          <div className="font-medium">{x.designation} @ {x.company}</div>
                          <div className="text-muted-foreground text-xs">{x.start_date} → {x.end_date || 'Present'} · {x.duration_months}mo</div>
                          {x.skills_used && <div className="text-xs mt-1">{x.skills_used}</div>}
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* DEPENDENTS */}
                <TabsContent value="dependents" className="mt-4">
                  {dependents.length === 0 ? <Empty text="No dependents listed" /> :
                    <Card><CardContent className="pt-4 space-y-1">
                      {dependents.map((d: any) => (
                        <div key={d.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span><UsersIcon className="inline h-3.5 w-3.5 mr-1" />{d.name} <span className="text-muted-foreground">· {d.relation}</span></span>
                          <span className="text-muted-foreground">{d.contact_number}</span>
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* SKILLS & CERTIFICATIONS */}
                <TabsContent value="skills" className="mt-4 space-y-3">
                  <Section title="Skills">
                    {skills.length === 0 ? <div className="text-sm text-muted-foreground">No skills</div> :
                      <div className="flex flex-wrap gap-2">
                        {skills.map((s: any) => (
                          <Badge key={s.id} variant="secondary">{s.skill_name} {s.proficiency && `· ${s.proficiency}`}</Badge>
                        ))}
                      </div>}
                  </Section>
                  <Section title="Certifications">
                    {certifications.length === 0 ? <div className="text-sm text-muted-foreground">No certifications</div> :
                      certifications.map((c: any) => (
                        <div key={c.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span><Award className="inline h-3.5 w-3.5 mr-1" />{c.certificate_name} <span className="text-muted-foreground">· {c.issuing_authority}</span></span>
                          <span className="text-muted-foreground">{c.expiry_date ? `expires ${c.expiry_date}` : ''}</span>
                        </div>
                      ))}
                  </Section>
                </TabsContent>

                {/* TRAINING */}
                <TabsContent value="training" className="mt-4">
                  {training.length === 0 ? <Empty text="No trainings attended" /> :
                    <Card><CardContent className="pt-4 space-y-1">
                      {training.map((t: any) => (
                        <div key={t.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                          <span><BookOpen className="inline h-3.5 w-3.5 mr-1" />{t.training_name} <span className="text-muted-foreground">· {t.training_date}</span></span>
                          <span className="flex gap-2"><Badge variant="outline">{t.duration_hours || 0}h</Badge><Badge>{t.status}</Badge></span>
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* PERFORMANCE */}
                <TabsContent value="performance" className="mt-4">
                  {performance.length === 0 ? <Empty text="No appraisal history" /> :
                    <Card><CardContent className="pt-4 space-y-2">
                      {performance.map((p: any) => (
                        <div key={p.id} className="text-sm border-b last:border-0 py-2">
                          <div className="font-medium flex items-center justify-between">
                            <span><TrendingUp className="inline h-3.5 w-3.5 mr-1" />{p.review_period} · {p.review_date}</span>
                            <span className="flex gap-2"><Badge variant="outline">KPI {p.kpi_score}</Badge><Badge>{p.rating}</Badge></span>
                          </div>
                          {p.achievements && <div className="text-muted-foreground text-xs mt-1">{p.achievements}</div>}
                          {p.manager_feedback && <div className="text-xs mt-1 italic">"{p.manager_feedback}"</div>}
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* PAYROLL */}
                <TabsContent value="payroll" className="mt-4">
                  {salary.length === 0 ? <Empty text="No salary structure" /> :
                    <Card><CardContent className="pt-4">
                      {salary.map((s: any) => (
                        <div key={s.id} className="border-b last:border-0 py-2 text-sm">
                          <div className="flex justify-between font-medium"><span><Wallet className="inline h-3.5 w-3.5 mr-1" />Effective {s.effective_date}</span><span>CTC ₹{Number(s.ctc || 0).toLocaleString()}</span></div>
                          <div className="grid grid-cols-4 gap-2 mt-2 text-xs">
                            <div><div className="text-muted-foreground">Basic</div><div>₹{Number(s.basic || 0).toLocaleString()}</div></div>
                            <div><div className="text-muted-foreground">HRA</div><div>₹{Number(s.hra || 0).toLocaleString()}</div></div>
                            <div><div className="text-muted-foreground">Allowances</div><div>₹{Number(s.allowances || 0).toLocaleString()}</div></div>
                            <div><div className="text-muted-foreground">Net Pay</div><div>₹{Number(s.net_pay || 0).toLocaleString()}</div></div>
                          </div>
                        </div>
                      ))}
                    </CardContent></Card>}
                </TabsContent>

                {/* APPROVALS */}
                <TabsContent value="approvals" className="mt-4">
                  <Section title="Pending Approvals">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Leave</div>
                        <div className="text-lg font-semibold">{leaves.filter((l: any) => l.status === 'pending').length}</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Expense</div>
                        <div className="text-lg font-semibold">0</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Asset Requests</div>
                        <div className="text-lg font-semibold">0</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Purchase</div>
                        <div className="text-lg font-semibold">0</div>
                      </div>
                    </div>
                  </Section>
                </TabsContent>

                {/* AI */}
                <TabsContent value="ai" className="mt-4 space-y-3">
                  <Section title="AI Employee Insights">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground flex items-center gap-1"><ShieldCheck className="h-3 w-3" />Attendance Score</div>
                        <div className="text-2xl font-semibold">{monthly.attendanceScore}</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Productivity Score</div>
                        <div className="text-2xl font-semibold">{Math.min(100, Math.round(Number(monthly.totalHours) / 1.6))}</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Engagement</div>
                        <div className="text-2xl font-semibold">{Math.max(40, 100 - leaves.filter((l: any) => l.status === 'approved').length * 5)}</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Attrition Risk</div>
                        <div className="text-2xl font-semibold">{emp.lifecycle_stage === 'notice_period' ? 'High' : 'Low'}</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Skill Coverage</div>
                        <div className="text-2xl font-semibold">{skills.length}</div>
                      </div>
                      <div className="p-3 rounded border">
                        <div className="text-xs text-muted-foreground">Trainings Done</div>
                        <div className="text-2xl font-semibold">{training.length}</div>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground mt-3">
                      Use the AI Analytics hub to generate deep workforce insights powered by Gemini across this employee's data.
                    </div>
                  </Section>
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default Employee360Profile;
