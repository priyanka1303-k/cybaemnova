import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { FileText, Plus, Eye, Send, Download, Trash2, Printer, Building2, User, Briefcase, MapPin, Calendar, IndianRupee, Users } from 'lucide-react';
import { useOfferLetters, useOfferTemplates, DEFAULT_OFFER_TEMPLATE, OFFER_STATUS_COLORS, OfferLetter } from '@/hooks/useOfferLetters';
import { useHRCandidates } from '@/hooks/useHRModule';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { previewOfferLetter, downloadOfferLetterPdf, OfferLetterPdfData } from '@/lib/offerLetterPdf';
import { useToast } from '@/hooks/use-toast';

const OfferLetterManager: React.FC = () => {
  const { data: offers = [], create, update } = useOfferLetters();
  const { data: templates = [], create: createTemplate, remove: removeTemplate } = useOfferTemplates();
  const { data: candidates = [] } = useHRCandidates();
  const { fillTemplate } = useOfferLetters();
  const { companyInfo } = useOrganizationSettings();
  const { toast } = useToast();

  const [showCreate, setShowCreate] = useState(false);
  const [showPreview, setShowPreview] = useState<OfferLetter | null>(null);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [templateForm, setTemplateForm] = useState({ template_name: '', template_content: DEFAULT_OFFER_TEMPLATE });
  const [tab, setTab] = useState('letters');

  const eligibleCandidates = candidates.filter(c =>
    ['candidate_selected', 'offer_sent', 'offer_accepted'].includes(c.recruitment_status)
  );

  const [form, setForm] = useState({
    candidate_id: '',
    job_title: '',
    department: '',
    salary_ctc: '',
    joining_date: '',
    location: '',
    reporting_manager: '',
    template_id: '',
    signatory_name: '',
    signatory_designation: 'HR Manager',
  });

  const selectedCandidate = candidates.find(c => c.id === form.candidate_id);

  const buildPdfData = (offer: OfferLetter): OfferLetterPdfData => ({
    candidateName: offer.candidate_name,
    jobTitle: offer.job_title,
    department: offer.department || undefined,
    salaryCTC: offer.salary_ctc ? `₹${Number(offer.salary_ctc).toLocaleString('en-IN')}` : undefined,
    joiningDate: offer.joining_date ? format(parseISO(offer.joining_date), 'dd MMM yyyy') : undefined,
    location: offer.location || undefined,
    reportingManager: offer.reporting_manager || undefined,
    letterContent: offer.letter_content || '',
    companyName: companyInfo?.name || 'Company',
    companyLogo: companyInfo?.logo_url || undefined,
    companyAddress: companyInfo?.address || undefined,
    companyEmail: companyInfo?.email || undefined,
    companyPhone: companyInfo?.phone || undefined,
    companyWebsite: companyInfo?.website || undefined,
    brandColor: companyInfo?.brand_color || undefined,
  });

  // Live preview content for create form
  const livePreviewContent = useMemo(() => {
    const templateContent = form.template_id
      ? templates.find(t => t.id === form.template_id)?.template_content || DEFAULT_OFFER_TEMPLATE
      : DEFAULT_OFFER_TEMPLATE;

    return fillTemplate(templateContent, {
      candidate_name: selectedCandidate?.full_name || '{{candidate_name}}',
      job_title: form.job_title || '{{job_title}}',
      department: form.department || '{{department}}',
      salary_ctc: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : '{{salary_ctc}}',
      joining_date: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : '{{joining_date}}',
      location: form.location || '{{location}}',
      reporting_manager: form.reporting_manager || '{{reporting_manager}}',
      company_name: companyInfo?.name || '{{company_name}}',
    });
  }, [form, selectedCandidate, templates, companyInfo]);

  const handleCreate = () => {
    const templateContent = form.template_id
      ? templates.find(t => t.id === form.template_id)?.template_content || DEFAULT_OFFER_TEMPLATE
      : DEFAULT_OFFER_TEMPLATE;

    const filledContent = fillTemplate(templateContent, {
      candidate_name: selectedCandidate?.full_name || '',
      job_title: form.job_title,
      department: form.department,
      salary_ctc: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : '',
      joining_date: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : '',
      location: form.location,
      reporting_manager: form.reporting_manager,
      company_name: companyInfo?.name || '',
    });

    create.mutate({
      candidate_id: form.candidate_id,
      job_opening_id: selectedCandidate?.job_opening_id || null,
      candidate_name: selectedCandidate?.full_name || '',
      job_title: form.job_title,
      department: form.department,
      salary_ctc: form.salary_ctc ? +form.salary_ctc : null,
      joining_date: form.joining_date || null,
      location: form.location || null,
      reporting_manager: form.reporting_manager || null,
      template_id: form.template_id || null,
      letter_content: filledContent,
      status: 'draft',
    }, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ candidate_id: '', job_title: '', department: '', salary_ctc: '', joining_date: '', location: '', reporting_manager: '', template_id: '', signatory_name: '', signatory_designation: 'HR Manager' });
        toast({ title: 'Offer letter generated successfully' });
      },
    });
  };

  const handleSaveTemplate = () => {
    if (!templateForm.template_name) return;
    createTemplate.mutate(templateForm, {
      onSuccess: () => {
        setShowTemplateForm(false);
        setTemplateForm({ template_name: '', template_content: DEFAULT_OFFER_TEMPLATE });
      },
    });
  };

  const handleStatusChange = (offer: OfferLetter, newStatus: string) => {
    const updateData: Record<string, any> = { status: newStatus };
    if (newStatus === 'sent') updateData.sent_at = new Date().toISOString();
    if (newStatus === 'accepted') updateData.accepted_at = new Date().toISOString();
    if (newStatus === 'rejected') updateData.rejected_at = new Date().toISOString();
    update.mutate({ id: offer.id, ...updateData });
  };

  const handlePreviewPdf = (offer: OfferLetter) => {
    try {
      previewOfferLetter(buildPdfData(offer));
    } catch {
      toast({ title: 'Failed to generate preview', variant: 'destructive' });
    }
  };

  const handleDownloadPdf = (offer: OfferLetter) => {
    try {
      downloadOfferLetterPdf(buildPdfData(offer));
      toast({ title: 'PDF generated', description: 'Use the print dialog to save as PDF' });
    } catch {
      toast({ title: 'Failed to generate PDF', variant: 'destructive' });
    }
  };

  // Stats
  const stats = useMemo(() => ({
    total: offers.length,
    draft: offers.filter(o => o.status === 'draft').length,
    sent: offers.filter(o => o.status === 'sent').length,
    accepted: offers.filter(o => o.status === 'accepted').length,
    rejected: offers.filter(o => o.status === 'rejected').length,
  }), [offers]);

  return (
    <div className="space-y-4 mt-4">
      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'text-foreground' },
          { label: 'Draft', value: stats.draft, color: 'text-muted-foreground' },
          { label: 'Sent', value: stats.sent, color: 'text-blue-600' },
          { label: 'Accepted', value: stats.accepted, color: 'text-green-600' },
          { label: 'Rejected', value: stats.rejected, color: 'text-destructive' },
        ].map(s => (
          <Card key={s.label} className="border-border/40">
            <CardContent className="p-3 text-center">
              <p className={cn('text-xl font-bold', s.color)}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <TabsList className="h-8">
            <TabsTrigger value="letters" className="text-xs px-3">Offer Letters</TabsTrigger>
            <TabsTrigger value="templates" className="text-xs px-3">Templates</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            {tab === 'letters' && (
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="w-3 h-3 mr-1" />Generate Offer
              </Button>
            )}
            {tab === 'templates' && (
              <Button size="sm" onClick={() => setShowTemplateForm(true)}>
                <Plus className="w-3 h-3 mr-1" />New Template
              </Button>
            )}
          </div>
        </div>

        <TabsContent value="letters">
          {offers.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">
              <FileText className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              No offer letters generated yet. Click "Generate Offer" to create one.
            </CardContent></Card>
          ) : (
            <div className="space-y-2">
              {offers.map(offer => (
                <Card key={offer.id} className="border border-border/40 hover:shadow-sm transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-muted-foreground shrink-0" />
                          <p className="font-semibold text-sm text-foreground">{offer.candidate_name}</p>
                          <Badge className={cn('text-[10px] shrink-0', OFFER_STATUS_COLORS[offer.status])}>
                            {offer.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{offer.job_title}</span>
                          {offer.department && <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{offer.department}</span>}
                          {offer.salary_ctc && <span className="flex items-center gap-1"><IndianRupee className="w-3 h-3" />₹{Number(offer.salary_ctc).toLocaleString('en-IN')}</span>}
                          {offer.joining_date && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(parseISO(offer.joining_date), 'dd MMM yyyy')}</span>}
                          {offer.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{offer.location}</span>}
                        </div>
                      </div>
                    </div>
                    <Separator className="my-2.5" />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowPreview(offer)}>
                        <Eye className="w-3 h-3 mr-1" />Preview
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handlePreviewPdf(offer)}>
                        <Printer className="w-3 h-3 mr-1" />Print Preview
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleDownloadPdf(offer)}>
                        <Download className="w-3 h-3 mr-1" />Download PDF
                      </Button>
                      {offer.status === 'draft' && (
                        <Button size="sm" className="h-7 text-xs" onClick={() => handleStatusChange(offer, 'sent')}>
                          <Send className="w-3 h-3 mr-1" />Mark Sent
                        </Button>
                      )}
                      {offer.status === 'sent' && (
                        <>
                          <Button size="sm" variant="success" className="h-7 text-xs" onClick={() => handleStatusChange(offer, 'accepted')}>
                            Accept
                          </Button>
                          <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => handleStatusChange(offer, 'rejected')}>
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="templates">
          {templates.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">
              <FileText className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              No templates created. Create your first offer template.
            </CardContent></Card>
          ) : (
            <div className="space-y-2">
              {templates.map(t => (
                <Card key={t.id} className="border border-border/40">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground">{t.template_name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{t.template_content.substring(0, 120)}...</p>
                    </div>
                    <Button size="sm" variant="ghost" className="h-7 text-destructive shrink-0" onClick={() => removeTemplate.mutate(t.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ─── Create Offer Dialog (Split pane: Form + Live Preview) ─── */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-5xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Generate Offer Letter
            </DialogTitle>
          </DialogHeader>
          <div className="grid md:grid-cols-2 gap-0 h-[75vh]">
            {/* Left: Form */}
            <ScrollArea className="border-r border-border/40 p-5">
              <div className="space-y-4 pr-2">
                <div>
                  <Label className="flex items-center gap-1.5 mb-1.5"><User className="w-3.5 h-3.5" />Candidate *</Label>
                  <Select value={form.candidate_id} onValueChange={v => {
                    const c = candidates.find(cd => cd.id === v);
                    setForm(f => ({
                      ...f,
                      candidate_id: v,
                      job_title: c?.job_opening?.title || f.job_title,
                      department: c?.job_opening?.department || f.department,
                      salary_ctc: c?.offer_amount?.toString() || f.salary_ctc,
                      joining_date: c?.joining_date?.split('T')[0] || f.joining_date,
                    }));
                  }}>
                    <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                    <SelectContent>
                      {eligibleCandidates.length === 0 && <SelectItem value="_none" disabled>No eligible candidates</SelectItem>}
                      {eligibleCandidates.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {templates.length > 0 && (
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><FileText className="w-3.5 h-3.5" />Template</Label>
                    <Select value={form.template_id} onValueChange={v => setForm(f => ({ ...f, template_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Default template" /></SelectTrigger>
                      <SelectContent>
                        {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.template_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Separator />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><Briefcase className="w-3.5 h-3.5" />Job Title *</Label>
                    <Input value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} placeholder="e.g. Software Engineer" />
                  </div>
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><Building2 className="w-3.5 h-3.5" />Department</Label>
                    <Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Engineering" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><IndianRupee className="w-3.5 h-3.5" />Salary (CTC ₹)</Label>
                    <Input type="number" value={form.salary_ctc} onChange={e => setForm(f => ({ ...f, salary_ctc: e.target.value }))} placeholder="e.g. 1200000" />
                  </div>
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><Calendar className="w-3.5 h-3.5" />Joining Date</Label>
                    <Input type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><MapPin className="w-3.5 h-3.5" />Location</Label>
                    <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Bangalore" />
                  </div>
                  <div>
                    <Label className="flex items-center gap-1.5 mb-1.5"><Users className="w-3.5 h-3.5" />Reporting Manager</Label>
                    <Input value={form.reporting_manager} onChange={e => setForm(f => ({ ...f, reporting_manager: e.target.value }))} placeholder="e.g. John Doe" />
                  </div>
                </div>

                <Separator />
                <p className="text-xs font-medium text-muted-foreground">Signatory Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="mb-1.5">Signatory Name</Label>
                    <Input value={form.signatory_name} onChange={e => setForm(f => ({ ...f, signatory_name: e.target.value }))} placeholder="Authorized signatory" />
                  </div>
                  <div>
                    <Label className="mb-1.5">Designation</Label>
                    <Input value={form.signatory_designation} onChange={e => setForm(f => ({ ...f, signatory_designation: e.target.value }))} />
                  </div>
                </div>

                <Button onClick={handleCreate} disabled={!form.candidate_id || !form.job_title || create.isPending} className="w-full mt-4">
                  {create.isPending ? 'Generating...' : 'Generate Offer Letter'}
                </Button>
              </div>
            </ScrollArea>

            {/* Right: Live Preview */}
            <ScrollArea className="bg-muted/30">
              <div className="p-5">
                <p className="text-xs font-medium text-muted-foreground mb-3 flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" />Live Preview</p>
                <div className="bg-white dark:bg-card rounded-lg border shadow-sm p-6 min-h-[400px]">
                  {/* Mini header */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b-2" style={{ borderColor: companyInfo?.brand_color || 'hsl(var(--primary))' }}>
                    <div className="flex items-center gap-2">
                      {companyInfo?.logo_url && <img src={companyInfo.logo_url} alt="" className="h-8 object-contain" />}
                      <span className="font-bold text-sm" style={{ color: companyInfo?.brand_color || 'hsl(var(--primary))' }}>{companyInfo?.name || 'Company'}</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground text-right leading-relaxed">
                      {companyInfo?.address && <div>{companyInfo.address}</div>}
                      {companyInfo?.email && <div>{companyInfo.email}</div>}
                    </div>
                  </div>
                  <div className="text-center py-2 mb-3 text-xs font-bold tracking-[2px] uppercase text-white rounded" style={{ backgroundColor: companyInfo?.brand_color || 'hsl(var(--primary))' }}>
                    Offer Letter
                  </div>
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground">
                      {livePreviewContent}
                    </pre>
                  </div>
                  {(form.job_title || form.department || form.salary_ctc || form.joining_date || form.location || form.reporting_manager) && (
                    <div className="mt-4 border rounded overflow-hidden text-xs">
                      {[
                        { label: 'Position', value: form.job_title },
                        { label: 'Department', value: form.department },
                        { label: 'Annual CTC', value: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : '' },
                        { label: 'Joining Date', value: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : '' },
                        { label: 'Location', value: form.location },
                        { label: 'Reporting Manager', value: form.reporting_manager },
                      ].filter(r => r.value).map(r => (
                        <div key={r.label} className="flex border-b last:border-b-0">
                          <div className="w-1/3 bg-muted/50 px-3 py-1.5 font-medium">{r.label}</div>
                          <div className="w-2/3 px-3 py-1.5">{r.value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-8 pt-4">
                    <div className="w-32 border-t border-muted-foreground/30 mb-1" />
                    <p className="text-xs font-semibold">{form.signatory_name || 'Authorized Signatory'}</p>
                    <p className="text-[10px] text-muted-foreground">{form.signatory_designation || 'HR Department'}</p>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── Template Form Dialog ─── */}
      <Dialog open={showTemplateForm} onOpenChange={setShowTemplateForm}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create Offer Template</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Template Name *</Label>
              <Input value={templateForm.template_name} onChange={e => setTemplateForm(f => ({ ...f, template_name: e.target.value }))} placeholder="e.g. Standard Offer" />
            </div>
            <div>
              <Label>Template Content</Label>
              <div className="flex flex-wrap gap-1 my-1.5">
                {['candidate_name', 'job_title', 'department', 'salary_ctc', 'joining_date', 'location', 'reporting_manager', 'company_name'].map(p => (
                  <Badge key={p} variant="secondary" className="text-[10px] cursor-pointer" onClick={() => {
                    setTemplateForm(f => ({ ...f, template_content: f.template_content + `{{${p}}}` }));
                  }}>
                    {`{{${p}}}`}
                  </Badge>
                ))}
              </div>
              <Textarea value={templateForm.template_content} onChange={e => setTemplateForm(f => ({ ...f, template_content: e.target.value }))} rows={14} className="text-xs font-mono" />
            </div>
            <Button onClick={handleSaveTemplate} disabled={!templateForm.template_name || createTemplate.isPending} className="w-full">
              {createTemplate.isPending ? 'Saving...' : 'Save Template'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── Preview Dialog (Branded) ─── */}
      <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-3 border-b">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              Offer Letter Preview — {showPreview?.candidate_name}
            </DialogTitle>
          </DialogHeader>
          {showPreview && (
            <ScrollArea className="max-h-[75vh]">
              <div className="p-6">
                <div className="bg-white dark:bg-card rounded-lg border shadow-sm p-8 max-w-[700px] mx-auto">
                  {/* Branded Header */}
                  <div className="flex items-center justify-between pb-4 mb-5 border-b-[3px]" style={{ borderColor: companyInfo?.brand_color || 'hsl(var(--primary))' }}>
                    <div className="flex items-center gap-3">
                      {companyInfo?.logo_url && <img src={companyInfo.logo_url} alt="" className="h-10 object-contain" />}
                      <span className="font-bold text-lg" style={{ color: companyInfo?.brand_color || 'hsl(var(--primary))' }}>{companyInfo?.name || 'Company'}</span>
                    </div>
                    <div className="text-xs text-muted-foreground text-right leading-relaxed">
                      {companyInfo?.address && <div>{companyInfo.address}</div>}
                      {companyInfo?.email && <div>{companyInfo.email}</div>}
                      {companyInfo?.phone && <div>{companyInfo.phone}</div>}
                      {companyInfo?.website && <div>{companyInfo.website}</div>}
                    </div>
                  </div>

                  {/* Title */}
                  <div className="text-center py-2.5 mb-5 font-bold tracking-[3px] uppercase text-white rounded text-sm" style={{ backgroundColor: companyInfo?.brand_color || 'hsl(var(--primary))' }}>
                    Offer Letter
                  </div>

                  {/* Date */}
                  <p className="text-xs text-muted-foreground text-right mb-4">
                    Date: {format(parseISO(showPreview.created_at), 'dd MMMM yyyy')}
                  </p>

                  {/* Content */}
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">
                      {showPreview.letter_content}
                    </pre>
                  </div>

                  {/* Details Table */}
                  {(showPreview.department || showPreview.salary_ctc || showPreview.joining_date || showPreview.location || showPreview.reporting_manager) && (
                    <div className="mt-5 border rounded-lg overflow-hidden text-sm">
                      {[
                        { label: 'Position', value: showPreview.job_title },
                        { label: 'Department', value: showPreview.department },
                        { label: 'Annual CTC', value: showPreview.salary_ctc ? `₹${Number(showPreview.salary_ctc).toLocaleString('en-IN')}` : '' },
                        { label: 'Joining Date', value: showPreview.joining_date ? format(parseISO(showPreview.joining_date), 'dd MMM yyyy') : '' },
                        { label: 'Location', value: showPreview.location },
                        { label: 'Reporting Manager', value: showPreview.reporting_manager },
                      ].filter(r => r.value).map(r => (
                        <div key={r.label} className="flex border-b last:border-b-0">
                          <div className="w-1/3 bg-muted/50 px-4 py-2 font-semibold">{r.label}</div>
                          <div className="w-2/3 px-4 py-2">{r.value}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Signature */}
                  <div className="mt-10 pt-4">
                    <div className="w-40 border-t border-muted-foreground/40 mb-1.5" />
                    <p className="font-bold text-sm">Authorized Signatory</p>
                    <p className="text-xs text-muted-foreground">HR Department</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-1">{format(parseISO(showPreview.created_at), 'dd MMMM yyyy')}</p>
                  </div>

                  {/* Footer */}
                  <div className="mt-8 pt-3 border-t text-center text-[10px] text-muted-foreground">
                    <p>This is a confidential document intended only for the named recipient.</p>
                    <p>{companyInfo?.name}{companyInfo?.website ? ` | ${companyInfo.website}` : ''}{companyInfo?.email ? ` | ${companyInfo.email}` : ''}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-center gap-3 mt-5 pb-2">
                  <Button variant="outline" onClick={() => handlePreviewPdf(showPreview)}>
                    <Printer className="w-4 h-4 mr-1.5" />Print Preview
                  </Button>
                  <Button onClick={() => handleDownloadPdf(showPreview)}>
                    <Download className="w-4 h-4 mr-1.5" />Download PDF
                  </Button>
                  {showPreview.status === 'draft' && (
                    <Button variant="default" onClick={() => {
                      handleStatusChange(showPreview, 'sent');
                      setShowPreview(null);
                    }}>
                      <Send className="w-4 h-4 mr-1.5" />Send Offer
                    </Button>
                  )}
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OfferLetterManager;
