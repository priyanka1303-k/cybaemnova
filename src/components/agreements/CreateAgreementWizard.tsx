import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAgreements, type AgreementTemplate } from '@/hooks/useAgreements';
import { AGREEMENT_CATEGORIES } from '@/lib/agreements/seedTemplates';
import { useLeads } from '@/hooks/useLeads';
import { useClients } from '@/hooks/useClients';
import { useClosures } from '@/hooks/useClosures';
import {
  ChevronLeft, ChevronRight, Loader2, FileText, Link2,
  Wand2, Edit3, Eye, CheckCircle2, Search, FilePlus2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: AgreementTemplate[];
}

type Step = 1 | 2 | 3 | 4 | 5 | 6;
type LinkKind = 'none' | 'lead' | 'deal' | 'client';

const STEPS: { num: Step; label: string; icon: React.ElementType }[] = [
  { num: 1, label: 'Type', icon: FileText },
  { num: 2, label: 'Link', icon: Link2 },
  { num: 3, label: 'Auto-fill', icon: Wand2 },
  { num: 4, label: 'Edit', icon: Edit3 },
  { num: 5, label: 'Preview', icon: Eye },
  { num: 6, label: 'Generate', icon: CheckCircle2 },
];

export const CreateAgreementWizard: React.FC<Props> = ({ open, onOpenChange, templates }) => {
  const navigate = useNavigate();
  const { createAgreement } = useAgreements();
  const { leads } = useLeads();
  const { clients } = useClients();
  const { closures } = useClosures();

  const [step, setStep] = useState<Step>(1);
  const [category, setCategory] = useState('all');
  const [tpl, setTpl] = useState<AgreementTemplate | null>(null);
  const [isBlank, setIsBlank] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  const [linkKind, setLinkKind] = useState<LinkKind>('none');
  const [linkedId, setLinkedId] = useState<string>('');
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [counterpartyName, setCounterpartyName] = useState('');
  const [counterpartyLegalName, setCounterpartyLegalName] = useState('');
  const [counterpartyEmail, setCounterpartyEmail] = useState('');
  const [counterpartyAddress, setCounterpartyAddress] = useState('');
  const [contractValue, setContractValue] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');

  const filteredTemplates = useMemo(() => {
    return category === 'all' ? templates : templates.filter((t) => t.category === category);
  }, [templates, category]);

  // Reset page when filter changes
  useEffect(() => { setPage(1); }, [category]);

  const totalPages = Math.max(1, Math.ceil(filteredTemplates.length / PAGE_SIZE));
  const pagedTemplates = useMemo(
    () => filteredTemplates.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredTemplates, page]
  );

  const linkOptions = useMemo(() => {
    const list =
      linkKind === 'lead' ? (leads || []).map((l: any) => ({ id: l.id, label: l.name || l.contact_name || l.email, sub: l.company || l.email, value: l.estimated_value, email: l.email, phone: l.phone, address: l.address })) :
      linkKind === 'deal' ? (closures || []).map((d: any) => ({ id: d.id, label: d.client_name || d.title, sub: d.title, value: d.deal_amount || d.value, email: d.client_email, phone: d.client_phone, address: d.client_address, client_id: d.client_id })) :
      linkKind === 'client' ? (clients || []).map((c: any) => ({ id: c.id, label: c.name || c.client_name || c.company_name, sub: c.industry || c.email, value: null, email: c.email, phone: c.phone, address: c.address })) :
      [];
    if (!search.trim()) return list.slice(0, 50);
    const q = search.toLowerCase();
    return list.filter((o) => (o.label || '').toLowerCase().includes(q) || (o.sub || '').toLowerCase().includes(q)).slice(0, 50);
  }, [linkKind, leads, closures, clients, search]);

  const reset = () => {
    setStep(1);
    setCategory('all');
    setTpl(null);
    setIsBlank(false);
    setPage(1);
    setLinkKind('none');
    setLinkedId('');
    setSearch('');
    setTitle('');
    setCounterpartyName('');
    setCounterpartyLegalName('');
    setCounterpartyEmail('');
    setCounterpartyAddress('');
    setContractValue('');
    setEffectiveDate(new Date().toISOString().slice(0, 10));
    setEndDate('');
  };

  const handleClose = (val: boolean) => {
    if (!val) reset();
    onOpenChange(val);
  };

  // Auto-fill on step 3 entry from chosen entity
  const performAutoFill = () => {
    const opt = linkOptions.find((o) => o.id === linkedId);
    if (!opt) return;
    setCounterpartyName((prev) => prev || opt.label || '');
    setCounterpartyLegalName((prev) => prev || opt.label || '');
    setCounterpartyEmail((prev) => prev || opt.email || '');
    setCounterpartyAddress((prev) => prev || opt.address || '');
    if (opt.value && !contractValue) setContractValue(String(opt.value));
  };

  // When advancing into step 3, auto-fill once
  useEffect(() => {
    if (step === 3 && linkedId) performAutoFill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Set default title when template chosen
  useEffect(() => {
    if (tpl && !title) {
      setTitle(`${tpl.template_name} — ${new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`);
    }
  }, [tpl, title]);

  // Set default title when blank chosen
  useEffect(() => {
    if (isBlank && !title) {
      setTitle(`Custom Agreement — ${new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`);
    }
  }, [isBlank, title]);

  const canNext: Record<Step, boolean> = {
    1: !!tpl || isBlank,
    2: linkKind === 'none' || !!linkedId,
    3: true,
    4: !!title.trim() && !!counterpartyName.trim(),
    5: true,
    6: true,
  };

  const handleGenerate = async () => {
    if (!tpl && !isBlank) return;
    const counterparty_type = isBlank
      ? 'client'
      : (tpl!.category === 'Vendor' ? 'vendor' :
         tpl!.category === 'Partnership' ? 'partner' :
         tpl!.category === 'Investor' ? 'investor' : 'client');

    // Resolve foreign keys from chosen link
    const opt = linkOptions.find((o) => o.id === linkedId);
    const lead_id = linkKind === 'lead' ? linkedId || null : null;
    const deal_id = linkKind === 'deal' ? linkedId || null : null;
    const client_id =
      linkKind === 'client' ? linkedId || null :
      linkKind === 'deal' ? (opt as any)?.client_id ?? null :
      null;

    const result = await createAgreement.mutateAsync({
      template_id: isBlank ? null : tpl!.id,
      blank: isBlank,
      agreement_type: isBlank ? 'custom' : undefined,
      title: title.trim(),
      counterparty_type,
      counterparty_name: counterpartyName.trim() || null,
      counterparty_legal_name: counterpartyLegalName.trim() || counterpartyName.trim() || null,
      counterparty_email: counterpartyEmail.trim() || null,
      counterparty_address: counterpartyAddress.trim() || null,
      contract_value: contractValue ? Number(contractValue) : null,
      effective_date: effectiveDate || null,
      start_date: effectiveDate || null,
      end_date: endDate || null,
      client_id,
      deal_id,
      // lead_id passed via variables until typed
      ...(lead_id ? { variables: { lead_id } } as any : {}),
    } as any);

    handleClose(false);
    if (result?.id) navigate(`/agreements/${result.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl sm:max-h-[92vh] h-full sm:h-auto !overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle>Create New Agreement</DialogTitle>
        </DialogHeader>

        {/* Stepper */}
        <div className="px-6 py-3 border-b bg-muted/30 shrink-0">
          <div className="flex items-center justify-between gap-1">
            {STEPS.map((s, idx) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <React.Fragment key={s.num}>
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={cn(
                        'h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border',
                        isActive && 'bg-primary text-primary-foreground border-primary',
                        isDone && 'bg-emerald-500 text-white border-emerald-500',
                        !isActive && !isDone && 'bg-background text-muted-foreground border-border',
                      )}
                    >
                      {isDone ? <CheckCircle2 className="h-4 w-4" /> : s.num}
                    </div>
                    <span className={cn(
                      'text-xs font-medium truncate hidden md:inline',
                      isActive ? 'text-foreground' : 'text-muted-foreground',
                    )}>{s.label}</span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className={cn('flex-1 h-px mx-1', isDone ? 'bg-emerald-500' : 'bg-border')} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <ScrollArea className="flex-1 px-6 py-4">
          {/* Step 1: Pick template/type */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Choose an agreement template to start from.</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant={category === 'all' ? 'default' : 'outline'} className="cursor-pointer" onClick={() => setCategory('all')}>All</Badge>
                {AGREEMENT_CATEGORIES.map((c) => (
                  <Badge key={c} variant={category === c ? 'default' : 'outline'} className="cursor-pointer" onClick={() => setCategory(c)}>{c}</Badge>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Blank / Freeform — always visible at top */}
                <Card
                  className={cn(
                    'p-4 cursor-pointer transition border-2 border-dashed bg-muted/30',
                    isBlank ? 'border-primary shadow-md' : 'border-border hover:border-primary/40',
                  )}
                  onClick={() => { setIsBlank(true); setTpl(null); }}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <FilePlus2 className="h-4 w-4 text-primary" />
                      Blank / Freeform
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">Custom</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground line-clamp-2">
                    Start from scratch — write your own legal & compliance agreement without a template.
                  </div>
                </Card>

                {pagedTemplates.map((t) => (
                  <Card
                    key={t.id}
                    className={cn(
                      'p-4 cursor-pointer transition border-2',
                      !isBlank && tpl?.id === t.id ? 'border-primary shadow-md' : 'border-transparent hover:border-primary/40',
                    )}
                    onClick={() => { setTpl(t); setIsBlank(false); }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="font-semibold text-sm">{t.template_name}</div>
                      <Badge variant="secondary" className="text-[10px] shrink-0">{t.category}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-2">{t.description}</div>
                  </Card>
                ))}
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="text-xs text-muted-foreground">
                    Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredTemplates.length)} of {filteredTemplates.length} templates
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <Button
                        key={p}
                        type="button"
                        variant={page === p ? 'default' : 'outline'}
                        size="sm"
                        className="h-8 w-8 p-0 text-xs"
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </Button>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Link entity */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold mb-1">Link this agreement to a CRM entity</h3>
                <p className="text-xs text-muted-foreground">Optional — pulls counterparty details automatically in the next step.</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {(['none', 'lead', 'deal', 'client'] as LinkKind[]).map((k) => (
                  <Button
                    key={k}
                    variant={linkKind === k ? 'default' : 'outline'}
                    onClick={() => { setLinkKind(k); setLinkedId(''); }}
                    className="capitalize"
                  >
                    {k === 'none' ? 'No link' : k}
                  </Button>
                ))}
              </div>
              {linkKind !== 'none' && (
                <>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={`Search ${linkKind}s...`}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <div className="border rounded-md max-h-[300px] overflow-auto divide-y">
                    {linkOptions.length === 0 ? (
                      <div className="p-4 text-center text-sm text-muted-foreground">No matches</div>
                    ) : linkOptions.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setLinkedId(o.id)}
                        className={cn(
                          'w-full text-left p-3 hover:bg-muted/40 transition flex items-center justify-between',
                          linkedId === o.id && 'bg-primary/5',
                        )}
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{o.label || '—'}</div>
                          {o.sub && <div className="text-xs text-muted-foreground truncate">{o.sub}</div>}
                        </div>
                        {linkedId === o.id && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Step 3: Auto-fill review */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 rounded-md bg-primary/5 border border-primary/20">
                <Wand2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold">Auto-filled from {linkKind === 'none' ? 'manual entry' : linkKind}</div>
                  <p className="text-xs text-muted-foreground">Review the pulled data. You can refine everything in the next step.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <Field label="Counterparty" value={counterpartyName} />
                <Field label="Legal Name" value={counterpartyLegalName} />
                <Field label="Email" value={counterpartyEmail} />
                <Field label="Contract Value" value={contractValue ? `₹${Number(contractValue).toLocaleString('en-IN')}` : '—'} />
                <Field label="Address" value={counterpartyAddress} className="md:col-span-2" />
              </div>
            </div>
          )}

          {/* Step 4: Edit details */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Agreement Title *</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label>Counterparty Name *</Label>
                  <Input value={counterpartyName} onChange={(e) => setCounterpartyName(e.target.value)} placeholder="Acme Corp" />
                </div>
                <div>
                  <Label>Legal Name</Label>
                  <Input value={counterpartyLegalName} onChange={(e) => setCounterpartyLegalName(e.target.value)} />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={counterpartyEmail} onChange={(e) => setCounterpartyEmail(e.target.value)} />
                </div>
                <div>
                  <Label>Contract Value (₹)</Label>
                  <Input type="number" value={contractValue} onChange={(e) => setContractValue(e.target.value)} />
                </div>
                <div>
                  <Label>Effective Date</Label>
                  <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Counterparty Address</Label>
                <Textarea rows={2} value={counterpartyAddress} onChange={(e) => setCounterpartyAddress(e.target.value)} />
              </div>
            </div>
          )}

          {/* Step 5: Preview */}
          {step === 5 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Review before creating draft</h3>
              <Card className="p-4 space-y-2">
                <SummaryRow k="Template" v={isBlank ? 'Blank / Freeform' : tpl?.template_name} />
                <SummaryRow k="Type" v={isBlank ? 'Custom' : tpl?.category} />
                <SummaryRow k="Title" v={title} />
                <SummaryRow k="Linked" v={linkKind === 'none' ? 'No CRM link' : `${linkKind} · ${linkOptions.find(o => o.id === linkedId)?.label || '—'}`} />
                <SummaryRow k="Counterparty" v={`${counterpartyName}${counterpartyLegalName && counterpartyLegalName !== counterpartyName ? ` (${counterpartyLegalName})` : ''}`} />
                <SummaryRow k="Email" v={counterpartyEmail || '—'} />
                <SummaryRow k="Value" v={contractValue ? `₹${Number(contractValue).toLocaleString('en-IN')}` : '—'} />
                <SummaryRow k="Effective" v={effectiveDate} />
                <SummaryRow k="End" v={endDate || '—'} />
              </Card>
            </div>
          )}

          {/* Step 6: Generate */}
          {step === 6 && (
            <div className="text-center py-10 space-y-4">
              <CheckCircle2 className="h-14 w-14 text-emerald-500 mx-auto" />
              <div>
                <h3 className="text-lg font-semibold">Ready to generate</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  We'll create a draft from <strong>{tpl?.template_name}</strong> and open the builder so you can edit clauses, add signers, and export the PDF.
                </p>
              </div>
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <DialogFooter className="px-6 py-3 border-t shrink-0 flex items-center justify-between gap-2 sm:justify-between">
          <Button
            variant="outline"
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as Step) : s))}
            disabled={step === 1}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div className="text-xs text-muted-foreground">Step {step} of 6</div>
          {step < 6 ? (
            <Button
              onClick={() => setStep((s) => ((s + 1) as Step))}
              disabled={!canNext[step]}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleGenerate} disabled={createAgreement.isPending}>
              {createAgreement.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Draft
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const Field: React.FC<{ label: string; value: string; className?: string }> = ({ label, value, className }) => (
  <div className={className}>
    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className="font-medium text-sm mt-0.5 break-words">{value || '—'}</div>
  </div>
);

const SummaryRow: React.FC<{ k: string; v?: string | null }> = ({ k, v }) => (
  <div className="flex items-baseline gap-3 text-sm">
    <span className="w-28 text-xs uppercase tracking-wide text-muted-foreground shrink-0">{k}</span>
    <span className="font-medium break-words">{v || '—'}</span>
  </div>
);
