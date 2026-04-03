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
import { FileText, Plus, Eye, Send, Download, Pencil, Trash2 } from 'lucide-react';
import { useOfferLetters, useOfferTemplates, DEFAULT_OFFER_TEMPLATE, OFFER_STATUS_COLORS, OfferLetter } from '@/hooks/useOfferLetters';
import { useHRCandidates, HRCandidate } from '@/hooks/useHRModule';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const OfferLetterManager: React.FC = () => {
  const { data: offers = [], create, update } = useOfferLetters();
  const { data: templates = [], create: createTemplate, remove: removeTemplate } = useOfferTemplates();
  const { data: candidates = [] } = useHRCandidates();
  const { fillTemplate } = useOfferLetters();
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
  });

  const selectedCandidate = candidates.find(c => c.id === form.candidate_id);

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
        setForm({ candidate_id: '', job_title: '', department: '', salary_ctc: '', joining_date: '', location: '', reporting_manager: '', template_id: '' });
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

  const handleDownloadPdf = (offer: OfferLetter) => {
    const content = offer.letter_content || '';
    const htmlContent = `
      <html><head><title>Offer Letter - ${offer.candidate_name}</title>
      <style>body{font-family:Georgia,serif;max-width:700px;margin:40px auto;padding:40px;line-height:1.8;color:#333}
      h1{font-size:18px;color:#1a1a2e;border-bottom:2px solid #1a1a2e;padding-bottom:10px}</style></head>
      <body><h1>Offer Letter</h1><pre style="white-space:pre-wrap;font-family:Georgia,serif">${content}</pre></body></html>
    `;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Offer_Letter_${offer.candidate_name.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 mt-4">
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
            <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">No offer letters generated yet.</CardContent></Card>
          ) : (
            <div className="space-y-2">
              {offers.map(offer => (
                <Card key={offer.id} className="border border-border/40">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-foreground">{offer.candidate_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {offer.job_title} • {offer.department || '—'}
                          {offer.salary_ctc && ` • ₹${Number(offer.salary_ctc).toLocaleString('en-IN')}`}
                        </p>
                        {offer.joining_date && (
                          <p className="text-[10px] text-muted-foreground">
                            Joining: {format(parseISO(offer.joining_date), 'dd MMM yyyy')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge className={cn('text-[10px]', OFFER_STATUS_COLORS[offer.status])}>
                          {offer.status}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => setShowPreview(offer)}>
                        <Eye className="w-3 h-3 mr-1" />Preview
                      </Button>
                      <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => handleDownloadPdf(offer)}>
                        <Download className="w-3 h-3 mr-1" />Download
                      </Button>
                      {offer.status === 'draft' && (
                        <Button size="sm" variant="ghost" className="h-6 text-[10px] text-blue-600" onClick={() => handleStatusChange(offer, 'sent')}>
                          <Send className="w-3 h-3 mr-1" />Mark Sent
                        </Button>
                      )}
                      {offer.status === 'sent' && (
                        <>
                          <Button size="sm" variant="ghost" className="h-6 text-[10px] text-green-600" onClick={() => handleStatusChange(offer, 'accepted')}>
                            Accept
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 text-[10px] text-red-600" onClick={() => handleStatusChange(offer, 'rejected')}>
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
            <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">No templates created. Create your first offer template.</CardContent></Card>
          ) : (
            <div className="space-y-2">
              {templates.map(t => (
                <Card key={t.id} className="border border-border/40">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-foreground">{t.template_name}</p>
                      <p className="text-[10px] text-muted-foreground">{t.template_content.substring(0, 100)}...</p>
                    </div>
                    <Button size="sm" variant="ghost" className="h-6 text-destructive" onClick={() => removeTemplate.mutate(t.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Offer Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Generate Offer Letter</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Candidate *</Label>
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
              <div><Label>Template</Label>
                <Select value={form.template_id} onValueChange={v => setForm(f => ({ ...f, template_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Default template" /></SelectTrigger>
                  <SelectContent>
                    {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.template_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Job Title *</Label><Input value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} /></div>
              <div><Label>Department</Label><Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Salary (CTC)</Label><Input type="number" value={form.salary_ctc} onChange={e => setForm(f => ({ ...f, salary_ctc: e.target.value }))} /></div>
              <div><Label>Joining Date</Label><Input type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
              <div><Label>Reporting Manager</Label><Input value={form.reporting_manager} onChange={e => setForm(f => ({ ...f, reporting_manager: e.target.value }))} /></div>
            </div>
            <Button onClick={handleCreate} disabled={!form.candidate_id || !form.job_title || create.isPending} className="w-full">
              {create.isPending ? 'Generating...' : 'Generate Offer Letter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Template Form Dialog */}
      <Dialog open={showTemplateForm} onOpenChange={setShowTemplateForm}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create Offer Template</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Template Name *</Label><Input value={templateForm.template_name} onChange={e => setTemplateForm(f => ({ ...f, template_name: e.target.value }))} /></div>
            <div>
              <Label>Template Content</Label>
              <p className="text-[10px] text-muted-foreground mb-1">
                Use placeholders: {'{{candidate_name}}'}, {'{{job_title}}'}, {'{{department}}'}, {'{{salary_ctc}}'}, {'{{joining_date}}'}, {'{{location}}'}, {'{{reporting_manager}}'}
              </p>
              <Textarea value={templateForm.template_content} onChange={e => setTemplateForm(f => ({ ...f, template_content: e.target.value }))} rows={12} className="text-xs font-mono" />
            </div>
            <Button onClick={handleSaveTemplate} disabled={!templateForm.template_name || createTemplate.isPending} className="w-full">
              {createTemplate.isPending ? 'Saving...' : 'Save Template'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Offer Letter Preview</DialogTitle></DialogHeader>
          {showPreview && (
            <div className="border rounded-lg p-6 bg-white dark:bg-card">
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <pre className="whitespace-pre-wrap font-serif text-sm leading-relaxed text-foreground">
                  {showPreview.letter_content}
                </pre>
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t">
                <Button size="sm" onClick={() => handleDownloadPdf(showPreview)}>
                  <Download className="w-3 h-3 mr-1" />Download
                </Button>
                {showPreview.status === 'draft' && (
                  <Button size="sm" variant="outline" onClick={() => {
                    handleStatusChange(showPreview, 'sent');
                    setShowPreview(null);
                  }}>
                    <Send className="w-3 h-3 mr-1" />Send Offer
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OfferLetterManager;
