import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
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
import { useJobOpenings, useHRCandidates, HR_STATUSES, HR_STATUS_LABELS, HR_STATUS_COLORS, HRCandidate, JobOpening, HRStatus } from '@/hooks/useHRModule';
import { Plus, Briefcase, Users, UserCheck, Clock, Search, ChevronRight, Building2, MapPin, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const HRModule: React.FC = () => {
  const [tab, setTab] = useState('openings');

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="page-header">HR & Recruitment</h1>
          <p className="text-sm text-muted-foreground">Manage hiring pipeline and onboarding</p>
        </div>
        <HRSummaryCards />
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="openings">Job Openings</TabsTrigger>
            <TabsTrigger value="candidates">Candidates</TabsTrigger>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          </TabsList>
          <TabsContent value="openings"><JobOpeningsTab /></TabsContent>
          <TabsContent value="candidates"><CandidatesTab /></TabsContent>
          <TabsContent value="pipeline"><PipelineTab /></TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

/* ─── Summary Cards ─── */
const HRSummaryCards: React.FC = () => {
  const { data: openings = [] } = useJobOpenings();
  const { data: candidates = [] } = useHRCandidates();

  const activeOpenings = openings.filter(o => o.status === 'open').length;
  const interviewing = candidates.filter(c => c.recruitment_status === 'interview_scheduled' || c.recruitment_status === 'interview_completed').length;
  const onboarding = candidates.filter(c => c.recruitment_status === 'onboarding_in_progress').length;
  const hired = candidates.filter(c => c.recruitment_status === 'offer_accepted' || c.recruitment_status === 'onboarding_completed').length;

  const cards = [
    { label: 'Active Openings', value: activeOpenings, icon: Briefcase, color: 'text-blue-600' },
    { label: 'Total Candidates', value: candidates.length, icon: Users, color: 'text-purple-600' },
    { label: 'Interviewing', value: interviewing, icon: Clock, color: 'text-amber-600' },
    { label: 'Hired / Onboarding', value: hired + onboarding, icon: UserCheck, color: 'text-emerald-600' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(c => (
        <Card key={c.label} className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className={cn('p-2 rounded-lg bg-muted', c.color)}>
              <c.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

/* ─── Job Openings Tab ─── */
const JobOpeningsTab: React.FC = () => {
  const { data: openings = [], isLoading, create } = useJobOpenings();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ title: '', department: '', location: '', description: '', requirements: '', positions_count: 1, priority: 'medium' });

  const filtered = openings.filter(o => o.title.toLowerCase().includes(search.toLowerCase()) || (o.department || '').toLowerCase().includes(search.toLowerCase()));

  const handleCreate = () => {
    create.mutate(form as any, { onSuccess: () => { setOpen(false); setForm({ title: '', department: '', location: '', description: '', requirements: '', positions_count: 1, priority: 'medium' }); } });
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search openings..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Opening</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create Job Opening</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Title *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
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
              <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} /></div>
              <div><Label>Requirements</Label><Textarea value={form.requirements} onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))} rows={3} /></div>
              <Button onClick={handleCreate} disabled={!form.title || create.isPending} className="w-full">
                {create.isPending ? 'Creating...' : 'Create Opening'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No job openings yet. Create your first opening to get started.</CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map(o => (
            <JobOpeningCard key={o.id} opening={o} />
          ))}
        </div>
      )}
    </div>
  );
};

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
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
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-foreground">{opening.title}</h3>
                <Badge variant="outline" className={priorityColors[opening.priority || 'medium']}>{opening.priority}</Badge>
                <Badge variant={opening.status === 'open' ? 'default' : 'secondary'}>{opening.status}</Badge>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                {opening.department && <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{opening.department}</span>}
                {opening.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{opening.location}</span>}
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{candidates.length} candidates</span>
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(new Date(opening.created_at), 'dd MMM yyyy')}</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground mt-1" />
          </div>
        </CardContent>
      </Card>
      <JobOpeningSheet opening={opening} open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
};

