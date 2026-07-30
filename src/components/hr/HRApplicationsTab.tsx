import { StorageRefLink } from '@/components/storage/StorageRefLink';
import React, { useMemo, useState } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import {
  useHRApplications, useHRApplicationAnswers, useHRApplicationAssessments,
  useUpdateApplication, useAddAssessmentNote, useApplicationSettings,
  useUpsertApplicationSettings,
  APPLICATION_STATUSES, APPLICATION_STATUS_LABELS, APPLICATION_STATUS_COLORS,
  HRApplication, ApplicationStatus,
} from '@/hooks/useHRApplications';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Search, Copy, Check, ExternalLink, Settings as SettingsIcon, FileText, Star, GraduationCap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import QuestionnaireBuilder from './QuestionnaireBuilder';

const HRApplicationsTabInner: React.FC = () => {
  const { tenant } = useTenant();
  const { data: applications = [], isLoading } = useHRApplications();
  const updateApp = useUpdateApplication();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const publicLink = tenant?.id
    ? `${window.location.origin}/apply/${tenant.id}`
    : '';

  const roles = useMemo(() => Array.from(new Set(applications.map(a => a.role).filter(Boolean))) as string[], [applications]);

  const filtered = applications.filter(a => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (roleFilter !== 'all' && a.role !== roleFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!`${a.full_name} ${a.email} ${a.phone} ${a.college || ''} ${a.role || ''}`
        .toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const stats = useMemo(() => {
    const counts: Record<string, number> = { all: applications.length };
    APPLICATION_STATUSES.forEach(s => { counts[s] = applications.filter(a => a.status === s).length; });
    return counts;
  }, [applications]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopied(true);
      toast({ title: 'Link copied', description: 'Share this link with candidates' });
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const selected = applications.find(a => a.id === selectedId);

  return (
    <div className="space-y-5">
      {/* Public link banner */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
        <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Public application link</div>
              <div className="text-xs text-muted-foreground truncate">{publicLink}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={copy} className="gap-1.5">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy link'}
            </Button>
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <a href={publicLink} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> Preview
              </a>
            </Button>
            <SettingsDialog />
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
        <StatChip label="All" value={stats.all} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
        {APPLICATION_STATUSES.map(s => (
          <StatChip
            key={s}
            label={APPLICATION_STATUS_LABELS[s]}
            value={stats[s] || 0}
            active={statusFilter === s}
            onClick={() => setStatusFilter(s)}
          />
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, phone, college…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-[170px]"><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {roles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>AI Score</TableHead>
                <TableHead>College</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">Loading…</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No applications yet. Share your public link to start receiving applications.</TableCell></TableRow>
              ) : filtered.map(a => (
                <TableRow key={a.id} className="cursor-pointer" onClick={() => setSelectedId(a.id)}>
                  <TableCell>
                    <div className="font-medium">{a.full_name}</div>
                    <div className="text-xs text-muted-foreground">{a.email} · {a.phone}</div>
                  </TableCell>
                  <TableCell className="text-sm">{a.role || '—'}</TableCell>
                  <TableCell className="text-sm">
                    {a.ai_score !== null && a.ai_score !== undefined ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold">{Math.round(Number(a.ai_score))}</span>
                        <Badge variant="outline" className={cn('text-[10px]',
                          a.ai_band === 'Strong' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                          a.ai_band === 'Average' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                          'bg-red-100 text-red-800 border-red-200'
                        )}>{a.ai_band}</Badge>
                      </div>
                    ) : <span className="text-xs text-muted-foreground">Scoring…</span>}
                  </TableCell>
                  <TableCell className="text-sm">{a.college || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn('text-[10px]', APPLICATION_STATUS_COLORS[a.status])}>
                      {APPLICATION_STATUS_LABELS[a.status] || a.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{format(new Date(a.created_at), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <Select
                      value={a.status}
                      onValueChange={(v) => updateApp.mutate({ id: a.id, patch: { status: v as ApplicationStatus } })}
                    >
                      <SelectTrigger className="h-8 w-[130px] text-xs ml-auto"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {APPLICATION_STATUSES.map(s => (
                          <SelectItem key={s} value={s} className="text-xs">{APPLICATION_STATUS_LABELS[s]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ApplicationDetailSheet
        application={selected}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
};

const HRApplicationsTab: React.FC = () => (
  <Tabs defaultValue="candidates" className="space-y-4">
    <TabsList>
      <TabsTrigger value="candidates">Candidates</TabsTrigger>
      <TabsTrigger value="builder">Questionnaire Builder</TabsTrigger>
    </TabsList>
    <TabsContent value="candidates" className="mt-0"><HRApplicationsTabInner /></TabsContent>
    <TabsContent value="builder" className="mt-0"><QuestionnaireBuilder /></TabsContent>
  </Tabs>
);

const StatChip: React.FC<{ label: string; value: number; active?: boolean; onClick?: () => void }> = ({ label, value, active, onClick }) => (
  <button
    onClick={onClick}
    className={cn(
      'rounded-lg border bg-card p-3 text-left transition-all hover:shadow-sm',
      active ? 'border-primary ring-1 ring-primary/30 bg-primary/5' : 'border-border'
    )}
  >
    <div className="text-[11px] text-muted-foreground uppercase tracking-wide">{label}</div>
    <div className="text-xl font-bold mt-0.5">{value}</div>
  </button>
);

const ApplicationDetailSheet: React.FC<{ application?: HRApplication; onClose: () => void }> = ({ application, onClose }) => {
  const { data: answers = [] } = useHRApplicationAnswers(application?.id);
  const { data: assessments = [] } = useHRApplicationAssessments(application?.id);
  const addNote = useAddAssessmentNote();
  const updateApp = useUpdateApplication();
  const [note, setNote] = useState('');
  const [score, setScore] = useState<string>('');

  if (!application) return null;

  return (
    <Sheet open={!!application} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-lg">{application.full_name}</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-5">
          {/* Basic info */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Basic Info</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm">
              <Info label="Email" value={application.email} />
              <Info label="Phone" value={application.phone} />
              <Info label="College" value={application.college || '—'} />
              <Info label="Degree" value={application.degree || '—'} />
              <Info label="Role" value={application.role || '—'} />
              <Info label="Applied" value={format(new Date(application.created_at), 'dd MMM yyyy, HH:mm')} />
              <div className="col-span-2">
                <div className="text-xs text-muted-foreground mb-1">Resume / CV</div>
                {application.resume_url ? (
                  <StorageRefLink
                    storageRef={application.resume_url}
                    className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    📎 View / Download Resume
                  </StorageRefLink>
                ) : (
                  <span className="text-sm text-muted-foreground">Not attached</span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Status */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Status Workflow</CardTitle></CardHeader>
            <CardContent className="flex items-center gap-3">
              <Badge variant="outline" className={cn(APPLICATION_STATUS_COLORS[application.status])}>
                {APPLICATION_STATUS_LABELS[application.status]}
              </Badge>
              <Select
                value={application.status}
                onValueChange={(v) => updateApp.mutate({ id: application.id, patch: { status: v as ApplicationStatus } })}
              >
                <SelectTrigger className="h-8 w-[180px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUSES.map(s => (
                    <SelectItem key={s} value={s}>{APPLICATION_STATUS_LABELS[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {application.ai_score !== null && application.ai_score !== undefined && (
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-1.5"><Star className="h-4 w-4" /> AI Evaluation</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">{Math.round(Number(application.ai_score))}</span>
                  <Badge variant="outline" className={cn(
                    application.ai_band === 'Strong' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                    application.ai_band === 'Average' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                    'bg-red-100 text-red-800 border-red-200'
                  )}>{application.ai_band}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {application.ai_insights && (
                  <div className="text-sm whitespace-pre-wrap rounded-md border bg-muted/30 p-3">{application.ai_insights}</div>
                )}
                {application.ai_keywords_matched && application.ai_keywords_matched.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {application.ai_keywords_matched.map((kw, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">{kw}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Answers */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-1.5"><FileText className="h-4 w-4" />Assessment Answers</CardTitle>
              <Badge variant="secondary" className="text-[10px]">{answers.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {answers.length === 0 && <div className="text-xs text-muted-foreground">No answers submitted.</div>}
              {answers.map(a => (
                <div key={a.id} className="space-y-1">
                  <div className="text-xs font-semibold text-muted-foreground">{a.question_label || a.question_key}</div>
                  <div className="text-sm whitespace-pre-wrap rounded-md border bg-muted/30 p-2.5">{a.answer_text || '—'}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Evaluation notes */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><Star className="h-4 w-4" /> Evaluation Notes</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-[1fr_100px_auto] gap-2">
                <Input placeholder="Add evaluation note…" value={note} onChange={e => setNote(e.target.value)} />
                <Input placeholder="Score" value={score} onChange={e => setScore(e.target.value)} type="number" />
                <Button
                  onClick={() => {
                    if (!note.trim()) return;
                    addNote.mutate(
                      { application_id: application.id, notes: note, score: score ? Number(score) : null },
                      { onSuccess: () => { setNote(''); setScore(''); } }
                    );
                  }}
                  disabled={addNote.isPending}
                >Add</Button>
              </div>
              <div className="space-y-2">
                {assessments.length === 0 && <div className="text-xs text-muted-foreground">No notes yet.</div>}
                {assessments.map(a => (
                  <div key={a.id} className="rounded-md border p-2.5 text-sm">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>{format(new Date(a.created_at), 'dd MMM yyyy, HH:mm')}</span>
                      {a.score !== null && <Badge variant="secondary" className="text-[10px]">Score: {a.score}</Badge>}
                    </div>
                    <div className="whitespace-pre-wrap">{a.notes}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </SheetContent>
    </Sheet>
  );
};

const Info: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className="text-sm">{value}</div>
  </div>
);

const SettingsDialog: React.FC = () => {
  const { data: settings } = useApplicationSettings();
  const upsert = useUpsertApplicationSettings();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    enabled: true,
    title: 'Internship Application',
    description: 'Apply for our internship program',
    email_subject: 'Application Received',
    email_body: 'Hi {{name}},\n\nThank you for applying. Our HR team will review your application and get back to you shortly.\n\nBest regards,\nHR Team',
    company_name: '',
    tagline: '',
    logo_url: '',
    banner_url: '',
    primary_color: '#6366F1',
    accent_color: '#8B5CF6',
    font_family: 'Inter',
    hr_notification_email: 'hr@cybaemtech.com',
  });

  React.useEffect(() => {
    if (!settings) return;
    setForm({
      enabled: settings.enabled,
      title: settings.title || '',
      description: settings.description || '',
      email_subject: settings.email_subject || '',
      email_body: settings.email_body || '',
      company_name: settings.company_name || '',
      tagline: settings.tagline || '',
      logo_url: settings.logo_url || '',
      banner_url: settings.banner_url || '',
      primary_color: settings.primary_color || '#6366F1',
      accent_color: settings.accent_color || '#8B5CF6',
      font_family: settings.font_family || 'Inter',
      hr_notification_email: (settings as any).hr_notification_email || 'hr@cybaemtech.com',
    });
  }, [settings]);

  const handleSave = () => {
    upsert.mutate({ ...form } as any, { onSuccess: () => setOpen(false) });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <SettingsIcon className="h-3.5 w-3.5" /> Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Application Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="text-sm font-medium">Accepting applications</div>
              <div className="text-xs text-muted-foreground">Disable to take the public link offline.</div>
            </div>
            <Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />
          </div>
          <div className="space-y-2">
            <Label>Form title</Label>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div className="rounded-md border p-3 space-y-3">
            <div className="text-sm font-semibold">Branding</div>
            <p className="text-xs text-muted-foreground -mt-2">Customize how the public application page looks for candidates.</p>
            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Company name</Label><Input value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Tagline</Label><Input value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Logo URL</Label><Input value={form.logo_url} onChange={e => setForm({ ...form, logo_url: e.target.value })} placeholder="https://…" /></div>
              <div className="space-y-1.5"><Label>Banner URL</Label><Input value={form.banner_url} onChange={e => setForm({ ...form, banner_url: e.target.value })} placeholder="https://…" /></div>
              <div className="space-y-1.5"><Label>Primary color</Label><Input type="color" value={form.primary_color} onChange={e => setForm({ ...form, primary_color: e.target.value })} className="h-10 p-1" /></div>
              <div className="space-y-1.5"><Label>Accent color</Label><Input type="color" value={form.accent_color} onChange={e => setForm({ ...form, accent_color: e.target.value })} className="h-10 p-1" /></div>
              <div className="space-y-1.5 md:col-span-2"><Label>Font family</Label><Input value={form.font_family} onChange={e => setForm({ ...form, font_family: e.target.value })} placeholder="Inter, sans-serif" /></div>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Confirmation email subject</Label>
              <Input value={form.email_subject} onChange={e => setForm({ ...form, email_subject: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>HR notification email</Label>
              <Input
                type="email"
                value={form.hr_notification_email}
                onChange={e => setForm({ ...form, hr_notification_email: e.target.value })}
                placeholder="hr@yourcompany.com"
              />
              <p className="text-[11px] text-muted-foreground">Internal alerts for new applications are sent here.</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirmation email body</Label>
            <Textarea value={form.email_body} onChange={e => setForm({ ...form, email_body: e.target.value })} rows={5} />
            <p className="text-[11px] text-muted-foreground">Use <code>{'{{name}}'}</code> as a placeholder for candidate name.</p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={upsert.isPending}>Save</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HRApplicationsTab;
