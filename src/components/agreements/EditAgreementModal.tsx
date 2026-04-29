import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, X, Eye, Edit3, FileText, Users, IndianRupee, Info, Lock } from 'lucide-react';
import RichTextEditor from '@/components/proposals/RichTextEditor';
import { useToast } from '@/hooks/use-toast';
import { renderTemplate, bodyToHtml } from '@/lib/agreements/renderTemplate';
import { cn } from '@/lib/utils';
import type { Agreement, AgreementSection } from '@/hooks/useAgreements';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  agreement: Agreement;
  sections: AgreementSection[];
  variables: Record<string, any>;
  onSaveAgreement: (patch: Partial<Agreement>) => Promise<void> | void;
  onSaveSection: (sectionId: string, body: string) => Promise<void> | void;
}

type Step = 'basic' | 'content' | 'payment' | 'signers' | 'preview';

const STEPS: { k: Step; label: string; icon: any }[] = [
  { k: 'basic', label: 'Basic Info', icon: Info },
  { k: 'content', label: 'Agreement Content', icon: FileText },
  { k: 'payment', label: 'Payment Terms', icon: IndianRupee },
  { k: 'signers', label: 'Signatures', icon: Users },
  { k: 'preview', label: 'Preview', icon: Eye },
];

const VARIABLE_HINTS = [
  'company_legal_name', 'company_address', 'counterparty_legal_name',
  'counterparty_address', 'effective_date', 'contract_value', 'governing_law',
];

