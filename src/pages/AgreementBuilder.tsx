import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  ChevronLeft, Download, Lock, Loader2, Save,
  AlertTriangle, Eye, Edit3, Share2, Users, Server
} from 'lucide-react';
import { useAgreement } from '@/hooks/useAgreements';
import { useCompanyProfile, resolveCompanyAddress } from '@/hooks/useCompanyProfile';
import { generateAgreementPdf } from '@/lib/agreements/generatePdf';
import { renderTemplate, bodyToHtml } from '@/lib/agreements/renderTemplate';
import { useToast } from '@/hooks/use-toast';
import { AGREEMENT_TYPE_LABELS } from '@/lib/agreements/seedTemplates';
import { ShareAgreementDialog } from '@/components/agreements/ShareAgreementDialog';
import { SignersPanel } from '@/components/agreements/SignersPanel';
import { AssetCoveragePanel } from '@/components/agreements/AssetCoveragePanel';

const STATUSES = ['draft', 'sent', 'viewed', 'signed', 'active', 'expired', 'terminated'];

const AgreementBuilder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { agreement, sections, isLoading, updateAgreement, updateSection } = useAgreement(id);
  const { profile: company, missingFields, isComplete } = useCompanyProfile();

  // Local edits buffer for sections
  const [editedBodies, setEditedBodies] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  if (isLoading || !agreement) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MainLayout>
    );
  }

  const variables: Record<string, any> = {
    company_legal_name: company?.legal_name || company?.company_name || 'Your Company',
    company_name: company?.company_name || '',
    company_address: resolveCompanyAddress(company) || '',
    company_email: company?.primary_email || '',
    company_phone: company?.primary_phone || '',
    company_website: company?.website || '',
    company_gstin: company?.gst_number || '',
    company_cin: company?.cin_number || '',
    company_pan: company?.pan_number || '',
    counterparty_legal_name: agreement.counterparty_legal_name || agreement.counterparty_name || '',
    counterparty_address: (agreement as any).counterparty_address || '',
    effective_date: agreement.effective_date || '',
    contract_value: agreement.contract_value ? `₹${Number(agreement.contract_value).toLocaleString('en-IN')}` : '',
    governing_law: (agreement as any).governing_law || 'India',
    jurisdiction: (agreement as any).jurisdiction || 'Hyderabad, Telangana',
    ...(agreement.variables || {}),
  };

  const handleSaveSection = async (sectionId: string) => {
    const body = editedBodies[sectionId];
    if (body === undefined) return;
    setSavingId(sectionId);
    try {
      await updateSection.mutateAsync({ sectionId, body });
      setEditedBodies(prev => {
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDownloadPdf = () => {
    try {
      // Apply any unsaved edits to the rendered preview
      const merged = sections.map(s => editedBodies[s.id] !== undefined
        ? { ...s, section_body: editedBodies[s.id] }
        : s
      );
      if (!isComplete) {
        toast({
          title: 'Company profile incomplete',
          description: `Add: ${missingFields.join(', ')} in Settings → Organization for a fully branded PDF.`,
        });
      }
      generateAgreementPdf({
        agreement,
        sections: merged,
        company,
      });
    } catch (e: any) {
      toast({ title: 'PDF generation failed', description: e.message, variant: 'destructive' });
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate('/agreements')}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold truncate">{agreement.title}</h1>
                <Badge variant="outline" className="font-mono text-xs">{agreement.agreement_number}</Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                {AGREEMENT_TYPE_LABELS[agreement.agreement_type as keyof typeof AGREEMENT_TYPE_LABELS] || agreement.agreement_type}
                {agreement.counterparty_name && <> · {agreement.counterparty_name}</>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={agreement.status}
              onValueChange={(v) => updateAgreement.mutate({ status: v } as any)}
            >
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => setShareOpen(true)}>
              <Share2 className="h-4 w-4 mr-2" /> Share
            </Button>
            <Button onClick={handleDownloadPdf}>
              <Download className="h-4 w-4 mr-2" /> Export PDF
            </Button>
          </div>
        </div>

        <Tabs defaultValue="builder">
          <TabsList>
            <TabsTrigger value="builder"><Edit3 className="h-4 w-4 mr-1" /> Builder</TabsTrigger>
            <TabsTrigger value="preview"><Eye className="h-4 w-4 mr-1" /> Preview</TabsTrigger>
            <TabsTrigger value="assets"><Server className="h-4 w-4 mr-1" /> Assets & Coverage</TabsTrigger>
            <TabsTrigger value="signers"><Users className="h-4 w-4 mr-1" /> Signers</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>

          {/* BUILDER */}
          <TabsContent value="builder" className="space-y-3 mt-4">
            <div className="bg-warning/10 border border-warning/20 rounded-lg p-3 flex gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <div>
                <span className="font-medium text-warning">Locked clauses</span> contain core legal language and cannot be edited inline. Editable sections (scope, payment, annexures) can be customized per agreement.
              </div>
            </div>

            {sections.map((s) => {
              const isEdited = editedBodies[s.id] !== undefined;
              const value = isEdited ? editedBodies[s.id] : s.section_body;
              return (
                <Card key={s.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        {s.section_title}
                        {s.is_locked && (
                          <Badge variant="secondary" className="text-xs gap-1">
                            <Lock className="h-3 w-3" /> Locked
                          </Badge>
                        )}
                        {s.is_annexure && <Badge variant="outline" className="text-xs">Annexure</Badge>}
                      </CardTitle>
                      {isEdited && (
                        <Button size="sm" onClick={() => handleSaveSection(s.id)} disabled={savingId === s.id}>
                          {savingId === s.id ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
                          Save
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {s.is_locked ? (
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none text-sm bg-muted/30 rounded p-3"
                        dangerouslySetInnerHTML={{ __html: bodyToHtml(renderTemplate(s.section_body, variables)) }}
                      />
                    ) : (
                      <Textarea
                        value={value}
                        onChange={(e) => setEditedBodies(prev => ({ ...prev, [s.id]: e.target.value }))}
                        rows={Math.max(4, value.split('\n').length + 1)}
                        className="font-mono text-xs"
                      />
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          {/* PREVIEW */}
          <TabsContent value="preview" className="mt-4">
            <Card>
              <CardContent className="p-8 prose prose-sm dark:prose-invert max-w-none">
                <h2>{agreement.title}</h2>
                <p className="text-muted-foreground text-sm">
                  {agreement.agreement_number} · Effective {agreement.effective_date || '—'}
                </p>
                <hr />
                {sections.filter(s => !s.is_annexure).map((s, idx) => {
                  const body = editedBodies[s.id] !== undefined ? editedBodies[s.id] : s.section_body;
                  return (
                    <section key={s.id}>
                      <h3>{idx + 1}. {s.section_title}</h3>
                      <div dangerouslySetInnerHTML={{ __html: bodyToHtml(renderTemplate(body, variables)) }} />
                    </section>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          {/* SIGNERS */}
          <TabsContent value="assets" className="mt-4">
            <AssetCoveragePanel agreementId={agreement.id} />
          </TabsContent>

          <TabsContent value="signers" className="mt-4">
            <SignersPanel agreementId={agreement.id} />
          </TabsContent>

          {/* DETAILS */}
          <TabsContent value="details" className="mt-4">
            <Card>
              <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Title">
                  <Input
                    defaultValue={agreement.title}
                    onBlur={(e) => e.target.value !== agreement.title && updateAgreement.mutate({ title: e.target.value } as any)}
                  />
                </Field>
                <Field label="Counterparty Name">
                  <Input
                    defaultValue={agreement.counterparty_name || ''}
                    onBlur={(e) => e.target.value !== agreement.counterparty_name && updateAgreement.mutate({ counterparty_name: e.target.value } as any)}
                  />
                </Field>
                <Field label="Counterparty Legal Name">
                  <Input
                    defaultValue={agreement.counterparty_legal_name || ''}
                    onBlur={(e) => updateAgreement.mutate({ counterparty_legal_name: e.target.value } as any)}
                  />
                </Field>
                <Field label="Counterparty Email">
                  <Input
                    type="email"
                    defaultValue={agreement.counterparty_email || ''}
                    onBlur={(e) => updateAgreement.mutate({ counterparty_email: e.target.value } as any)}
                  />
                </Field>
                <Field label="Contract Value (₹)">
                  <Input
                    type="number"
                    defaultValue={agreement.contract_value || ''}
                    onBlur={(e) => updateAgreement.mutate({ contract_value: e.target.value ? Number(e.target.value) : null } as any)}
                  />
                </Field>
                <Field label="Effective Date">
                  <Input
                    type="date"
                    defaultValue={agreement.effective_date || ''}
                    onBlur={(e) => updateAgreement.mutate({ effective_date: e.target.value || null } as any)}
                  />
                </Field>
                <Field label="End Date">
                  <Input
                    type="date"
                    defaultValue={agreement.end_date || ''}
                    onBlur={(e) => updateAgreement.mutate({ end_date: e.target.value || null } as any)}
                  />
                </Field>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <ShareAgreementDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        agreementId={agreement.id}
        agreementTitle={agreement.title}
        agreementNumber={agreement.agreement_number}
        defaultEmail={agreement.counterparty_email || undefined}
        defaultName={agreement.counterparty_name || undefined}
      />
    </MainLayout>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <Label className="text-xs text-muted-foreground">{label}</Label>
    <div className="mt-1">{children}</div>
  </div>
);

export default AgreementBuilder;
