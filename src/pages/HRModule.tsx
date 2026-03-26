import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import HRActivitiesTab from '@/components/hr/HRActivitiesTab';
import CandidatePipelineKanban from '@/components/hr/CandidatePipelineKanban';
import CandidateDetailSheet from '@/components/hr/CandidateDetailSheet';
import JobOpeningsTable from '@/components/hr/JobOpeningsTable';
import CandidatesTable from '@/components/hr/CandidatesTable';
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
  TrendingUp, AlertTriangle, CheckCircle2, Pencil, Filter,
} from 'lucide-react';
import { format, isToday, isThisMonth, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const routeToTab: Record<string, string> = {
  '/hr': 'dashboard', '/hr/openings': 'openings', '/hr/candidates': 'candidates',
  '/hr/interviews': 'interviews', '/hr/offers': 'offers', '/hr/onboarding': 'onboarding',
  '/hr/employees': 'employees', '/hr/pipeline': 'pipeline', '/hr/activities': 'activities',
};
const tabToRoute: Record<string, string> = Object.fromEntries(Object.entries(routeToTab).map(([k, v]) => [v, k]));

const HRModule: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialTab = routeToTab[location.pathname] || 'dashboard';
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    const t = routeToTab[location.pathname];
    if (t && t !== tab) setTab(t);
  }, [location.pathname]);

  const handleTabChange = (t: string) => {
    setTab(t);
    const route = tabToRoute[t];
    if (route && route !== location.pathname) navigate(route, { replace: true });
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        <div>
          <h1 className="page-header">HR & Recruitment</h1>
          <p className="text-sm text-muted-foreground">Manage hiring pipeline, onboarding, and employee records</p>
        </div>
        <Tabs value={tab} onValueChange={handleTabChange}>
          <div className="overflow-x-auto -mx-1 px-1">
            <TabsList className="inline-flex h-9 w-max gap-0.5 p-1">
              <TabsTrigger value="dashboard" className="text-xs px-3">Dashboard</TabsTrigger>
              <TabsTrigger value="openings" className="text-xs px-3">Job Openings</TabsTrigger>
              <TabsTrigger value="candidates" className="text-xs px-3">Candidates</TabsTrigger>
              <TabsTrigger value="interviews" className="text-xs px-3">Interviews</TabsTrigger>
              <TabsTrigger value="offers" className="text-xs px-3">Offers</TabsTrigger>
              <TabsTrigger value="onboarding" className="text-xs px-3">Onboarding</TabsTrigger>
              <TabsTrigger value="employees" className="text-xs px-3">Employees</TabsTrigger>
              <TabsTrigger value="activities" className="text-xs px-3">HR Tasks</TabsTrigger>
              <TabsTrigger value="pipeline" className="text-xs px-3">Pipeline</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="dashboard"><HRDashboard /></TabsContent>
          <TabsContent value="openings"><JobOpeningsTabWrapper /></TabsContent>
          <TabsContent value="candidates"><CandidatesTable /></TabsContent>
          <TabsContent value="interviews"><InterviewsTab /></TabsContent>
          <TabsContent value="offers"><OffersTab /></TabsContent>
          <TabsContent value="onboarding"><OnboardingTab /></TabsContent>
          <TabsContent value="employees"><EmployeesTab /></TabsContent>
          <TabsContent value="activities"><HRActivitiesTab /></TabsContent>
          <TabsContent value="pipeline"><PipelineTab /></TabsContent>
        </Tabs>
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
          <Card key={c.label} className="border border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={cn('p-2 rounded-lg bg-muted', c.color)}><c.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-xl font-bold text-foreground">{c.value}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">{c.label}</p>
              </div>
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
const JobOpeningsTab: React.FC = () => {
  const { data: openings = [], isLoading, create } = useJobOpenings();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [form, setForm] = useState<Record<string, any>>({
    title: '', department: '', location: '', description: '', requirements: '',
    required_skills: '', positions_count: 1, priority: 'medium', salary_min: '', salary_max: '',
    experience_min: '', experience_max: '', client_name: '',
  });

  // Clients for selection
  const [clients, setClients] = useState<{ id: string; business_name: string }[]>([]);
  const [customClientName, setCustomClientName] = useState('');
  const [clientInputMode, setClientInputMode] = useState<'select' | 'custom'>('select');

  useEffect(() => {
    const fetchClients = async () => {
      const { data } = await (await import('@/integrations/supabase/client')).supabase
        .from('clients')
        .select('id, business_name')
        .order('business_name');
      setClients(data || []);
    };
    fetchClients();
  }, []);

  // Unique client names from openings for filtering
  const clientNames = useMemo(() => {
    const names = new Set<string>();
    openings.forEach(o => {
      if (o.client_name) names.add(o.client_name);
    });
    return Array.from(names).sort();
  }, [openings]);

  const filtered = openings.filter(o => {
    const matchesSearch = o.title.toLowerCase().includes(search.toLowerCase()) || (o.department || '').toLowerCase().includes(search.toLowerCase());
    const matchesClient = clientFilter === 'all' || o.client_name === clientFilter;
    return matchesSearch && matchesClient;
  });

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
        setOpen(false);
        setForm({ title: '', department: '', location: '', description: '', requirements: '', required_skills: '', positions_count: 1, priority: 'medium', salary_min: '', salary_max: '', experience_min: '', experience_max: '', client_name: '' });
        setCustomClientName('');
        setClientInputMode('select');
      },
    });
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search openings..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={clientFilter} onValueChange={setClientFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by client" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clientNames.map(name => (
              <SelectItem key={name} value={name}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 mr-1" />New Opening</Button></DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create Job Opening</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Job Title *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              
              {/* Client / Organization Selection */}
              <div className="space-y-2">
                <Label>Client / Organization</Label>
                <div className="flex gap-2 mb-1">
                  <Button type="button" size="sm" variant={clientInputMode === 'select' ? 'default' : 'outline'} onClick={() => setClientInputMode('select')}>
                    Select Existing
                  </Button>
                  <Button type="button" size="sm" variant={clientInputMode === 'custom' ? 'default' : 'outline'} onClick={() => setClientInputMode('custom')}>
                    Add New
                  </Button>
                </div>
                {clientInputMode === 'select' ? (
                  <Select value={form.client_name || ''} onValueChange={v => setForm(f => ({ ...f, client_name: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select client..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HO">HO (Head Office)</SelectItem>
                      {clients.map(c => (
                        <SelectItem key={c.id} value={c.business_name}>{c.business_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={customClientName}
                    onChange={e => setCustomClientName(e.target.value)}
                    placeholder="Enter organization name..."
                  />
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
      </div>

      {isLoading ? <p className="text-center py-12 text-muted-foreground">Loading...</p> : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No job openings found.</CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map(o => <JobOpeningCard key={o.id} opening={o} />)}
        </div>
      )}
    </div>
  );
};

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground', medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300', urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const JobOpeningCard: React.FC<{ opening: JobOpening }> = ({ opening }) => {
  const { data: candidates = [] } = useHRCandidates(opening.id);
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <Card className="cursor-pointer hover:shadow-md transition-shadow border border-border/50" onClick={() => setSheetOpen(true)}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-foreground text-sm">{opening.title}</h3>
                <Badge variant="outline" className={cn('text-[10px]', priorityColors[opening.priority || 'medium'])}>{opening.priority}</Badge>
                <Badge variant={opening.status === 'open' ? 'default' : 'secondary'} className="text-[10px]">{opening.status}</Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                {opening.client_name && <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{opening.client_name}</span>}
                {opening.department && <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{opening.department}</span>}
                {opening.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{opening.location}</span>}
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{candidates.length} candidates</span>
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(new Date(opening.created_at), 'dd MMM yyyy')}</span>
                {opening.salary_min && opening.salary_max && <span>₹{(opening.salary_min/100000).toFixed(1)}L – ₹{(opening.salary_max/100000).toFixed(1)}L</span>}
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Assigned:</span>
                <JobOpeningAssignedUsers jobOpeningId={opening.id} compact />
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground mt-1 shrink-0" />
          </div>
        </CardContent>
      </Card>
      {sheetOpen && <JobOpeningSheet opening={opening} open={sheetOpen} onClose={() => setSheetOpen(false)} />}
    </>
  );
};

const JobOpeningSheet: React.FC<{ opening: JobOpening; open: boolean; onClose: () => void }> = ({ opening, open, onClose }) => {
  const { data: candidates = [] } = useHRCandidates(opening.id);
  const { create } = useHRCandidates(opening.id);
  const { update } = useJobOpenings();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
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

        <div className="mt-5 flex items-center justify-between">
          <h4 className="font-semibold text-sm">Candidates ({candidates.length})</h4>
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}><Plus className="w-3 h-3 mr-1" />Add Candidate</Button>
        </div>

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
  const { update } = useHRCandidates();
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

/* ═══════════════════════════════════════════
   CANDIDATES TAB (Enhanced with filters)
   ═══════════════════════════════════════════ */
const CandidatesTab: React.FC = () => {
  const { data: candidates = [], isLoading, update } = useHRCandidates();
  const { data: openings = [] } = useJobOpenings();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [selectedCandidate, setSelectedCandidate] = useState<HRCandidate | null>(null);

  const filtered = candidates.filter(c => {
    const matchS = c.full_name.toLowerCase().includes(search.toLowerCase()) || (c.email || '').toLowerCase().includes(search.toLowerCase());
    const matchSt = statusFilter === 'all' || c.recruitment_status === statusFilter;
    const matchJob = jobFilter === 'all' || c.job_opening_id === jobFilter;
    const matchSource = sourceFilter === 'all' || c.source === sourceFilter;
    return matchS && matchSt && matchJob && matchSource;
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search candidates..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {HR_STATUSES.map(s => <SelectItem key={s} value={s}>{HR_STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={jobFilter} onValueChange={setJobFilter}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Jobs" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Jobs</SelectItem>
            {openings.map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="All Sources" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {CANDIDATE_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? <p className="text-center py-12 text-muted-foreground">Loading...</p> : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No candidates found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(c => (
            <Card key={c.id} className="border border-border/40 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedCandidate(c)}>
              <CardContent className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm text-foreground truncate">{c.full_name}</p>
                    <RatingStars rating={c.rating} onChange={() => {}} />
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {c.job_opening?.title && <span className="font-medium">{c.job_opening.title}</span>}
                    {c.present_company && ` • ${c.present_company}`}
                    {c.source && ` • via ${c.source}`}
                    {c.experience_years && ` • ${c.experience_years} yrs`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className={cn('text-[10px]', HR_STATUS_COLORS[c.recruitment_status])}>
                    {HR_STATUS_LABELS[c.recruitment_status]}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
   OFFERS TAB
   ═══════════════════════════════════════════ */
const OffersTab: React.FC = () => {
  const { data: candidates = [] } = useHRCandidates();
  const { update } = useHRCandidates();

  const offerCandidates = candidates.filter(c =>
    ['candidate_selected', 'offer_sent', 'offer_accepted'].includes(c.recruitment_status)
  );

  return (
    <div className="space-y-4 mt-4">
      <h3 className="font-semibold text-sm text-foreground">Offer Management</h3>
      {offerCandidates.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No candidates at offer stage.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {offerCandidates.map(c => (
            <Card key={c.id} className="border border-border/40">
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm text-foreground">{c.full_name}</p>
                    <p className="text-xs text-muted-foreground">{c.job_opening?.title} {c.offer_amount && `• ₹${c.offer_amount.toLocaleString()}`}</p>
                    {c.joining_date && <p className="text-[10px] text-muted-foreground">Joining: {format(parseISO(c.joining_date), 'dd MMM yyyy')}</p>}
                  </div>
                  <Badge className={cn('text-[10px]', HR_STATUS_COLORS[c.recruitment_status])}>
                    {HR_STATUS_LABELS[c.recruitment_status]}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <Input type="number" placeholder="Offer Amount" defaultValue={c.offer_amount || ''} className="h-7 text-xs w-32"
                    onBlur={e => e.target.value && update.mutate({ id: c.id, offer_amount: +e.target.value })} />
                  <Input type="date" placeholder="Joining Date" defaultValue={c.joining_date?.split('T')[0] || ''} className="h-7 text-xs w-36"
                    onBlur={e => e.target.value && update.mutate({ id: c.id, joining_date: e.target.value })} />
                  <Select value={c.recruitment_status} onValueChange={v => update.mutate({ id: c.id, recruitment_status: v })}>
                    <SelectTrigger className="h-7 text-xs w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="candidate_selected">Selected</SelectItem>
                      <SelectItem value="offer_sent">Offer Sent</SelectItem>
                      <SelectItem value="offer_accepted">Offer Accepted</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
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
   ONBOARDING TAB
   ═══════════════════════════════════════════ */
const OnboardingTab: React.FC = () => {
  const { data: candidates = [] } = useHRCandidates();
  const onboardingCandidates = candidates.filter(c =>
    ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)
  );

  return (
    <div className="space-y-4 mt-4">
      <h3 className="font-semibold text-sm text-foreground">Onboarding Tracker</h3>
      {onboardingCandidates.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No candidates in onboarding.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {onboardingCandidates.map(c => <OnboardingCard key={c.id} candidate={c} />)}
        </div>
      )}
    </div>
  );
};

const OnboardingCard: React.FC<{ candidate: HRCandidate }> = ({ candidate }) => {
  const { data: tasks = [], createDefaults, toggleTask } = useHROnboarding(candidate.id);
  const completed = tasks.filter(t => t.is_completed).length;
  const progress = tasks.length ? (completed / tasks.length) * 100 : 0;

  return (
    <Card className="border border-border/50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="font-medium text-sm text-foreground">{candidate.full_name}</p>
            <p className="text-xs text-muted-foreground">{candidate.job_opening?.title}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{completed}/{tasks.length}</span>
            {tasks.length === 0 && (
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => createDefaults.mutate(candidate.id)}>
                <ClipboardCheck className="w-3 h-3 mr-1" />Init Checklist
              </Button>
            )}
          </div>
        </div>
        {tasks.length > 0 && (
          <>
            <Progress value={progress} className="h-1.5 mb-3" />
            <div className="space-y-1.5">
              {tasks.map(t => (
                <label key={t.id} className="flex items-center gap-2 text-xs cursor-pointer">
                  <Checkbox checked={t.is_completed} onCheckedChange={checked => toggleTask.mutate({ id: t.id, completed: !!checked })} />
                  <span className={cn(t.is_completed && 'line-through text-muted-foreground')}>{t.task_name}</span>
                </label>
              ))}
            </div>
          </>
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
