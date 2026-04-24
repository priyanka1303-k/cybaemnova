import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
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
import {
  FileText, Plus, Eye, Send, Download, Trash2, Printer, Building2,
  User, Briefcase, MapPin, Calendar, IndianRupee, Users, Mail,
  CheckCircle2, XCircle, Clock, FilePlus, Pencil,
} from 'lucide-react';
import { useOfferLetters, useOfferTemplates, DEFAULT_OFFER_TEMPLATE, PAID_INTERNSHIP_TEMPLATE, UNPAID_INTERNSHIP_TEMPLATE, OFFER_STATUS_COLORS, OfferLetter } from '@/hooks/useOfferLetters';
import { useHRCandidates } from '@/hooks/useHRModule';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { previewOfferLetter, downloadOfferLetterPdf, OfferLetterPdfData } from '@/lib/offerLetterPdf';
import { useToast } from '@/hooks/use-toast';

type CustomOfferField = { key: string; label: string; value: string };

/* ─── Helper: build PDF data from an offer ─── */
const useBuildPdfData = () => {
  const { companyInfo } = useOrganizationSettings();
  return (offer: OfferLetter, sigName?: string, sigDesig?: string): OfferLetterPdfData => ({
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
    signatoryName: sigName || undefined,
    signatoryDesignation: sigDesig || undefined,
    signatureDate: format(parseISO(offer.updated_at || offer.created_at), 'dd MMMM yyyy'),
  });
};

/* ═════════════════════════════════════════════════════
   Main Component — SaaS full-page layout
   ═════════════════════════════════════════════════════ */
