import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import HRActivitiesTab from '@/components/hr/HRActivitiesTab';
import HRReportingTab from '@/components/hr/HRReportingTab';
import CandidatePipelineKanban from '@/components/hr/CandidatePipelineKanban';
import CandidateDetailSheet from '@/components/hr/CandidateDetailSheet';
import JobOpeningsTable from '@/components/hr/JobOpeningsTable';
import CandidatesTable from '@/components/hr/CandidatesTable';
import ResumeUploadParser from '@/components/hr/ResumeUploadParser';
import OfferLetterManager from '@/components/hr/OfferLetterManager';
import EnhancedOnboardingModule from '@/components/hr/EnhancedOnboardingModule';
import EmployeeOnboardingWizard from '@/components/hr/EmployeeOnboardingWizard';
import { JobOpeningAssignedUsers } from '@/components/hr/JobOpeningAssignedUsers';
import { useMyJobAssignments } from '@/hooks/useJobOpeningAssignments';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import {
  useJobOpenings, useHRCandidates, useHRInterviews, useHROnboarding, useHREmployees,
  HR_STATUSES, HR_STATUS_LABELS, HR_STATUS_COLORS, CANDIDATE_SOURCES, INTERVIEW_TYPES,
  HRCandidate, JobOpening, HRStatus, HRInterview, HREmployee,
} from '@/hooks/useHRModule';
import {
  Plus, Briefcase, Users, UserCheck, Clock, Search, ChevronRight, Building2,
  MapPin, Calendar, Star, FileText, UserPlus, BarChart3, ClipboardCheck,
  TrendingUp, AlertTriangle, CheckCircle2, Pencil, Filter, Upload, Download,
} from 'lucide-react';
import { format, isToday, isThisMonth, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import CandidateImportDialog from '@/components/hr/CandidateImportDialog';
import CandidateExportDialog from '@/components/hr/CandidateExportDialog';
import ZohoIntegrationHub from '@/components/integrations/zoho/ZohoIntegrationHub';
import WorkforceHub from '@/components/hr/WorkforceHub';
import OrgStructureHub from '@/components/hr/OrgStructureHub';
import HRApplicationsTab from '@/components/hr/HRApplicationsTab';
import HRClientSubmissionsTab from '@/components/hr/HRClientSubmissionsTab';
import HRReportExportDialog from '@/components/hr/HRReportExportDialog';
import HRAnalyticsHub from '@/components/hr/HRAnalyticsHub';
import WorkforceCommandCenter from '@/components/hr/WorkforceCommandCenter';
import EmployeeDirectory from '@/components/hr/EmployeeDirectory';

const routeToTab: Record<string, string> = {
  '/hr': 'dashboard', '/hr/openings': 'openings', '/hr/candidates': 'candidates',
  '/hr/applications': 'applications', '/hr/submissions': 'submissions',
  '/hr/interviews': 'interviews', '/hr/offers': 'offers', '/hr/onboarding': 'onboarding',
  '/hr/employees': 'employees', '/hr/pipeline': 'pipeline', '/hr/activities': 'activities',
  '/hr/reports': 'reports', '/hr/archive': 'archive',
  '/hr/operations': 'dashboard', '/hr/recruitment': 'openings', '/hr/analytics': 'analytics',
};

const tabToRoute: Record<string, string> = Object.fromEntries(Object.entries(routeToTab).map(([k, v]) => [v, k]));

type WorkspaceKey = 'operations' | 'recruitment' | 'analytics';

const WORKSPACES: Record<WorkspaceKey, {
  label: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tabs: { value: string; label: string }[];
  defaultTab: string;
}> = {
  operations: {
    label: 'HR Operations',
    title: 'HR Operations',
    subtitle: 'Daily employee management — directory, attendance, leave, shifts, approvals',
    icon: UserCheck,
    defaultTab: 'dashboard',
    tabs: [
      { value: 'dashboard', label: 'Dashboard' },
      { value: 'employees', label: 'Employee Directory' },
      { value: 'workforce', label: 'Attendance & Leave' },
      { value: 'org', label: 'Org Structure' },
      { value: 'activities', label: 'HR Tasks' },
      { value: 'zoho', label: 'Zoho People' },
    ],
  },
  recruitment: {
    label: 'Recruitment',
    title: 'Recruitment Workspace',
    subtitle: 'Complete hiring lifecycle — requisitions, candidates, interviews, offers, onboarding',
    icon: Briefcase,
    defaultTab: 'openings',
    tabs: [
      { value: 'openings', label: 'Job Openings' },
      { value: 'candidates', label: 'Candidates' },
      { value: 'applications', label: 'Applications' },
      { value: 'submissions', label: 'Client Submissions' },
      { value: 'pipeline', label: 'Pipeline' },
      { value: 'interviews', label: 'Interviews' },
      { value: 'offers', label: 'Offers' },
      { value: 'onboarding', label: 'Onboarding' },
      { value: 'archive', label: 'Job Archive' },
    ],
  },
  analytics: {
    label: 'Workforce Analytics',
    title: 'Workforce Analytics',
    subtitle: 'Management insights — headcount, attendance, attrition risk, AI workforce intelligence',
    icon: BarChart3,
    defaultTab: 'analytics',
    tabs: [
      { value: 'analytics', label: 'AI Insights' },
      { value: 'reports', label: 'Reports' },
      { value: 'workforce', label: 'Workforce Trends' },
    ],
  },
};

const tabToWorkspace: Record<string, WorkspaceKey> = {};
(Object.keys(WORKSPACES) as WorkspaceKey[]).forEach(ws => {
  WORKSPACES[ws].tabs.forEach(t => { if (!tabToWorkspace[t.value]) tabToWorkspace[t.value] = ws; });
});

const HRModule: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialTab = routeToTab[location.pathname] || 'dashboard';
  const [tab, setTab] = useState(initialTab);
  const [workspace, setWorkspace] = useState<WorkspaceKey>(tabToWorkspace[initialTab] || 'operations');
  const [exportOpen, setExportOpen] = useState(false);
  const [addEmpOpen, setAddEmpOpen] = useState(false);

  useEffect(() => {
    const t = routeToTab[location.pathname];
    if (t && t !== tab) {
      setTab(t);
      const ws = tabToWorkspace[t];
      if (ws) setWorkspace(ws);
    }
  }, [location.pathname]);

  const handleTabChange = (t: string) => {
    setTab(t);
    const ws = tabToWorkspace[t];
    if (ws && ws !== workspace) setWorkspace(ws);
    const route = tabToRoute[t];
    if (route && route !== location.pathname) navigate(route, { replace: true });
  };

  const handleWorkspaceChange = (ws: WorkspaceKey) => {
    setWorkspace(ws);
    handleTabChange(WORKSPACES[ws].defaultTab);
  };

  const activeWs = WORKSPACES[workspace];

  const ActiveIcon = activeWs.icon;

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-start gap-3 min-w-0">
            <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40 shrink-0">
              <ActiveIcon className="w-5 h-5 text-foreground/80" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[22px] font-semibold tracking-tight text-foreground leading-tight">{activeWs.title}</h1>
              <p className="text-[13px] text-muted-foreground mt-0.5">{activeWs.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={() => setExportOpen(true)}>
              <Download className="w-3.5 h-3.5 mr-1.5" />Export
            </Button>
            <Button size="sm" onClick={() => setAddEmpOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1.5" />Add Employee
            </Button>
          </div>
        </div>
        <EmployeeOnboardingWizard open={addEmpOpen} onClose={() => setAddEmpOpen(false)} />

        {/* Workspace switcher — segmented pill row */}
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(WORKSPACES) as WorkspaceKey[]).map(key => {
            const w = WORKSPACES[key];
            const Icon = w.icon;
            const active = workspace === key;
            return (
              <button
                key={key}
                onClick={() => handleWorkspaceChange(key)}
                className={cn(
                  'group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium transition-all border',
                  active
                    ? 'bg-foreground text-background border-foreground shadow-sm'
                    : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/30',
                )}
              >
                <Icon className="w-4 h-4" />
                {w.label}
              </button>
            );
          })}
        </div>

        <Tabs value={tab} onValueChange={handleTabChange} className="space-y-5">
          <div className="border-b border-border">
            <div className="overflow-x-auto">
              <TabsList className="inline-flex h-auto w-max gap-0 p-0 bg-transparent rounded-none">
                {activeWs.tabs.map(t => (
                  <TabsTrigger
                    key={t.value}
                    value={t.value}
                    className={cn(
                      'relative rounded-none border-0 bg-transparent px-4 py-2.5 text-[13px] font-medium text-muted-foreground',
                      'hover:text-foreground',
                      'data-[state=active]:text-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none',
                      'data-[state=active]:after:absolute data-[state=active]:after:left-2 data-[state=active]:after:right-2 data-[state=active]:after:-bottom-px data-[state=active]:after:h-0.5 data-[state=active]:after:bg-foreground data-[state=active]:after:rounded-full',
                    )}
                  >
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </div>
          <TabsContent value="dashboard" className="mt-0"><WorkforceCommandCenter onNavigate={handleTabChange} /></TabsContent>
          <TabsContent value="openings" className="mt-0"><JobOpeningsTabWrapper /></TabsContent>
          <TabsContent value="candidates" className="mt-0"><CandidatesTable /></TabsContent>
          <TabsContent value="applications" className="mt-0"><HRApplicationsTab /></TabsContent>
          <TabsContent value="submissions" className="mt-0"><HRClientSubmissionsTab /></TabsContent>
          <TabsContent value="interviews" className="mt-0"><InterviewsTab /></TabsContent>
          <TabsContent value="offers" className="mt-0"><OfferLetterManager /></TabsContent>
          <TabsContent value="onboarding" className="mt-0"><EnhancedOnboardingModule /></TabsContent>
          <TabsContent value="employees" className="mt-0"><EmployeeDirectory /></TabsContent>
          <TabsContent value="activities" className="mt-0"><HRActivitiesTab /></TabsContent>
          <TabsContent value="pipeline" className="mt-0"><PipelineTab /></TabsContent>
          <TabsContent value="reports" className="mt-0"><HRReportingTab /></TabsContent>
          <TabsContent value="archive" className="mt-0"><JobOpeningsTabWrapper mode="archive" /></TabsContent>
          <TabsContent value="workforce" className="mt-0"><WorkforceHub /></TabsContent>
          <TabsContent value="org" className="mt-0"><OrgStructureHub /></TabsContent>
          <TabsContent value="analytics" className="mt-0"><HRAnalyticsHub /></TabsContent>
          <TabsContent value="zoho" className="mt-0"><ZohoIntegrationHub /></TabsContent>
        </Tabs>
        <HRReportExportDialog open={exportOpen} onOpenChange={setExportOpen} />
      </div>
    </MainLayout>
  );
};

/* ═══════════════════════════════════════════
   DASHBOARD
   ═══════════════════════════════════════════ */
const HRDashboard: React.FC = () => {
  const { data: openings = [] } = useJobOpenings();
  const { data: candidates = [] } = useHRCandidates();
  const { data: interviews = [] } = useHRInterviews();
  const { data: employees = [] } = useHREmployees();
  const { data: myAssignments = [] } = useMyJobAssignments();

  const myJobIds = new Set(myAssignments.map(a => a.job_opening_id));
  const myJobs = openings.filter(o => myJobIds.has(o.id));
  const myCandidates = candidates.filter(c => myJobIds.has(c.job_opening_id));

  const activeOpenings = openings.filter(o => o.status === 'open').length;
  const inPipeline = candidates.filter(c => !['onboarding_completed', 'rejected'].includes(c.recruitment_status)).length;
  const interviewsToday = interviews.filter(i => i.interview_date && isToday(parseISO(i.interview_date))).length;
  const offersSent = candidates.filter(c => c.recruitment_status === 'offer_sent').length;
  const joiningThisMonth = candidates.filter(c => c.joining_date && isThisMonth(parseISO(c.joining_date))).length;
  const activeEmployees = employees.filter(e => e.employment_status === 'active').length;

  const sourceStats = useMemo(() => {
    const map: Record<string, number> = {};
    candidates.forEach(c => { map[c.source || 'unknown'] = (map[c.source || 'unknown'] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [candidates]);

  const deptStats = useMemo(() => {
    const map: Record<string, number> = {};
    openings.filter(o => o.status === 'open').forEach(o => { map[o.department || 'Other'] = (map[o.department || 'Other'] || 0) + o.positions_count; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [openings]);

  const cards = [
    { label: 'Open Positions', value: activeOpenings, icon: Briefcase, color: 'text-blue-600' },
    { label: 'In Pipeline', value: inPipeline, icon: Users, color: 'text-purple-600' },
    { label: 'Interviews Today', value: interviewsToday, icon: Clock, color: 'text-amber-600' },
    { label: 'Offers Sent', value: offersSent, icon: FileText, color: 'text-indigo-600' },
    { label: 'Joining This Month', value: joiningThisMonth, icon: UserPlus, color: 'text-emerald-600' },
    { label: 'Active Employees', value: activeEmployees, icon: UserCheck, color: 'text-teal-600' },
  ];

  return (
    <div className="space-y-5 mt-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map(c => (
          <Card key={c.label} className="border border-border/60 hover:border-border transition-colors">
            <CardContent className="p-4 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{c.label}</p>
                <p className="text-[22px] font-semibold text-foreground mt-1 leading-none tabular-nums">{c.value}</p>
              </div>
              <div className={cn('p-2 rounded-lg bg-muted/60 shrink-0', c.color)}><c.icon className="w-4 h-4" /></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4" />Recruitment Sources</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {sourceStats.length === 0 ? <p className="text-xs text-muted-foreground">No data yet</p> : sourceStats.map(([src, count]) => (
              <div key={src} className="flex items-center justify-between">
                <span className="text-xs text-foreground capitalize">{src.replace('_', ' ')}</span>
                <div className="flex items-center gap-2">
                  <Progress value={(count / candidates.length) * 100} className="w-20 h-1.5" />
                  <span className="text-xs font-medium text-muted-foreground w-6 text-right">{count}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Building2 className="w-4 h-4" />Department Hiring</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {deptStats.length === 0 ? <p className="text-xs text-muted-foreground">No open positions</p> : deptStats.map(([dept, count]) => (
              <div key={dept} className="flex items-center justify-between">
                <span className="text-xs text-foreground">{dept}</span>
                <Badge variant="secondary" className="text-[10px]">{count} open</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* My Jobs & My Candidates */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="border border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Briefcase className="w-4 h-4" />My Jobs ({myJobs.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {myJobs.length === 0 ? <p className="text-xs text-muted-foreground">No jobs assigned to you</p> : myJobs.slice(0, 5).map(j => (
              <div key={j.id} className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{j.title}</p>
                  <p className="text-[10px] text-muted-foreground">{j.department || 'No dept'} • {j.client_name || 'Internal'}</p>
                </div>
                <Badge variant={j.status === 'open' ? 'default' : 'secondary'} className="text-[10px] shrink-0">{j.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Users className="w-4 h-4" />My Candidates ({myCandidates.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {myCandidates.length === 0 ? <p className="text-xs text-muted-foreground">No candidates in your assigned jobs</p> : myCandidates.slice(0, 5).map(c => (
              <div key={c.id} className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{c.full_name}</p>
                  <p className="text-[10px] text-muted-foreground">{c.present_role || 'N/A'}</p>
                </div>
                <Badge className={cn('text-[10px]', HR_STATUS_COLORS[c.recruitment_status])}>
                  {HR_STATUS_LABELS[c.recruitment_status]}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════
   JOB OPENINGS TAB
   ═══════════════════════════════════════════ */
const JobOpeningsTabWrapper: React.FC<{ mode?: 'active' | 'archive' }> = ({ mode = 'active' }) => {
  const { data: openings = [], create } = useJobOpenings();
  const [createOpen, setCreateOpen] = useState(false);
  const [viewOpening, setViewOpening] = useState<JobOpening | null>(null);
  const [editOpening, setEditOpening] = useState<JobOpening | null>(null);

  const [form, setForm] = useState<Record<string, any>>({
    title: '', department: '', location: '', description: '', requirements: '',
    required_skills: '', positions_count: 1, priority: 'medium', salary_min: '', salary_max: '',
    experience_min: '', experience_max: '', client_name: '',
  });
  const [clients, setClients] = useState<{ id: string; business_name: string }[]>([]);
  const [customClientName, setCustomClientName] = useState('');
  const [clientInputMode, setClientInputMode] = useState<'select' | 'custom'>('select');

  useEffect(() => {
    const fetchClients = async () => {
      const { data } = await (await import('@/integrations/supabase/client')).supabase
        .from('clients').select('id, business_name').order('business_name');
      setClients(data || []);
    };
    fetchClients();
  }, []);

  const handleCreate = () => {
    const { salary_min, salary_max, experience_min, experience_max, client_name, ...rest } = form;
    const finalClientName = clientInputMode === 'custom' ? customClientName : client_name;
    const selectedClient = clients.find(c => c.business_name === finalClientName);
    create.mutate({
      ...rest,
      salary_min: salary_min ? +salary_min : null,
      salary_max: salary_max ? +salary_max : null,
      experience_min: experience_min ? +experience_min : null,
      experience_max: experience_max ? +experience_max : null,
      client_id: selectedClient?.id || null,
      client_name: finalClientName || null,
    }, {
      onSuccess: () => {
        setCreateOpen(false);
        setForm({ title: '', department: '', location: '', description: '', requirements: '', required_skills: '', positions_count: 1, priority: 'medium', salary_min: '', salary_max: '', experience_min: '', experience_max: '', client_name: '' });
        setCustomClientName('');
        setClientInputMode('select');
      },
    });
  };

  return (
    <div className="mt-4">
      <JobOpeningsTable
        mode={mode}
        onView={o => setViewOpening(o)}
        onEdit={o => setEditOpening(o)}
        onCreateNew={() => setCreateOpen(true)}
      />


      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create Job Opening</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Job Title *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="space-y-2">
              <Label>Client / Organization</Label>
              <div className="flex gap-2 mb-1">
                <Button type="button" size="sm" variant={clientInputMode === 'select' ? 'default' : 'outline'} onClick={() => setClientInputMode('select')}>Select Existing</Button>
                <Button type="button" size="sm" variant={clientInputMode === 'custom' ? 'default' : 'outline'} onClick={() => setClientInputMode('custom')}>Add New</Button>
              </div>
              {clientInputMode === 'select' ? (
                <Select value={form.client_name || ''} onValueChange={v => setForm(f => ({ ...f, client_name: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select client..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HO">HO (Head Office)</SelectItem>
                    {clients.map(c => <SelectItem key={c.id} value={c.business_name}>{c.business_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={customClientName} onChange={e => setCustomClientName(e.target.value)} placeholder="Enter organization name..." />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Department</Label><Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
              <div><Label>Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Positions</Label><Input type="number" min={1} value={form.positions_count} onChange={e => setForm(f => ({ ...f, positions_count: +e.target.value }))} /></div>
              <div><Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Salary Min</Label><Input type="number" value={form.salary_min} onChange={e => setForm(f => ({ ...f, salary_min: e.target.value }))} /></div>
              <div><Label>Salary Max</Label><Input type="number" value={form.salary_max} onChange={e => setForm(f => ({ ...f, salary_max: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Exp Min (yrs)</Label><Input type="number" step="0.5" value={form.experience_min} onChange={e => setForm(f => ({ ...f, experience_min: e.target.value }))} /></div>
              <div><Label>Exp Max (yrs)</Label><Input type="number" step="0.5" value={form.experience_max} onChange={e => setForm(f => ({ ...f, experience_max: e.target.value }))} /></div>
            </div>
            <div><Label>Required Skills</Label><Input value={form.required_skills} onChange={e => setForm(f => ({ ...f, required_skills: e.target.value }))} placeholder="React, Node.js, SQL..." /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
            <div><Label>Requirements</Label><Textarea value={form.requirements} onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))} rows={2} /></div>
            <Button onClick={handleCreate} disabled={!form.title || create.isPending} className="w-full">
              {create.isPending ? 'Creating...' : 'Create Opening'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Sheet */}
      {viewOpening && <JobOpeningSheet opening={viewOpening} open={!!viewOpening} onClose={() => setViewOpening(null)} />}
      {editOpening && <JobOpeningSheet opening={editOpening} open={!!editOpening} onClose={() => setEditOpening(null)} />}
    </div>
  );
};



const JobOpeningSheet: React.FC<{ opening: JobOpening; open: boolean; onClose: () => void }> = ({ opening, open, onClose }) => {
  const { data: candidates = [], create } = useHRCandidates(opening.id);
  const { update } = useJobOpenings();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [importCandOpen, setImportCandOpen] = useState(false);
  const [exportCandOpen, setExportCandOpen] = useState(false);
  const [resumeUploadOpen, setResumeUploadOpen] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', present_company: '', present_role: '', source: 'direct', expected_salary: '' });

  // Edit form state
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [clients, setClients] = useState<{ id: string; business_name: string }[]>([]);
  const [clientInputMode, setClientInputMode] = useState<'select' | 'custom'>('select');
  const [customClientName, setCustomClientName] = useState('');

  useEffect(() => {
    if (editing) {
      setEditForm({
        title: opening.title || '',
        department: opening.department || '',
        location: opening.location || '',
        description: opening.description || '',
        requirements: opening.requirements || '',
        required_skills: opening.required_skills || '',
        positions_count: opening.positions_count || 1,
        priority: opening.priority || 'medium',
        status: opening.status || 'open',
        salary_min: opening.salary_min || '',
        salary_max: opening.salary_max || '',
        experience_min: opening.experience_min || '',
        experience_max: opening.experience_max || '',
        client_name: opening.client_name || '',
      });
      setCustomClientName('');
      setClientInputMode('select');
      const fetchClients = async () => {
        const { data } = await (await import('@/integrations/supabase/client')).supabase
          .from('clients').select('id, business_name').order('business_name');
        setClients(data || []);
      };
      fetchClients();
    }
  }, [editing, opening]);

  const handleAdd = () => {
    create.mutate({
      ...form,
      job_opening_id: opening.id,
      recruitment_status: 'application_received',
      expected_salary: form.expected_salary ? +form.expected_salary : null,
    }, { onSuccess: () => { setAdding(false); setForm({ full_name: '', email: '', phone: '', present_company: '', present_role: '', source: 'direct', expected_salary: '' }); } });
  };

  const handleUpdate = () => {
    const { salary_min, salary_max, experience_min, experience_max, client_name, ...rest } = editForm;
    const finalClientName = clientInputMode === 'custom' ? customClientName : client_name;
    const selectedClient = clients.find(c => c.business_name === finalClientName);
    update.mutate({
      id: opening.id,
      ...rest,
      salary_min: salary_min ? +salary_min : null,
      salary_max: salary_max ? +salary_max : null,
      experience_min: experience_min ? +experience_min : null,
      experience_max: experience_max ? +experience_max : null,
      client_id: selectedClient?.id || opening.client_id || null,
      client_name: finalClientName || null,
    }, { onSuccess: () => setEditing(false) });
  };

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="text-lg">{opening.title}</SheetTitle>
            <Button size="sm" variant="outline" onClick={() => setEditing(!editing)} className="shrink-0">
              <Pencil className="w-3.5 h-3.5 mr-1" />{editing ? 'Cancel Edit' : 'Edit'}
            </Button>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
            {opening.client_name && <Badge variant="outline" className="text-[10px]">{opening.client_name}</Badge>}
            {opening.department && <span>{opening.department}</span>}
            {opening.location && <span>• {opening.location}</span>}
            <span>• {opening.positions_count} position(s)</span>
            {opening.required_skills && <span>• Skills: {opening.required_skills}</span>}
          </div>
        </SheetHeader>

        {/* ── Edit Form ── */}
        {editing && (
          <Card className="mt-4 border border-primary/20">
            <CardContent className="p-4 space-y-3">
              <h4 className="font-semibold text-sm text-foreground">Edit Job Opening</h4>
              <div><Label>Job Title *</Label><Input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
              
              <div className="space-y-2">
                <Label>Client / Organization</Label>
                <div className="flex gap-2 mb-1">
                  <Button type="button" size="sm" variant={clientInputMode === 'select' ? 'default' : 'outline'} onClick={() => setClientInputMode('select')}>Select Existing</Button>
                  <Button type="button" size="sm" variant={clientInputMode === 'custom' ? 'default' : 'outline'} onClick={() => setClientInputMode('custom')}>Add New</Button>
                </div>
                {clientInputMode === 'select' ? (
                  <Select value={editForm.client_name || ''} onValueChange={v => setEditForm(f => ({ ...f, client_name: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select client..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HO">HO (Head Office)</SelectItem>
                      {clients.map(c => <SelectItem key={c.id} value={c.business_name}>{c.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input value={customClientName} onChange={e => setCustomClientName(e.target.value)} placeholder="Enter organization name..." />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div><Label>Department</Label><Input value={editForm.department} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div><Label>Location</Label><Input value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Positions</Label><Input type="number" min={1} value={editForm.positions_count} onChange={e => setEditForm(f => ({ ...f, positions_count: +e.target.value }))} /></div>
                <div><Label>Priority</Label>
                  <Select value={editForm.priority} onValueChange={v => setEditForm(f => ({ ...f, priority: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Status</Label>
                <Select value={editForm.status} onValueChange={v => setEditForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Salary Min</Label><Input type="number" value={editForm.salary_min} onChange={e => setEditForm(f => ({ ...f, salary_min: e.target.value }))} /></div>
                <div><Label>Salary Max</Label><Input type="number" value={editForm.salary_max} onChange={e => setEditForm(f => ({ ...f, salary_max: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Exp Min (yrs)</Label><Input type="number" step="0.5" value={editForm.experience_min} onChange={e => setEditForm(f => ({ ...f, experience_min: e.target.value }))} /></div>
                <div><Label>Exp Max (yrs)</Label><Input type="number" step="0.5" value={editForm.experience_max} onChange={e => setEditForm(f => ({ ...f, experience_max: e.target.value }))} /></div>
              </div>
              <div><Label>Required Skills</Label><Input value={editForm.required_skills} onChange={e => setEditForm(f => ({ ...f, required_skills: e.target.value }))} placeholder="React, Node.js, SQL..." /></div>
              <div><Label>Description</Label><Textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
              <div><Label>Requirements</Label><Textarea value={editForm.requirements} onChange={e => setEditForm(f => ({ ...f, requirements: e.target.value }))} rows={2} /></div>
              <div className="flex gap-2">
                <Button onClick={handleUpdate} disabled={!editForm.title || update.isPending} className="flex-1">
                  {update.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {opening.description && !editing && <p className="text-sm text-muted-foreground mt-3">{opening.description}</p>}

        {/* Pipeline Summary */}
        {!editing && candidates.length > 0 && (
          <Card className="mt-4 border border-border/50">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" />Pipeline Summary</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'Applied', count: candidates.filter(c => c.recruitment_status === 'application_received').length },
                  { label: 'Screening', count: candidates.filter(c => ['resume_screening', 'candidate_sourcing'].includes(c.recruitment_status)).length },
                  { label: 'Interview', count: candidates.filter(c => ['interview_scheduled', 'interview_completed', 'technical_round', 'hr_round'].includes(c.recruitment_status)).length },
                  { label: 'Offer', count: candidates.filter(c => ['candidate_selected', 'offer_sent'].includes(c.recruitment_status)).length },
                  { label: 'Hired', count: candidates.filter(c => ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)).length },
                ].map(s => (
                  <div key={s.label} className="text-center p-2 bg-muted/40 rounded-md">
                    <p className="text-lg font-bold text-foreground">{s.count}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Assigned Users */}
        {!editing && (
          <div className="mt-4">
            <JobOpeningAssignedUsers jobOpeningId={opening.id} />
          </div>
        )}

        <div className="mt-5 flex items-center justify-between flex-wrap gap-2">
          <h4 className="font-semibold text-sm">Candidates ({candidates.length})</h4>
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="outline" onClick={() => setResumeUploadOpen(true)}>
              <FileText className="w-3 h-3 mr-1" />Upload Resume / LinkedIn
            </Button>
            <Button size="sm" variant="outline" onClick={() => setImportCandOpen(true)}>
              <Upload className="w-3 h-3 mr-1" />Import
            </Button>
            <Button size="sm" variant="outline" onClick={() => setExportCandOpen(true)}>
              <Download className="w-3 h-3 mr-1" />Export
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
              <Plus className="w-3 h-3 mr-1" />Add Candidate
            </Button>
          </div>
        </div>

        <ResumeUploadParser
          open={resumeUploadOpen}
          onOpenChange={setResumeUploadOpen}
          jobOpeningId={opening.id}
          jobTitle={opening.title}
        />
        <CandidateImportDialog
          open={importCandOpen}
          onOpenChange={setImportCandOpen}
          jobOpeningId={opening.id}
          jobTitle={opening.title}
        />
        <CandidateExportDialog
          open={exportCandOpen}
          onOpenChange={setExportCandOpen}
          jobOpeningId={opening.id}
          jobTitle={opening.title}
        />

        {adding && (
          <Card className="mt-3 border border-border/50">
            <CardContent className="p-3 space-y-2">
              <Input placeholder="Full Name *" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                <Input placeholder="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Current Company" value={form.present_company} onChange={e => setForm(f => ({ ...f, present_company: e.target.value }))} />
                <Input placeholder="Current Role" value={form.present_role} onChange={e => setForm(f => ({ ...f, present_role: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Expected Salary" type="number" value={form.expected_salary} onChange={e => setForm(f => ({ ...f, expected_salary: e.target.value }))} />
                <Select value={form.source} onValueChange={v => setForm(f => ({ ...f, source: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CANDIDATE_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAdd} disabled={!form.full_name || create.isPending}>{create.isPending ? 'Adding...' : 'Add'}</Button>
                <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mt-3 space-y-2">
          {candidates.map(c => <CandidateRowWithDetail key={c.id} candidate={c} />)}
          {candidates.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No candidates yet.</p>}
        </div>
      </SheetContent>
    </Sheet>
  );
};

/* ─── Candidate Row with Detail Sheet ─── */
const CandidateRowWithDetail: React.FC<{ candidate: HRCandidate }> = ({ candidate }) => {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <>
      <Card className="border border-border/40 cursor-pointer hover:shadow-sm transition-shadow" onClick={() => setShowDetail(true)}>
        <CardContent className="p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-sm text-foreground truncate">{candidate.full_name}</p>
              <p className="text-xs text-muted-foreground truncate">
                {candidate.present_role && `${candidate.present_role} at `}{candidate.present_company || '—'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge className={cn('text-[10px]', HR_STATUS_COLORS[candidate.recruitment_status])}>
                {HR_STATUS_LABELS[candidate.recruitment_status]}
              </Badge>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <RatingStars rating={candidate.rating} onChange={r => { r.toString(); }} />
            {candidate.source && <span className="text-[10px] text-muted-foreground capitalize">via {candidate.source}</span>}
          </div>
        </CardContent>
      </Card>
      {showDetail && (
        <CandidateDetailSheet
          candidate={candidate}
          open={showDetail}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  );
};



/* ─── Star Rating ─── */
const RatingStars: React.FC<{ rating: number | null; onChange: (r: number) => void }> = ({ rating, onChange }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map(i => (
      <button key={i} onClick={() => onChange(i)} className="p-0">
        <Star className={cn('w-3.5 h-3.5 transition-colors', i <= (rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30')} />
      </button>
    ))}
  </div>
);

/* CandidatesTab replaced by CandidatesTable component */

/* ═══════════════════════════════════════════
   INTERVIEWS TAB
   ═══════════════════════════════════════════ */
const InterviewsTab: React.FC = () => {
  const { data: interviews = [], isLoading, create, update } = useHRInterviews();
  const { data: candidates = [] } = useHRCandidates();
  const { data: openings = [] } = useJobOpenings();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ candidate_id: '', job_opening_id: '', interview_type: 'hr', interview_date: '', interviewer_name: '' });

  const handleCreate = () => {
    create.mutate({ ...form, status: 'scheduled' }, { onSuccess: () => { setOpen(false); setForm({ candidate_id: '', job_opening_id: '', interview_type: 'hr', interview_date: '', interviewer_name: '' }); } });
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm text-foreground">All Interviews</h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 mr-1" />Schedule Interview</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Schedule Interview</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Candidate *</Label>
                <Select value={form.candidate_id} onValueChange={v => {
                  const cand = candidates.find(c => c.id === v);
                  setForm(f => ({ ...f, candidate_id: v, job_opening_id: cand?.job_opening_id || '' }));
                }}>
                  <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                  <SelectContent>{candidates.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Interview Type</Label>
                <Select value={form.interview_type} onValueChange={v => setForm(f => ({ ...f, interview_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{INTERVIEW_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Date & Time</Label><Input type="datetime-local" value={form.interview_date} onChange={e => setForm(f => ({ ...f, interview_date: e.target.value }))} /></div>
              <div><Label>Interviewer Name</Label><Input value={form.interviewer_name} onChange={e => setForm(f => ({ ...f, interviewer_name: e.target.value }))} /></div>
              <Button onClick={handleCreate} disabled={!form.candidate_id || create.isPending} className="w-full">
                {create.isPending ? 'Scheduling...' : 'Schedule'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <p className="text-center py-8 text-muted-foreground">Loading...</p> : interviews.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No interviews scheduled.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {interviews.map(iv => (
            <InterviewRow key={iv.id} interview={iv} onUpdate={(id, vals) => update.mutate({ id, ...vals })} />
          ))}
        </div>
      )}
    </div>
  );
};

const InterviewRow: React.FC<{ interview: HRInterview; onUpdate: (id: string, vals: Record<string, any>) => void }> = ({ interview, onUpdate }) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState(interview.feedback || '');

  const statusColors: Record<string, string> = {
    scheduled: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    no_show: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
  };

  return (
    <Card className="border border-border/40">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-sm text-foreground">{(interview.candidate as any)?.full_name || '—'}</p>
            <p className="text-xs text-muted-foreground">
              {(interview.job_opening as any)?.title || '—'} • {INTERVIEW_TYPES.find(t => t.value === interview.interview_type)?.label || interview.interview_type}
              {interview.interviewer_name && ` • by ${interview.interviewer_name}`}
            </p>
            {interview.interview_date && <p className="text-[10px] text-muted-foreground mt-0.5">{format(parseISO(interview.interview_date), 'dd MMM yyyy, hh:mm a')}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <RatingStars rating={interview.rating} onChange={r => onUpdate(interview.id, { rating: r })} />
            <Select value={interview.status} onValueChange={v => onUpdate(interview.id, { status: v })}>
              <SelectTrigger className="h-7 text-xs w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="no_show">No Show</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => setShowFeedback(!showFeedback)}>
            {showFeedback ? 'Close' : 'Feedback'}
          </Button>
        </div>
        {showFeedback && (
          <div className="mt-2 space-y-2">
            <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={2} className="text-xs" placeholder="Interview feedback..." />
            <Button size="sm" className="h-6 text-[10px]" onClick={() => { onUpdate(interview.id, { feedback }); setShowFeedback(false); }}>Save</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};



/* ═══════════════════════════════════════════
   EMPLOYEES TAB
   ═══════════════════════════════════════════ */
const EmployeesTab: React.FC = () => {
  const { data: employees = [], isLoading, create, update } = useHREmployees();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', department: '', designation: '', employee_code: '', joining_date: '', salary: '' });

  const filtered = employees.filter(e => {
    const matchS = e.full_name.toLowerCase().includes(search.toLowerCase());
    const matchSt = statusFilter === 'all' || e.employment_status === statusFilter;
    return matchS && matchSt;
  });

  const handleCreate = () => {
    create.mutate({ ...form, salary: form.salary ? +form.salary : null }, {
      onSuccess: () => { setOpen(false); setForm({ full_name: '', email: '', phone: '', department: '', designation: '', employee_code: '', joining_date: '', salary: '' }); },
    });
  };

  const empStatusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-800', on_notice: 'bg-amber-100 text-amber-800', exited: 'bg-red-100 text-red-800',
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="on_notice">On Notice</SelectItem>
            <SelectItem value="exited">Exited</SelectItem>
          </SelectContent>
        </Select>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 mr-1" />Add Employee</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Employee</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Full Name *</Label><Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
                <div><Label>Employee Code</Label><Input value={form.employee_code} onChange={e => setForm(f => ({ ...f, employee_code: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Email</Label><Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Department</Label><Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div><Label>Designation</Label><Input value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Joining Date</Label><Input type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} /></div>
                <div><Label>Salary</Label><Input type="number" value={form.salary} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} /></div>
              </div>
              <Button onClick={handleCreate} disabled={!form.full_name || create.isPending} className="w-full">{create.isPending ? 'Adding...' : 'Add Employee'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <p className="text-center py-8 text-muted-foreground">Loading...</p> : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No employees found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(e => (
            <Card key={e.id} className="border border-border/40">
              <CardContent className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm text-foreground">{e.full_name}</p>
                    {e.employee_code && <span className="text-[10px] text-muted-foreground">#{e.employee_code}</span>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {e.designation || '—'} • {e.department || '—'}
                    {e.joining_date && ` • Joined ${format(parseISO(e.joining_date), 'dd MMM yyyy')}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className={cn('text-[10px]', empStatusColors[e.employment_status] || 'bg-muted text-muted-foreground')}>
                    {e.employment_status}
                  </Badge>
                  {e.employment_status === 'active' && (
                    <Button size="sm" variant="ghost" className="h-6 text-[10px] text-destructive" onClick={() => update.mutate({ id: e.id, employment_status: 'on_notice' })}>
                      Mark Exit
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════
   PIPELINE (Kanban with Drag & Drop)
   ═══════════════════════════════════════════ */
const PipelineTab: React.FC = () => {
  const { data: candidates = [], update } = useHRCandidates();
  const { data: openings = [] } = useJobOpenings();
  const [jobFilter, setJobFilter] = useState('all');
  const [selectedCandidate, setSelectedCandidate] = useState<HRCandidate | null>(null);

  // Exclude rejected from pipeline
  const pipelineCandidates = candidates.filter(c => {
    const matchJob = jobFilter === 'all' || c.job_opening_id === jobFilter;
    return c.recruitment_status !== 'rejected' && matchJob;
  });

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-sm text-foreground">Hiring Pipeline</h3>
        <Select value={jobFilter} onValueChange={setJobFilter}>
          <SelectTrigger className="w-52"><SelectValue placeholder="All Jobs" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Job Openings</SelectItem>
            {openings.filter(o => o.status === 'open').map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <CandidatePipelineKanban
        candidates={pipelineCandidates}
        onStatusChange={(id, status) => update.mutate({ id, recruitment_status: status })}
        onCandidateClick={c => setSelectedCandidate(c)}
      />

      {selectedCandidate && (
        <CandidateDetailSheet
          candidate={selectedCandidate}
          open={!!selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}
    </div>
  );
};

export default HRModule;