export const EditAgreementModal: React.FC<Props> = ({
  open, onOpenChange, agreement, sections, variables, onSaveAgreement, onSaveSection,
}) => {
  const { toast } = useToast();
  const [tab, setTab] = useState<Step>('basic');
  const [saving, setSaving] = useState(false);

  // Basic info form
  const [title, setTitle] = useState(agreement.title);
  const [counterpartyName, setCounterpartyName] = useState(agreement.counterparty_name || '');
  const [counterpartyLegal, setCounterpartyLegal] = useState(agreement.counterparty_legal_name || '');
  const [counterpartyEmail, setCounterpartyEmail] = useState(agreement.counterparty_email || '');
  const [contractValue, setContractValue] = useState(
    agreement.contract_value !== null && agreement.contract_value !== undefined
      ? String(agreement.contract_value) : ''
  );
  const [startDate, setStartDate] = useState(agreement.start_date || '');
  const [endDate, setEndDate] = useState(agreement.end_date || '');
  const [effectiveDate, setEffectiveDate] = useState(agreement.effective_date || '');

  // Section bodies (working copy)
  const [bodies, setBodies] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.map(s => [s.id, s.section_body || '']))
  );
  const [activeSectionId, setActiveSectionId] = useState<string | null>(
    sections[0]?.id || null
  );

  // Payment terms (lightweight — stored on agreement.variables)
  const initialVars = (agreement.variables || {}) as Record<string, any>;
  const [paymentAmount, setPaymentAmount] = useState(initialVars.payment_amount || '');
  const [paymentSchedule, setPaymentSchedule] = useState(initialVars.payment_schedule || '');

  // Reset when re-opening on a different agreement
  useEffect(() => {
    if (!open) return;
    setTab('basic');
    setTitle(agreement.title);
    setCounterpartyName(agreement.counterparty_name || '');
    setCounterpartyLegal(agreement.counterparty_legal_name || '');
    setCounterpartyEmail(agreement.counterparty_email || '');
    setContractValue(
      agreement.contract_value !== null && agreement.contract_value !== undefined
        ? String(agreement.contract_value) : ''
    );
    setStartDate(agreement.start_date || '');
    setEndDate(agreement.end_date || '');
    setEffectiveDate(agreement.effective_date || '');
    setBodies(Object.fromEntries(sections.map(s => [s.id, s.section_body || ''])));
    setActiveSectionId(sections[0]?.id || null);
    setPaymentAmount(initialVars.payment_amount || '');
    setPaymentSchedule(initialVars.payment_schedule || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, agreement.id]);

  const activeSection = sections.find(s => s.id === activeSectionId);
  const mainSections = sections.filter(s => !s.is_annexure);
  const annexures = sections.filter(s => s.is_annexure);

  const previewVariables = useMemo(() => ({
    ...variables,
    counterparty_legal_name: counterpartyLegal || counterpartyName || variables.counterparty_legal_name,
    contract_value: contractValue ? `₹${Number(contractValue).toLocaleString('en-IN')}` : variables.contract_value,
    effective_date: effectiveDate || variables.effective_date,
  }), [variables, counterpartyLegal, counterpartyName, contractValue, effectiveDate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // 1) Save agreement properties
      await onSaveAgreement({
        title,
        counterparty_name: counterpartyName,
        counterparty_legal_name: counterpartyLegal,
        counterparty_email: counterpartyEmail,
        contract_value: contractValue ? Number(contractValue) : null,
        start_date: startDate || null,
        end_date: endDate || null,
        effective_date: effectiveDate || null,
        variables: {
          ...(agreement.variables || {}),
          payment_amount: paymentAmount,
          payment_schedule: paymentSchedule,
        },
      } as any);

      // 2) Save changed sections only
      for (const s of sections) {
        const original = s.section_body || '';
        const next = bodies[s.id] ?? '';
        if (next !== original && !s.is_locked) {
          await onSaveSection(s.id, next);
        }
      }

      toast({ title: 'Agreement saved', description: 'All changes have been applied.' });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: 'Save failed', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="!max-w-none !w-[92vw] !h-[92vh] !p-0 !rounded-xl flex flex-col gap-0 overflow-hidden sm:!max-w-none"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b bg-background shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Edit3 className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold leading-tight truncate">Edit Agreement</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="outline" className="font-mono text-[10px]">
                  {agreement.agreement_number}
                </Badge>
                <span className="text-xs text-muted-foreground truncate">{title || agreement.title}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={saving}>
              <X className="h-4 w-4 mr-1.5" /> Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
              Save changes
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={(v) => setTab(v as Step)} className="flex-1 flex flex-col min-h-0">
          <div className="px-6 pt-3 border-b shrink-0 bg-muted/20">
            <TabsList className="bg-transparent p-0 h-auto gap-1">
              {STEPS.map(s => (
                <TabsTrigger
                  key={s.k}
                  value={s.k}
                  className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-t-md rounded-b-none border border-b-0 border-transparent data-[state=active]:border-border h-9 px-4 text-xs"
                >
                  <s.icon className="h-3.5 w-3.5 mr-1.5" />
                  {s.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 bg-muted/10">
            {/* BASIC INFO */}
            <TabsContent value="basic" className="p-6 m-0 max-w-3xl mx-auto">
              <SectionCard title="Basic Information" subtitle="Core details about this agreement">
                <FormRow label="Agreement Title" required>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Consultant Appointment Letter" />
                </FormRow>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormRow label="Client / Counterparty Name">
                    <Input value={counterpartyName} onChange={(e) => setCounterpartyName(e.target.value)} placeholder="e.g. Acme Corp" />
                  </FormRow>
                  <FormRow label="Legal Name">
                    <Input value={counterpartyLegal} onChange={(e) => setCounterpartyLegal(e.target.value)} placeholder="Full registered name" />
                  </FormRow>
                </div>
                <FormRow label="Counterparty Email">
                  <Input type="email" value={counterpartyEmail} onChange={(e) => setCounterpartyEmail(e.target.value)} placeholder="contact@client.com" />
                </FormRow>
                <FormRow label="Contract Value (₹)">
                  <Input type="number" value={contractValue} onChange={(e) => setContractValue(e.target.value)} placeholder="0" />
                </FormRow>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormRow label="Effective Date">
                    <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
                  </FormRow>
                  <FormRow label="Start Date">
                    <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </FormRow>
                  <FormRow label="End Date">
                    <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </FormRow>
                </div>
              </SectionCard>
            </TabsContent>

            {/* CONTENT */}
            <TabsContent value="content" className="p-0 m-0 h-full">
              <div className="flex h-full min-h-[60vh]">
                {/* Section nav */}
                <aside className="w-64 border-r bg-background shrink-0 overflow-y-auto">
                  <div className="px-4 py-3 border-b">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Sections</p>
                  </div>
                  <div className="p-2 space-y-0.5">
                    {mainSections.map((s, idx) => (
                      <button
                        key={s.id}
                        onClick={() => setActiveSectionId(s.id)}
                        className={cn(
                          'w-full text-left px-3 py-2 rounded-md text-sm flex items-start gap-2 transition-colors',
                          activeSectionId === s.id
                            ? 'bg-primary/10 text-primary font-medium'
                            : 'hover:bg-muted text-foreground/80'
                        )}
                      >
                        <span className="text-[11px] font-mono text-muted-foreground shrink-0 w-6 mt-0.5">{idx + 1}.</span>
                        <span className="line-clamp-2 leading-tight">{s.section_title}</span>
                        {s.is_locked && <Lock className="h-3 w-3 text-muted-foreground ml-auto mt-0.5 shrink-0" />}
                      </button>
                    ))}
                    {annexures.length > 0 && (
                      <>
                        <div className="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Annexures</div>
                        {annexures.map((s, idx) => (
                          <button
                            key={s.id}
                            onClick={() => setActiveSectionId(s.id)}
                            className={cn(
                              'w-full text-left px-3 py-2 rounded-md text-sm flex items-start gap-2 transition-colors',
                              activeSectionId === s.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-foreground/80'
                            )}
                          >
                            <span className="text-[11px] font-mono text-muted-foreground shrink-0 w-6 mt-0.5">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span className="line-clamp-2 leading-tight">{s.section_title}</span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </aside>

                {/* Editor */}
                <div className="flex-1 overflow-y-auto p-6">
                  {activeSection ? (
                    <div className="max-w-4xl">
                      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
                        <div>
                          <h3 className="font-semibold text-base">{activeSection.section_title}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Use the toolbar to format. Insert dynamic fields like{' '}
                            <code className="px-1 py-0.5 rounded bg-muted text-foreground text-[11px]">{'{{client_name}}'}</code>{' '}
                            and they will auto-fill in preview.
                          </p>
                        </div>
                        {activeSection.is_locked && (
                          <Badge variant="outline" className="text-[10px]">
                            <Lock className="h-3 w-3 mr-1" /> Locked
                          </Badge>
                        )}
                      </div>

                      {/* Variable hints */}
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {VARIABLE_HINTS.map(v => (
                          <button
                            key={v}
                            type="button"
                            disabled={activeSection.is_locked}
                            onClick={() => {
                              const insert = `{{${v}}}`;
                              setBodies(prev => ({
                                ...prev,
                                [activeSection.id]: (prev[activeSection.id] || '') + ' ' + insert,
                              }));
                            }}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors disabled:opacity-50"
                          >
                            {`{{${v}}}`}
                          </button>
                        ))}
                      </div>

                      <RichTextEditor
                        key={activeSection.id}
                        content={bodies[activeSection.id] || ''}
                        onChange={(html) => {
                          if (activeSection.is_locked) return;
                          setBodies(prev => ({ ...prev, [activeSection.id]: html }));
                        }}
                        placeholder="Write the clause content here..."
                        minHeight="420px"
                      />
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">No sections to edit.</div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* PAYMENT TERMS */}
            <TabsContent value="payment" className="p-6 m-0 max-w-3xl mx-auto">
              <SectionCard title="Payment Terms" subtitle="Outline how and when the counterparty will pay">
                <FormRow label="Total Amount (₹)">
                  <Input type="number" value={contractValue} onChange={(e) => setContractValue(e.target.value)} placeholder="0" />
                </FormRow>
                <FormRow label="Payment Amount Description">
                  <Input
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="e.g. ₹1,50,000 per month"
                  />
                </FormRow>
                <FormRow label="Payment Schedule">
                  <Input
                    value={paymentSchedule}
                    onChange={(e) => setPaymentSchedule(e.target.value)}
                    placeholder="e.g. Monthly on the 1st, 50% advance + 50% on completion, etc."
                  />
                </FormRow>
                <p className="text-xs text-muted-foreground bg-muted/30 border border-border rounded-md px-3 py-2">
                  💡 For detailed milestones and recurring schedules, use the Financials panel on the document page after saving.
                </p>
              </SectionCard>
            </TabsContent>

            {/* SIGNERS */}
            <TabsContent value="signers" className="p-6 m-0 max-w-3xl mx-auto">
              <SectionCard title="Party Details" subtitle="Who will sign this agreement">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3 p-4 border border-border rounded-lg bg-background">
                    <Badge className="bg-primary/10 text-primary border-primary/20">Service Provider</Badge>
                    <div className="text-sm font-medium">{variables.company_legal_name}</div>
                    <p className="text-xs text-muted-foreground">{variables.company_address || 'Add company address in settings.'}</p>
                  </div>
                  <div className="space-y-3 p-4 border border-border rounded-lg bg-background">
                    <Badge variant="outline">Client</Badge>
                    <FormRow label="Legal Name" compact>
                      <Input value={counterpartyLegal} onChange={(e) => setCounterpartyLegal(e.target.value)} />
                    </FormRow>
                    <FormRow label="Email" compact>
                      <Input type="email" value={counterpartyEmail} onChange={(e) => setCounterpartyEmail(e.target.value)} />
                    </FormRow>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground bg-muted/30 border border-border rounded-md px-3 py-2 mt-4">
                  💡 To add additional signers (witnesses, multiple parties), use the <strong>Signers</strong> tab on the document page after saving.
                </p>
              </SectionCard>
            </TabsContent>

            {/* PREVIEW */}
            <TabsContent value="preview" className="p-6 m-0">
              <div className="max-w-[820px] mx-auto bg-white text-slate-900 shadow-xl rounded-sm border border-border">
                <div className="px-12 pt-12 pb-6 border-b border-slate-200 text-center">
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-slate-500 mb-2">
                    {agreement.agreement_type.replace(/_/g, ' ')}
                  </p>
                  <h1 className="text-3xl font-serif font-bold leading-tight">{title}</h1>
                  <p className="text-xs text-slate-500 mt-3 font-mono">
                    {agreement.agreement_number}
                    {effectiveDate && <> · Effective {format(new Date(effectiveDate), 'dd MMMM yyyy')}</>}
                  </p>
                </div>
                <div className="px-12 py-10 space-y-6 text-[14px] leading-[1.7] text-slate-800">
                  {mainSections.map((s, idx) => (
                    <section key={s.id}>
                      <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
                        <span className="text-primary font-mono text-sm">{idx + 1}.0</span>
                        {s.section_title}
                      </h2>
                      <div
                        className="agreement-prose"
                        dangerouslySetInnerHTML={{
                          __html: bodyToHtml(renderTemplate(bodies[s.id] || '', previewVariables)),
                        }}
                      />
                    </section>
                  ))}
                  <section className="pt-8 mt-12 border-t border-slate-200">
                    <h2 className="text-base font-semibold mb-6">In Witness Whereof</h2>
                    <div className="grid grid-cols-2 gap-10">
                      <SignaturePreview label="For the Service Provider" name={variables.company_legal_name} />
                      <SignaturePreview label="For the Client" name={counterpartyLegal || counterpartyName || '—'} />
                    </div>
                  </section>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

const SectionCard: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <div className="bg-background border border-border rounded-lg p-6 space-y-4">
    <div className="pb-3 border-b border-border">
      <h3 className="text-sm font-semibold">{title}</h3>
      {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

const FormRow: React.FC<{ label: string; required?: boolean; compact?: boolean; children: React.ReactNode }> = ({ label, required, compact, children }) => (
  <div className={cn('space-y-1.5', compact && 'space-y-1')}>
    <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {label} {required && <span className="text-destructive">*</span>}
    </Label>
    {children}
  </div>
);

const SignaturePreview: React.FC<{ label: string; name: string }> = ({ label, name }) => (
  <div className="space-y-3">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <div className="h-16 border-b border-slate-400 flex items-end justify-end pb-1">
      <span className="text-[10px] text-slate-400 italic">Signature</span>
    </div>
    <div className="text-[13px]">
      <p className="font-semibold text-slate-900">{name}</p>
    </div>
    <div className="grid grid-cols-2 gap-3 text-[11px]">
      <div>
        <p className="text-slate-400 uppercase tracking-wide text-[9px]">Name</p>
        <div className="border-b border-slate-300 h-5" />
      </div>
      <div>
        <p className="text-slate-400 uppercase tracking-wide text-[9px]">Date</p>
        <div className="border-b border-slate-300 h-5" />
      </div>
    </div>
  </div>
);

export default EditAgreementModal;