const OfferLetterManager: React.FC = () => {
  const { data: offers = [], create, update } = useOfferLetters();
  const { data: templates = [], create: createTemplate, remove: removeTemplate } = useOfferTemplates();
  const { data: candidates = [] } = useHRCandidates();
  const { fillTemplate } = useOfferLetters();
  const { companyInfo } = useOrganizationSettings();
  const { toast } = useToast();
  const buildPdfData = useBuildPdfData();

  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingOffer, setEditingOffer] = useState<OfferLetter | null>(null);
  const [showPreview, setShowPreview] = useState<OfferLetter | null>(null);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [templateForm, setTemplateForm] = useState({ template_name: '', template_content: DEFAULT_OFFER_TEMPLATE });
  const [customFields, setCustomFields] = useState<CustomOfferField[]>([]);
  const [tab, setTab] = useState('letters');

  const eligibleCandidates = candidates.filter(c =>
    ['candidate_selected', 'offer_sent', 'offer_accepted'].includes(c.recruitment_status)
  );

  const [form, setForm] = useState({
    candidate_id: '', job_title: '', department: '', salary_ctc: '',
    joining_date: '', location: '', reporting_manager: '', template_id: '',
    signatory_name: '', signatory_designation: 'HR Manager',
  });

  const selectedCandidate = candidates.find(c => c.id === form.candidate_id);
  const brandColor = companyInfo?.brand_color || 'hsl(var(--primary))';
  const presetTemplates = [
    { id: '__paid_internship', template_name: 'Paid Internship Offer', template_content: PAID_INTERNSHIP_TEMPLATE },
    { id: '__unpaid_internship', template_name: 'Unpaid Internship Offer', template_content: UNPAID_INTERNSHIP_TEMPLATE },
  ];
  const allTemplates = [...presetTemplates, ...templates];
  const getTemplateContent = (templateId: string) => allTemplates.find(t => t.id === templateId)?.template_content || DEFAULT_OFFER_TEMPLATE;
  const customTemplateValues = customFields.reduce<Record<string, string>>((acc, field) => {
    const normalizedKey = field.key.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (normalizedKey) acc[normalizedKey] = field.value;
    return acc;
  }, {});

  /* ── Live preview content ── */
  const livePreviewContent = useMemo(() => {
    const tpl = form.template_id ? getTemplateContent(form.template_id) : DEFAULT_OFFER_TEMPLATE;
    return fillTemplate(tpl, {
      candidate_name: selectedCandidate?.full_name || editingOffer?.candidate_name || '{{candidate_name}}',
      job_title: form.job_title || '{{job_title}}',
      department: form.department || '{{department}}',
      salary_ctc: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : '{{salary_ctc}}',
      joining_date: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : '{{joining_date}}',
      location: form.location || '{{location}}',
      reporting_manager: form.reporting_manager || '{{reporting_manager}}',
      company_name: companyInfo?.name || '{{company_name}}',
      ...customTemplateValues,
    });
  }, [form, selectedCandidate, editingOffer, allTemplates, companyInfo, customFields]);

  /* ── Handlers ── */
  const resetForm = () => {
    setEditingOffer(null);
    setCustomFields([]);
    setForm({
    candidate_id: '', job_title: '', department: '', salary_ctc: '',
    joining_date: '', location: '', reporting_manager: '', template_id: '',
    signatory_name: '', signatory_designation: 'HR Manager',
    });
  };

  const handleCreate = () => {
    const tpl = form.template_id ? getTemplateContent(form.template_id) : DEFAULT_OFFER_TEMPLATE;
    const filled = fillTemplate(tpl, {
      candidate_name: selectedCandidate?.full_name || editingOffer?.candidate_name || '',
      job_title: form.job_title, department: form.department,
      salary_ctc: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : '',
      joining_date: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : '',
      location: form.location, reporting_manager: form.reporting_manager,
      company_name: companyInfo?.name || '',
      ...customTemplateValues,
    });
    const customFieldContent = customFields
      .filter(field => field.label.trim() && field.value.trim())
      .map(field => `\n• ${field.label.trim()}: ${field.value.trim()}`)
      .join('');
    const finalContent = customFieldContent ? `${filled}\n\nAdditional Details:${customFieldContent}` : filled;

    if (editingOffer) {
      update.mutate({
        id: editingOffer.id,
        candidate_id: form.candidate_id,
        candidate_name: selectedCandidate?.full_name || editingOffer.candidate_name,
        job_title: form.job_title,
        department: form.department || null,
        salary_ctc: form.salary_ctc ? +form.salary_ctc : null,
        joining_date: form.joining_date || null,
        location: form.location || null,
        reporting_manager: form.reporting_manager || null,
        template_id: form.template_id?.startsWith('__') ? null : form.template_id || null,
        letter_content: finalContent,
      }, {
        onSuccess: () => { resetForm(); setMode('list'); toast({ title: 'Offer letter updated successfully' }); },
      });
      return;
    }

    create.mutate({
      candidate_id: form.candidate_id,
      job_opening_id: selectedCandidate?.job_opening_id || null,
      candidate_name: selectedCandidate?.full_name || '',
      job_title: form.job_title, department: form.department,
      salary_ctc: form.salary_ctc ? +form.salary_ctc : null,
      joining_date: form.joining_date || null, location: form.location || null,
      reporting_manager: form.reporting_manager || null,
      template_id: form.template_id?.startsWith('__') ? null : form.template_id || null, letter_content: finalContent, status: 'draft',
    }, {
      onSuccess: () => { resetForm(); setMode('list'); toast({ title: 'Offer letter generated successfully' }); },
    });
  };

  const handleEditOffer = (offer: OfferLetter) => {
    setEditingOffer(offer);
    setForm({
      candidate_id: offer.candidate_id,
      job_title: offer.job_title || '',
      department: offer.department || '',
      salary_ctc: offer.salary_ctc ? String(offer.salary_ctc) : '',
      joining_date: offer.joining_date ? offer.joining_date.split('T')[0] : '',
      location: offer.location || '',
      reporting_manager: offer.reporting_manager || '',
      template_id: offer.template_id || '',
      signatory_name: '',
      signatory_designation: 'HR Manager',
    });
    setCustomFields([]);
    setMode('edit');
  };

  const handleStatusChange = (offer: OfferLetter, newStatus: string) => {
    const u: Record<string, any> = { status: newStatus };
    if (newStatus === 'sent') u.sent_at = new Date().toISOString();
    if (newStatus === 'accepted') u.accepted_at = new Date().toISOString();
    if (newStatus === 'rejected') u.rejected_at = new Date().toISOString();
    update.mutate({ id: offer.id, ...u });
  };

  const handlePreviewPdf = (offer: OfferLetter) => {
    try { previewOfferLetter(buildPdfData(offer)); } catch { toast({ title: 'Preview failed', variant: 'destructive' }); }
  };
  const handleDownloadPdf = (offer: OfferLetter) => {
    try { downloadOfferLetterPdf(buildPdfData(offer)); toast({ title: 'PDF generated — use print dialog to save' }); } catch { toast({ title: 'Download failed', variant: 'destructive' }); }
  };

  const handleSaveTemplate = () => {
    if (!templateForm.template_name) return;
    createTemplate.mutate(templateForm, { onSuccess: () => { setShowTemplateForm(false); setTemplateForm({ template_name: '', template_content: DEFAULT_OFFER_TEMPLATE }); } });
  };

  const addCustomField = () => setCustomFields(fields => [...fields, { key: '', label: '', value: '' }]);
  const updateCustomField = (index: number, updates: Partial<CustomOfferField>) => {
    setCustomFields(fields => fields.map((field, i) => {
      if (i !== index) return field;
      const next = { ...field, ...updates };
      if ('label' in updates && !field.key) {
        next.key = (updates.label || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      }
      return next;
    }));
  };
  const removeCustomField = (index: number) => setCustomFields(fields => fields.filter((_, i) => i !== index));

  /* ── Stats ── */
  const stats = useMemo(() => ({
    total: offers.length,
    draft: offers.filter(o => o.status === 'draft').length,
    sent: offers.filter(o => o.status === 'sent').length,
    accepted: offers.filter(o => o.status === 'accepted').length,
    rejected: offers.filter(o => o.status === 'rejected').length,
  }), [offers]);

  /* ── Detail rows for live preview table ── */
  const detailRows = [
    { label: 'Position', value: form.job_title },
    { label: 'Department', value: form.department },
    { label: 'Annual CTC', value: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : '' },
    { label: 'Joining Date', value: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : '' },
    { label: 'Location', value: form.location },
    { label: 'Reporting Manager', value: form.reporting_manager },
    ...customFields.map(field => ({ label: field.label, value: field.value })),
  ].filter(r => r.value);

  /* ══════════════════════ RENDER ══════════════════════ */

  // ── CREATE MODE: Full-page split layout ──
  if (mode !== 'list') {
    const activeCandidateName = selectedCandidate?.full_name || editingOffer?.candidate_name || '{{candidate_name}}';
    return (
      <div className="space-y-4 mt-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <FilePlus className="w-5 h-5 text-primary" />
              {editingOffer ? 'Edit Offer Letter' : 'Offer Letter Generator'}
            </h2>
            <p className="text-xs text-muted-foreground">Update candidate details — preview updates live on the right</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => { resetForm(); setMode('list'); }}>
            ← Back to Offers
          </Button>
        </div>

        {/* Split Pane */}
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          {/* ─── LEFT: Candidate Info Form ─── */}
          <Card className="border-border/50">
            <CardContent className="p-5 space-y-4">
              <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <User className="w-4 h-4 text-primary" /> Candidate Information
              </p>

              <div>
                <Label className="flex items-center gap-1.5 mb-1.5 text-xs"><User className="w-3 h-3" />Candidate *</Label>
                <Select value={form.candidate_id} onValueChange={v => {
                  const c = candidates.find(cd => cd.id === v);
                  setForm(f => ({
                    ...f, candidate_id: v,
                    job_title: c?.job_opening?.title || f.job_title,
                    department: c?.job_opening?.department || f.department,
                    salary_ctc: c?.offer_amount?.toString() || f.salary_ctc,
                    joining_date: c?.joining_date?.split('T')[0] || f.joining_date,
                  }));
                }}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select candidate" /></SelectTrigger>
                  <SelectContent>
                    {(editingOffer ? candidates : eligibleCandidates).length === 0 && <SelectItem value="_none" disabled>No eligible candidates</SelectItem>}
                    {(editingOffer ? candidates : eligibleCandidates).map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {allTemplates.length > 0 && (
                <div>
                  <Label className="flex items-center gap-1.5 mb-1.5 text-xs"><FileText className="w-3 h-3" />Template</Label>
                  <Select value={form.template_id} onValueChange={v => setForm(f => ({ ...f, template_id: v }))}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Default template" /></SelectTrigger>
                    <SelectContent>
                      {allTemplates.map(t => <SelectItem key={t.id} value={t.id}>{t.template_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Separator />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="flex items-center gap-1.5 mb-1 text-xs"><Briefcase className="w-3 h-3" />Job Title *</Label>
                  <Input className="h-9" value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} placeholder="e.g. Software Engineer" />
                </div>
                <div>
                  <Label className="flex items-center gap-1.5 mb-1 text-xs"><Building2 className="w-3 h-3" />Department</Label>
                  <Input className="h-9" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Engineering" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="flex items-center gap-1.5 mb-1 text-xs"><IndianRupee className="w-3 h-3" />Salary (CTC ₹)</Label>
                  <Input className="h-9" type="number" value={form.salary_ctc} onChange={e => setForm(f => ({ ...f, salary_ctc: e.target.value }))} placeholder="e.g. 1200000" />
                </div>
                <div>
                  <Label className="flex items-center gap-1.5 mb-1 text-xs"><Calendar className="w-3 h-3" />Joining Date</Label>
                  <Input className="h-9" type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="flex items-center gap-1.5 mb-1 text-xs"><MapPin className="w-3 h-3" />Location</Label>
                  <Input className="h-9" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Bangalore" />
                </div>
                <div>
                  <Label className="flex items-center gap-1.5 mb-1 text-xs"><Users className="w-3 h-3" />Reporting Manager</Label>
                  <Input className="h-9" value={form.reporting_manager} onChange={e => setForm(f => ({ ...f, reporting_manager: e.target.value }))} placeholder="e.g. John Doe" />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-muted-foreground">Custom Fields</p>
                  <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={addCustomField}>
                    <Plus className="w-3 h-3 mr-1" />Add Field
                  </Button>
                </div>
                {customFields.map((field, index) => {
                  const placeholderKey = field.key.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
                  return (
                    <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                      <div>
                        <Label className="mb-1 text-xs">Field Name</Label>
                        <Input className="h-9" value={field.label} onChange={e => updateCustomField(index, { label: e.target.value })} placeholder="e.g. Internship Duration" />
                        {placeholderKey && <p className="text-[10px] text-muted-foreground mt-0.5">{`{{${placeholderKey}}}`}</p>}
                      </div>
                      <div>
                        <Label className="mb-1 text-xs">Value</Label>
                        <Input className="h-9" value={field.value} onChange={e => updateCustomField(index, { value: e.target.value })} placeholder="e.g. 6 months" />
                      </div>
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => removeCustomField(index)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              <Separator />
              <p className="text-xs font-semibold text-muted-foreground">Signatory Details</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-1 text-xs">Signatory Name</Label>
                  <Input className="h-9" value={form.signatory_name} onChange={e => setForm(f => ({ ...f, signatory_name: e.target.value }))} placeholder="Authorized signatory" />
                </div>
                <div>
                  <Label className="mb-1 text-xs">Designation</Label>
                  <Input className="h-9" value={form.signatory_designation} onChange={e => setForm(f => ({ ...f, signatory_designation: e.target.value }))} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-2">
                <Button onClick={handleCreate} disabled={!form.candidate_id || !form.job_title || create.isPending || update.isPending} className="w-full">
                  <Eye className="w-4 h-4 mr-1.5" />
                  {create.isPending || update.isPending ? 'Saving...' : editingOffer ? 'Update Offer Letter' : 'Generate & Preview'}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="w-full" disabled={!form.candidate_id || !form.job_title} onClick={() => {
                    const pdfData: OfferLetterPdfData = {
                      candidateName: selectedCandidate?.full_name || editingOffer?.candidate_name || form.job_title,
                      jobTitle: form.job_title, department: form.department || undefined,
                      salaryCTC: form.salary_ctc ? `₹${Number(form.salary_ctc).toLocaleString('en-IN')}` : undefined,
                      joiningDate: form.joining_date ? format(new Date(form.joining_date), 'dd MMM yyyy') : undefined,
                      location: form.location || undefined, reportingManager: form.reporting_manager || undefined,
                      companyName: companyInfo?.name || 'Company', companyLogo: companyInfo?.logo_url || undefined,
                      companyAddress: companyInfo?.address || undefined, companyEmail: companyInfo?.email || undefined,
                      companyPhone: companyInfo?.phone || undefined, companyWebsite: companyInfo?.website || undefined,
                      brandColor: companyInfo?.brand_color || undefined,
                      signatoryName: form.signatory_name || undefined, signatoryDesignation: form.signatory_designation || undefined,
                    };
                    downloadOfferLetterPdf(pdfData);
                  }}>
                    <Download className="w-4 h-4 mr-1.5" />Download PDF
                  </Button>
                  <Button variant="outline" className="w-full" disabled>
                    <Mail className="w-4 h-4 mr-1.5" />Send Email
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ─── RIGHT: Live Preview Panel ─── */}
          <Card className="border-border/50 overflow-hidden">
            <div className="px-4 py-2.5 bg-muted/40 border-b flex items-center gap-2">
              <Eye className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground">Live PDF Preview</span>
            </div>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[72vh]">
                <div className="p-5">
                  <div className="bg-white dark:bg-card border rounded-lg shadow-sm mx-auto" style={{ maxWidth: 620 }}>
                    {/* Header */}
                    <div className="flex items-start justify-between p-5 pb-3 border-b-[3px]" style={{ borderColor: brandColor }}>
                      <div className="flex items-center gap-3">
                        {companyInfo?.logo_url && <img src={companyInfo.logo_url} alt="" className="h-9 object-contain" />}
                        <span className="font-bold text-base" style={{ color: brandColor }}>{companyInfo?.name || 'Company'}</span>
                      </div>
                      <div className="text-[10px] text-muted-foreground text-right leading-relaxed">
                        {companyInfo?.address && <div>{companyInfo.address}</div>}
                        {companyInfo?.email && <div>{companyInfo.email}</div>}
                        {companyInfo?.phone && <div>{companyInfo.phone}</div>}
                        {companyInfo?.website && <div>{companyInfo.website}</div>}
                      </div>
                    </div>

                    {/* Title */}
                    <div className="text-center py-2 text-xs font-bold tracking-[3px] uppercase text-white" style={{ backgroundColor: brandColor }}>
                      Offer Letter
                    </div>

                    {/* Date */}
                    <div className="text-right px-5 pt-3 text-[10px] text-muted-foreground">
                      Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </div>

                    {/* Body */}
                    <div className="px-5 py-3 text-xs leading-relaxed text-foreground">
                      <p className="mb-2">Dear <strong>{activeCandidateName}</strong>,</p>
                      <p className="mb-2">
                        We are pleased to offer you the position of{' '}
                        <strong>{form.job_title || '{{job_title}}'}</strong> at{' '}
                        <strong>{companyInfo?.name || '{{company_name}}'}</strong>.
                      </p>

                      {/* Details Table */}
                      {detailRows.length > 0 && (
                        <div className="my-3 border rounded overflow-hidden">
                          {detailRows.map(r => (
                            <div key={r.label} className="flex border-b last:border-b-0">
                              <div className="w-2/5 bg-muted/50 px-3 py-1.5 font-semibold text-[11px]">{r.label}</div>
                              <div className="w-3/5 px-3 py-1.5 text-[11px]">{r.value}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {form.salary_ctc && (
                        <p className="mb-2">
                          <strong>Compensation:</strong> Your total CTC will be{' '}
                          <strong>₹{Number(form.salary_ctc).toLocaleString('en-IN')}</strong> per annum.
                        </p>
                      )}

                      <div className="mb-2">
                        <strong>Terms & Conditions:</strong>
                        <ul className="ml-4 mt-1 space-y-0.5 list-disc text-[10px] text-muted-foreground">
                          <li>Subject to company policies and guidelines</li>
                          <li>Confidentiality of proprietary information must be maintained</li>
                          <li>Probation period applicable</li>
                        </ul>
                      </div>

                      <p className="italic text-muted-foreground mt-3">
                        We look forward to having you as a valuable member of our team.
                      </p>
                    </div>

                    {/* Signature */}
                    <div className="px-5 pb-5 pt-3">
                      <p className="text-[10px] text-muted-foreground mb-1">Regards,</p>
                      <div className="w-28 border-t border-muted-foreground/30 mb-1 mt-4" />
                      <p className="text-xs font-bold">{form.signatory_name || 'Authorized Signatory'}</p>
                      <p className="text-[10px] text-muted-foreground">{form.signatory_designation}</p>
                    </div>

                    {/* Footer bar */}
                    <div className="text-center py-2 text-[9px] text-white rounded-b-lg" style={{ backgroundColor: brandColor }}>
                      {companyInfo?.name || 'Company'}{companyInfo?.website ? ` | ${companyInfo.website}` : ''}{companyInfo?.email ? ` | ${companyInfo.email}` : ''}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ── LIST MODE ──
  return (
    <div className="space-y-4 mt-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: stats.total, icon: FileText, color: 'text-foreground' },
          { label: 'Draft', value: stats.draft, icon: Clock, color: 'text-muted-foreground' },
          { label: 'Sent', value: stats.sent, icon: Send, color: 'text-blue-600' },
          { label: 'Accepted', value: stats.accepted, icon: CheckCircle2, color: 'text-green-600' },
          { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-destructive' },
        ].map(s => (
          <Card key={s.label} className="border-border/40">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={cn('p-2 rounded-lg bg-muted/50', s.color)}>
                <s.icon className="w-4 h-4" />
              </div>
              <div>
                <p className={cn('text-xl font-bold leading-none', s.color)}>{s.value}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
              </div>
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
              <Button size="sm" onClick={() => setMode('create')}>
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

        {/* Letters Tab */}
        <TabsContent value="letters">
          {offers.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-16 text-center text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm font-medium">No offer letters yet</p>
                <p className="text-xs mt-1">Click "Generate Offer" to create your first branded offer letter</p>
                <Button size="sm" className="mt-4" onClick={() => setMode('create')}>
                  <FilePlus className="w-3.5 h-3.5 mr-1" />Create First Offer
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {offers.map(offer => (
                <Card key={offer.id} className="border border-border/40 hover:shadow-sm transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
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
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleEditOffer(offer)}>
                        <Pencil className="w-3 h-3 mr-1" />Edit
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handlePreviewPdf(offer)}>
                        <Printer className="w-3 h-3 mr-1" />Print
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleDownloadPdf(offer)}>
                        <Download className="w-3 h-3 mr-1" />PDF
                      </Button>
                      {offer.status === 'draft' && (
                        <Button size="sm" className="h-7 text-xs" onClick={() => handleStatusChange(offer, 'sent')}>
                          <Send className="w-3 h-3 mr-1" />Mark Sent
                        </Button>
                      )}
                      {offer.status === 'sent' && (
                        <>
                          <Button size="sm" variant="success" className="h-7 text-xs" onClick={() => handleStatusChange(offer, 'accepted')}>
                            <CheckCircle2 className="w-3 h-3 mr-1" />Accept
                          </Button>
                          <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => handleStatusChange(offer, 'rejected')}>
                            <XCircle className="w-3 h-3 mr-1" />Reject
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

        {/* Templates Tab */}
        <TabsContent value="templates">
          {templates.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-16 text-center text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm font-medium">No templates yet</p>
                <p className="text-xs mt-1">Create reusable offer letter templates with dynamic placeholders</p>
              </CardContent>
            </Card>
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

      {/* ── Template Form Dialog ── */}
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
                {['candidate_name', 'job_title', 'department', 'salary_ctc', 'joining_date', 'location', 'reporting_manager', 'company_name', 'internship_duration', 'stipend', 'work_hours', 'mentor_name'].map(p => (
                  <Badge key={p} variant="secondary" className="text-[10px] cursor-pointer" onClick={() =>
                    setTemplateForm(f => ({ ...f, template_content: f.template_content + `{{${p}}}` }))
                  }>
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

      {/* ── Preview Dialog (Branded) ── */}
      <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-3 border-b">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              Offer Letter — {showPreview?.candidate_name}
            </DialogTitle>
          </DialogHeader>
          {showPreview && (
            <ScrollArea className="max-h-[75vh]">
              <div className="p-6">
                <div className="bg-white dark:bg-card rounded-lg border shadow-sm max-w-[640px] mx-auto overflow-hidden">
                  {/* Header */}
                  <div className="flex items-start justify-between p-5 pb-3 border-b-[3px]" style={{ borderColor: brandColor }}>
                    <div className="flex items-center gap-3">
                      {companyInfo?.logo_url && <img src={companyInfo.logo_url} alt="" className="h-10 object-contain" />}
                      <span className="font-bold text-lg" style={{ color: brandColor }}>{companyInfo?.name || 'Company'}</span>
                    </div>
                    <div className="text-xs text-muted-foreground text-right leading-relaxed">
                      {companyInfo?.address && <div>{companyInfo.address}</div>}
                      {companyInfo?.email && <div>{companyInfo.email}</div>}
                      {companyInfo?.phone && <div>{companyInfo.phone}</div>}
                      {companyInfo?.website && <div>{companyInfo.website}</div>}
                    </div>
                  </div>
                  <div className="text-center py-2.5 font-bold tracking-[3px] uppercase text-white text-sm" style={{ backgroundColor: brandColor }}>
                    Offer Letter
                  </div>
                  <div className="text-right px-5 pt-3 text-xs text-muted-foreground">
                    Date: {format(parseISO(showPreview.updated_at || showPreview.created_at), 'dd MMMM yyyy')}
                  </div>

                  {/* Body */}
                  <div className="px-5 py-3 text-sm leading-relaxed text-foreground">
                    <p className="mb-2">Dear <strong>{showPreview.candidate_name}</strong>,</p>
                    <p className="mb-3">We are pleased to offer you the position of <strong>{showPreview.job_title}</strong> at <strong>{companyInfo?.name || 'Company'}</strong>.</p>

                    {/* Details */}
                    <div className="border rounded-lg overflow-hidden mb-3 text-sm">
                      {[
                        { l: 'Position', v: showPreview.job_title },
                        { l: 'Department', v: showPreview.department },
                        { l: 'Annual CTC', v: showPreview.salary_ctc ? `₹${Number(showPreview.salary_ctc).toLocaleString('en-IN')}` : '' },
                        { l: 'Joining Date', v: showPreview.joining_date ? format(parseISO(showPreview.joining_date), 'dd MMM yyyy') : '' },
                        { l: 'Location', v: showPreview.location },
                        { l: 'Reporting Manager', v: showPreview.reporting_manager },
                      ].filter(r => r.v).map(r => (
                        <div key={r.l} className="flex border-b last:border-b-0">
                          <div className="w-2/5 bg-muted/50 px-4 py-2 font-semibold text-xs">{r.l}</div>
                          <div className="w-3/5 px-4 py-2 text-xs">{r.v}</div>
                        </div>
                      ))}
                    </div>

                    <div className="mb-2 text-xs">
                      <strong>Terms & Conditions:</strong>
                      <ul className="ml-4 mt-1 space-y-0.5 list-disc text-muted-foreground">
                        <li>Subject to company policies and guidelines</li>
                        <li>Confidentiality must be maintained</li>
                        <li>Probation period applicable</li>
                      </ul>
                    </div>

                    <p className="italic text-muted-foreground text-xs mt-4">We look forward to having you as a valuable member of our team.</p>
                  </div>

                  {/* Sig */}
                  <div className="px-5 pb-4 pt-2">
                    <p className="text-[10px] text-muted-foreground mb-1">Regards,</p>
                    <div className="w-32 border-t border-muted-foreground/30 mb-1 mt-5" />
                    <p className="text-sm font-bold">Authorized Signatory</p>
                    <p className="text-xs text-muted-foreground">HR Department</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-1">{format(parseISO(showPreview.updated_at || showPreview.created_at), 'dd MMMM yyyy')}</p>
                  </div>

                  <div className="text-center py-2 text-[9px] text-white" style={{ backgroundColor: brandColor }}>
                    {companyInfo?.name}{companyInfo?.website ? ` | ${companyInfo.website}` : ''}{companyInfo?.email ? ` | ${companyInfo.email}` : ''}
                    <br />This is a confidential document intended only for the named recipient.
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
                    <Button onClick={() => { handleStatusChange(showPreview, 'sent'); setShowPreview(null); }}>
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