/* ─── Job Opening Sheet (Detail + Add Candidate) ─── */
const JobOpeningSheet: React.FC<{ opening: JobOpening; open: boolean; onClose: () => void }> = ({ opening, open, onClose }) => {
  const { data: candidates = [] } = useHRCandidates(opening.id);
  const { create } = useHRCandidates(opening.id);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', present_company: '', present_role: '', source: 'direct' });

  const handleAdd = () => {
    create.mutate({ ...form, job_opening_id: opening.id, recruitment_status: 'application_received' as HRStatus } as any, {
      onSuccess: () => { setAdding(false); setForm({ full_name: '', email: '', phone: '', present_company: '', present_role: '', source: 'direct' }); }
    });
  };

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-lg">{opening.title}</SheetTitle>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {opening.department && <span>{opening.department}</span>}
            {opening.location && <span>• {opening.location}</span>}
            <span>• {opening.positions_count} position(s)</span>
          </div>
        </SheetHeader>

        {opening.description && <p className="text-sm text-muted-foreground mt-3">{opening.description}</p>}

        <div className="mt-6 flex items-center justify-between">
          <h4 className="font-semibold text-sm text-foreground">Candidates ({candidates.length})</h4>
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
              <Select value={form.source} onValueChange={v => setForm(f => ({ ...f, source: v }))}>
                <SelectTrigger><SelectValue placeholder="Source" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="direct">Direct</SelectItem>
                  <SelectItem value="referral">Referral</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="job_portal">Job Portal</SelectItem>
                  <SelectItem value="agency">Agency</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAdd} disabled={!form.full_name || create.isPending}>{create.isPending ? 'Adding...' : 'Add'}</Button>
                <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mt-3 space-y-2">
          {candidates.map(c => (
            <CandidateRow key={c.id} candidate={c} />
          ))}
          {candidates.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No candidates yet.</p>}
        </div>
      </SheetContent>
    </Sheet>
  );
};

/* ─── Candidate Row with inline status update ─── */
const CandidateRow: React.FC<{ candidate: HRCandidate }> = ({ candidate }) => {
  const { update } = useHRCandidates();
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(candidate.interview_notes || '');

  return (
    <Card className="border border-border/40">
      <CardContent className="p-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-medium text-sm text-foreground">{candidate.full_name}</p>
            <p className="text-xs text-muted-foreground">
              {candidate.present_role && `${candidate.present_role} at `}{candidate.present_company || '—'}
              {candidate.email && ` • ${candidate.email}`}
            </p>
          </div>
          <Badge className={cn('text-[10px]', HR_STATUS_COLORS[candidate.recruitment_status])}>
            {HR_STATUS_LABELS[candidate.recruitment_status]}
          </Badge>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <Select
            value={candidate.recruitment_status}
            onValueChange={v => update.mutate({ id: candidate.id, recruitment_status: v as HRStatus })}
          >
            <SelectTrigger className="h-7 text-xs w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              {HR_STATUSES.map(s => (
                <SelectItem key={s} value={s} className="text-xs">{HR_STATUS_LABELS[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditing(!editing)}>
            {editing ? 'Close' : 'Notes'}
          </Button>
        </div>

        {editing && (
          <div className="mt-2 space-y-2">
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Interview notes..." className="text-xs" />
            <Button size="sm" className="h-7 text-xs" onClick={() => { update.mutate({ id: candidate.id, interview_notes: notes }); setEditing(false); }}>
              Save Notes
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

/* ─── All Candidates Tab ─── */
const CandidatesTab: React.FC = () => {
  const { data: candidates = [], isLoading } = useHRCandidates();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = candidates.filter(c => {
    const matchSearch = c.full_name.toLowerCase().includes(search.toLowerCase()) || (c.email || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.recruitment_status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search candidates..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {HR_STATUSES.map(s => <SelectItem key={s} value={s}>{HR_STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No candidates found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(c => (
            <Card key={c.id} className="border border-border/40">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="space-y-1">
                  <p className="font-medium text-sm text-foreground">{c.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.job_opening?.title && <span className="font-medium">{c.job_opening.title}</span>}
                    {c.present_company && ` • ${c.present_company}`}
                    {c.email && ` • ${c.email}`}
                  </p>
                </div>
                <Badge className={cn('text-[10px] shrink-0', HR_STATUS_COLORS[c.recruitment_status])}>
                  {HR_STATUS_LABELS[c.recruitment_status]}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Pipeline Tab (Kanban-style columns) ─── */
const PipelineTab: React.FC = () => {
  const { data: candidates = [] } = useHRCandidates();
  const { update } = useHRCandidates();

  const stages: HRStatus[] = [
    'application_received', 'interview_scheduled', 'interview_completed',
    'candidate_selected', 'offer_sent', 'offer_accepted',
    'onboarding_in_progress', 'onboarding_completed'
  ];

  return (
    <div className="mt-4 overflow-x-auto pb-4">
      <div className="flex gap-3 min-w-max">
        {stages.map(stage => {
          const items = candidates.filter(c => c.recruitment_status === stage);
          return (
            <div key={stage} className="w-56 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-foreground">{HR_STATUS_LABELS[stage]}</h4>
                <Badge variant="secondary" className="text-[10px]">{items.length}</Badge>
              </div>
              <div className="space-y-2 min-h-[200px] bg-muted/30 rounded-lg p-2">
                {items.map(c => (
                  <Card key={c.id} className="border border-border/40">
                    <CardContent className="p-2.5">
                      <p className="text-xs font-medium text-foreground">{c.full_name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{c.job_opening?.title || '—'}</p>
                      {c.present_company && <p className="text-[10px] text-muted-foreground">{c.present_company}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HRModule;
