import React, { useMemo, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList, Sparkles, Calculator, TrendingUp, FileText, Receipt, ShieldCheck,
  Loader2, Plus, Trash2, CheckCircle2, ArrowRight, ArrowLeft,
} from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';
import { useProspects } from '@/hooks/useProspects';
import { useSaveCostSheet, useCostSheetStatusTransition } from '@/hooks/useCostSheets';
import { useReplaceCostSheetItems } from '@/hooks/useCostSheetItems';
import { useAICPQAnalyze, type CPQCostComponent, type CPQAnalysisResult } from '@/hooks/useAICPQAnalyze';
import { useConvertCostSheetToQuotation } from '@/hooks/useConvertCostSheet';
import { computeCostSheet, CATEGORY_LABELS, type PricingCategory } from '@/lib/pricing/costEngine';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';

interface Props { open: boolean; onOpenChange: (open: boolean) => void; }

type Step = 'intake' | 'ai' | 'cost' | 'pricing' | 'proposal' | 'quotation' | 'approval';
const STEPS: { key: Step; label: string; icon: React.ComponentType<any> }[] = [
  { key: 'intake', label: '1. Intake', icon: ClipboardList },
  { key: 'ai', label: '2. AI Analysis', icon: Sparkles },
  { key: 'cost', label: '3. Cost Breakdown', icon: Calculator },
  { key: 'pricing', label: '4. Pricing', icon: TrendingUp },
  { key: 'proposal', label: '5. Proposal', icon: FileText },
  { key: 'quotation', label: '6. Quotation', icon: Receipt },
  { key: 'approval', label: '7. Approval', icon: ShieldCheck },
];

const fmt = (n: number, c = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0);

const CPQWizard: React.FC<Props> = ({ open, onOpenChange }) => {
  const navigate = useNavigate();
  const { tenantId } = useTenantFilter();
  const [step, setStep] = useState<Step>('intake');

  // Intake state
  const [sourceType, setSourceType] = useState<'lead' | 'prospect' | 'manual'>('manual');
  const [sourceId, setSourceId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [industry, setIndustry] = useState('');
  const [projectType, setProjectType] = useState('');
  const [userCount, setUserCount] = useState<number | ''>('');
  const [supportModel, setSupportModel] = useState('');
  const [budget, setBudget] = useState<number | ''>('');
  const [intakeNotes, setIntakeNotes] = useState('');
  const [currency] = useState('INR');

  const { leads = [] } = useLeads() as any;
  const { prospects = [] } = useProspects() as any;

  // AI / Cost / Pricing state
  const [analysis, setAnalysis] = useState<CPQAnalysisResult | null>(null);
  const [components, setComponents] = useState<CPQCostComponent[]>([]);
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(18);
  const [selectedTier, setSelectedTier] = useState<'competitive' | 'recommended' | 'premium'>('recommended');
  const [finalOverride, setFinalOverride] = useState<number | ''>('');

  // Persisted ID
  const [costSheetId, setCostSheetId] = useState<string | null>(null);
  const [proposalId, setProposalId] = useState<string | null>(null);

  // Hooks
  const aiAnalyze = useAICPQAnalyze();
  const saveSheet = useSaveCostSheet();
  const replaceItems = useReplaceCostSheetItems();
  const transition = useCostSheetStatusTransition();
  const convertToQuote = useConvertCostSheetToQuotation();

  const calc = useMemo(() => computeCostSheet(
    components.map(c => ({ quantity: c.quantity, unit_cost: c.unit_cost, markup_percent: c.markup_percent })),
    {
      discount_percent: discount,
      tax_percent: tax,
      final_price_override: finalOverride === '' ? null : Number(finalOverride),
      min_margin_threshold: 15,
    },
  ), [components, discount, tax, finalOverride]);

  // Auto-fill from selected lead/prospect
  const handleSourceSelect = (type: 'lead' | 'prospect', id: string) => {
    setSourceType(type);
    setSourceId(id);
    if (type === 'lead') {
      const l = leads.find((x: any) => x.id === id);
      if (l) {
        setTitle(`CPQ - ${l.business_name}`);
        setIntakeNotes(l.remarks || '');
        if (l.expected_amount) setBudget(Number(l.expected_amount));
      }
    } else {
      const p = prospects.find((x: any) => x.id === id);
      if (p) {
        setTitle(`CPQ - ${p.business_name}`);
        setIntakeNotes(p.notes || p.description || '');
      }
    }
  };

  const runAI = async () => {
    try {
      const res = await aiAnalyze.mutateAsync({
        source_type: sourceType,
        source_id: sourceType !== 'manual' ? sourceId : undefined,
        manual: {
          title, industry, project_type: projectType,
          user_count: userCount ? Number(userCount) : undefined,
          support_model: supportModel, notes: intakeNotes,
          budget: budget ? Number(budget) : undefined,
        },
        currency,
      });
      setAnalysis(res);
      setComponents(res.cost_components);
      if (res.analysis.industry && !industry) setIndustry(res.analysis.industry);
      if (res.analysis.project_type && !projectType) setProjectType(res.analysis.project_type);
      toast.success('AI analysis complete');
      setStep('cost');
    } catch { /* handled */ }
  };

  const persistSheet = async (status: 'draft' | 'pending_approval' = 'draft'): Promise<string | null> => {
    const payload: any = {
      title: title || `CPQ ${new Date().toLocaleDateString()}`,
      industry: industry || null,
      currency,
      discount_percent: discount,
      tax_percent: tax,
      total_cost: calc.totals.total_cost,
      total_markup: calc.totals.total_markup,
      subtotal: calc.totals.subtotal,
      discount_amount: calc.totals.discount_amount,
      tax_amount: calc.totals.tax_amount,
      recommended_price: calc.totals.recommended_price,
      final_price: calc.totals.final_price,
      margin_percent: calc.totals.margin_percent,
      approval_required: calc.totals.approval_required,
      notes: intakeNotes || null,
      status,
    };
    if (!costSheetId) {
      payload.source_type = sourceType;
      payload.source_id = sourceType !== 'manual' ? sourceId : null;
    }
    const id = await saveSheet.mutateAsync({ id: costSheetId || undefined, payload });
    await replaceItems.mutateAsync({
      cost_sheet_id: id,
      items: components.map((c, idx) => ({
        category: c.category as PricingCategory,
        description: c.description,
        unit: c.unit || 'unit',
        quantity: c.quantity,
        unit_cost: c.unit_cost,
        markup_percent: c.markup_percent,
        line_cost: calc.lines[idx]?.line_cost || 0,
        line_price: calc.lines[idx]?.line_price || 0,
      })),
    });
    setCostSheetId(id);
    return id;
  };

  const updateComp = (i: number, patch: Partial<CPQCostComponent>) =>
    setComponents(prev => prev.map((c, idx) => idx === i ? { ...c, ...patch } : c));
  const addComp = () => setComponents(prev => [...prev, { category: 'other', description: '', quantity: 1, unit_cost: 0, markup_percent: 20 }]);
  const removeComp = (i: number) => setComponents(prev => prev.filter((_, idx) => idx !== i));

  const applyTier = (tier: 'competitive' | 'recommended' | 'premium') => {
    setSelectedTier(tier);
    if (analysis) setFinalOverride(analysis.pricing[tier]);
  };

  const createProposal = async () => {
    const id = await persistSheet('draft');
    if (!id) return;
    // Create draft proposal linked to cost sheet
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('Not authenticated');
      const { data: prop, error } = await (supabase as any)
        .from('proposals')
        .insert({
          tenant_id: tenantId,
          created_by: uid,
          title: title || 'CPQ Proposal',
          amount: Math.round(calc.totals.final_price),
          currency,
          subtotal: calc.totals.subtotal,
          tax_amount: calc.totals.tax_amount,
          tax_rate: tax,
          margin_percent: calc.totals.margin_percent,
          status: 'draft',
          assumptions: analysis?.proposal_outline?.scope?.join('\n') || null,
          engagement_notes: analysis?.analysis.summary || null,
          lead_id: sourceType === 'lead' ? sourceId : null,
        })
        .select('id').single();
      if (error) throw error;
      setProposalId(prop.id);
      await (supabase as any).from('proposal_cost_mapping').insert({
        tenant_id: tenantId, cost_sheet_id: id, proposal_id: prop.id, mapping_type: 'pricing_table',
      });
      await (supabase as any).from('cost_sheets').update({ proposal_id: prop.id }).eq('id', id);
      toast.success('Proposal created');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const submitForApproval = async () => {
    const id = await persistSheet('pending_approval');
    if (id) toast.success('Submitted for approval');
  };

  const goNext = () => {
    const i = STEPS.findIndex(s => s.key === step);
    if (i < STEPS.length - 1) setStep(STEPS[i + 1].key);
  };
  const goPrev = () => {
    const i = STEPS.findIndex(s => s.key === step);
    if (i > 0) setStep(STEPS[i - 1].key);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[1200px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Smart CPQ Wizard
            {costSheetId && <Badge variant="outline" className="ml-2">Saved</Badge>}
          </SheetTitle>
        </SheetHeader>

        <Tabs value={step} onValueChange={(v: any) => setStep(v)} className="mt-4">
          <TabsList className="grid grid-cols-7 w-full h-auto">
            {STEPS.map(s => {
              const Icon = s.icon;
              return (
                <TabsTrigger key={s.key} value={s.key} className="flex flex-col gap-1 py-2 text-[11px]">
                  <Icon className="h-3.5 w-3.5" /> {s.label}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* STEP 1: INTAKE */}
          <TabsContent value="intake" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">Pull from CRM (optional)</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Lead</Label>
                  <Select value={sourceType === 'lead' ? sourceId : ''} onValueChange={(v) => handleSourceSelect('lead', v)}>
                    <SelectTrigger><SelectValue placeholder="Select lead…" /></SelectTrigger>
                    <SelectContent>
                      {leads.slice(0, 50).map((l: any) => (
                        <SelectItem key={l.id} value={l.id}>{l.business_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Prospect</Label>
                  <Select value={sourceType === 'prospect' ? sourceId : ''} onValueChange={(v) => handleSourceSelect('prospect', v)}>
                    <SelectTrigger><SelectValue placeholder="Select prospect…" /></SelectTrigger>
                    <SelectContent>
                      {prospects.slice(0, 50).map((p: any) => (
                        <SelectItem key={p.id} value={p.id}>{p.business_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {sourceType !== 'manual' && (
                <Button variant="ghost" size="sm" onClick={() => { setSourceType('manual'); setSourceId(''); }}>Clear & use manual</Button>
              )}
            </Card>

            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">Requirement intake</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label>Title</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Acme Corp - CRM Implementation" />
                </div>
                <div><Label>Industry</Label><Input value={industry} onChange={e => setIndustry(e.target.value)} placeholder="IT Services" /></div>
                <div><Label>Project type</Label><Input value={projectType} onChange={e => setProjectType(e.target.value)} placeholder="AMC / Software Dev / Cloud…" /></div>
                <div><Label>User count</Label><Input type="number" value={userCount} onChange={e => setUserCount(e.target.value === '' ? '' : Number(e.target.value))} /></div>
                <div>
                  <Label>Support model</Label>
                  <Select value={supportModel} onValueChange={setSupportModel}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="8x5">8x5</SelectItem>
                      <SelectItem value="16x5">16x5</SelectItem>
                      <SelectItem value="24x7">24x7</SelectItem>
                      <SelectItem value="best_effort">Best effort</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2"><Label>Budget (optional)</Label><Input type="number" value={budget} onChange={e => setBudget(e.target.value === '' ? '' : Number(e.target.value))} /></div>
                <div className="col-span-2"><Label>Notes / Requirements</Label><Textarea rows={4} value={intakeNotes} onChange={e => setIntakeNotes(e.target.value)} /></div>
              </div>
            </Card>
          </TabsContent>

          {/* STEP 2: AI ANALYSIS */}
          <TabsContent value="ai" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">AI Requirement & Pricing Analysis</h3>
                <Button onClick={runAI} disabled={aiAnalyze.isPending}>
                  {aiAnalyze.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                  Run AI Analysis
                </Button>
              </div>
              {!analysis && <p className="text-sm text-muted-foreground">Click <strong>Run AI Analysis</strong> to generate requirement insights, recommended cost components, and pricing tiers.</p>}
              {analysis && (
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">Industry:</span> <strong>{analysis.analysis.industry}</strong></div>
                  <div><span className="text-muted-foreground">Project Type:</span> <strong>{analysis.analysis.project_type}</strong></div>
                  <div><span className="text-muted-foreground">Complexity:</span> <Badge>{analysis.analysis.complexity}</Badge></div>
                  <div><span className="text-muted-foreground">Timeline:</span> <strong>{analysis.analysis.timeline_months ?? '—'} months</strong></div>
                  <div className="col-span-2"><span className="text-muted-foreground">Summary:</span> {analysis.analysis.summary}</div>
                  <div className="col-span-2 text-xs text-muted-foreground italic">{analysis.pricing.reasoning}</div>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* STEP 3: COST */}
          <TabsContent value="cost" className="space-y-4 mt-4">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">Cost Breakdown</h3>
                <Button size="sm" variant="outline" onClick={addComp}><Plus className="h-3 w-3 mr-1" /> Add line</Button>
              </div>
              <div className="space-y-2">
                {components.length === 0 && <div className="text-sm text-muted-foreground py-6 text-center">No components yet. Run AI analysis or add manually.</div>}
                {components.map((c, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-end p-2 border rounded">
                    <div className="col-span-2">
                      <Label className="text-[10px] uppercase">Category</Label>
                      <Select value={c.category} onValueChange={(v: any) => updateComp(i, { category: v })}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => <SelectItem key={k} value={k}>{lbl}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-4">
                      <Label className="text-[10px] uppercase">Description</Label>
                      <Input value={c.description} onChange={e => updateComp(i, { description: e.target.value })} />
                    </div>
                    <div className="col-span-1"><Label className="text-[10px] uppercase">Qty</Label><Input type="number" value={c.quantity} onChange={e => updateComp(i, { quantity: Number(e.target.value) })} /></div>
                    <div className="col-span-2"><Label className="text-[10px] uppercase">Unit cost</Label><Input type="number" value={c.unit_cost} onChange={e => updateComp(i, { unit_cost: Number(e.target.value) })} /></div>
                    <div className="col-span-1"><Label className="text-[10px] uppercase">M%</Label><Input type="number" value={c.markup_percent} onChange={e => updateComp(i, { markup_percent: Number(e.target.value) })} /></div>
                    <div className="col-span-1 text-right text-sm tabular-nums pt-5">{fmt(calc.lines[i]?.line_price || 0, currency)}</div>
                    <div className="col-span-1 flex justify-end"><Button size="icon" variant="ghost" onClick={() => removeComp(i)}><Trash2 className="h-4 w-4" /></Button></div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t">
                <div><Label>Discount %</Label><Input type="number" value={discount} onChange={e => setDiscount(Number(e.target.value))} /></div>
                <div><Label>Tax %</Label><Input type="number" value={tax} onChange={e => setTax(Number(e.target.value))} /></div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Subtotal</div>
                  <div className="font-bold tabular-nums">{fmt(calc.totals.subtotal, currency)}</div>
                </div>
              </div>
              <div className="flex justify-between items-center mt-3 pt-3 border-t">
                <span className="text-sm">Total Cost <strong className="tabular-nums">{fmt(calc.totals.total_cost, currency)}</strong></span>
                <span className="text-sm">Margin <strong>{calc.totals.margin_percent.toFixed(1)}%</strong></span>
                <span className="text-base">Recommended <strong className="tabular-nums text-primary">{fmt(calc.totals.recommended_price, currency)}</strong></span>
              </div>
            </Card>
            <Button onClick={() => persistSheet('draft').then(id => id && toast.success('Saved'))} variant="outline">Save Draft</Button>
          </TabsContent>

          {/* STEP 4: PRICING */}
          <TabsContent value="pricing" className="space-y-4 mt-4">
            <div className="grid grid-cols-3 gap-3">
              {(['competitive', 'recommended', 'premium'] as const).map(tier => {
                const price = analysis?.pricing[tier] ?? (tier === 'competitive' ? calc.totals.recommended_price * 0.88 : tier === 'premium' ? calc.totals.recommended_price * 1.18 : calc.totals.recommended_price);
                const active = selectedTier === tier;
                return (
                  <Card key={tier} className={`p-4 cursor-pointer transition ${active ? 'border-primary ring-2 ring-primary/30' : ''}`} onClick={() => applyTier(tier)}>
                    <div className="text-xs uppercase text-muted-foreground">{tier}</div>
                    <div className="text-2xl font-bold tabular-nums mt-2">{fmt(price, currency)}</div>
                    {active && <Badge className="mt-2"><CheckCircle2 className="h-3 w-3 mr-1" /> Selected</Badge>}
                  </Card>
                );
              })}
            </div>
            {analysis?.pricing.market_average && (
              <Card className="p-3 text-sm flex justify-between"><span>Market Average</span><strong className="tabular-nums">{fmt(analysis.pricing.market_average, currency)}</strong></Card>
            )}
            <Card className="p-4">
              <Label>Final Price (override)</Label>
              <Input type="number" value={finalOverride} placeholder={String(calc.totals.recommended_price)} onChange={e => setFinalOverride(e.target.value === '' ? '' : Number(e.target.value))} />
              <div className="text-sm mt-2">Effective Final: <strong className="tabular-nums">{fmt(calc.totals.final_price, currency)}</strong> · Margin <strong>{calc.totals.margin_percent.toFixed(1)}%</strong></div>
              {calc.totals.approval_required && (
                <div className="text-xs mt-2 p-2 bg-yellow-500/10 border border-yellow-500/30 rounded">⚠ Margin below threshold — manager approval required.</div>
              )}
            </Card>
          </TabsContent>

          {/* STEP 5: PROPOSAL */}
          <TabsContent value="proposal" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">Proposal generation</h3>
              <p className="text-sm text-muted-foreground">Creates a draft proposal mapped to this cost sheet, pre-filled with AI-suggested scope, deliverables, SLA, and payment milestones.</p>
              {analysis?.proposal_outline && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {(['scope', 'deliverables', 'sla', 'payment_milestones'] as const).map(k => (
                    <div key={k}>
                      <div className="font-medium uppercase text-muted-foreground mb-1">{k.replace('_', ' ')}</div>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {(analysis.proposal_outline?.[k] || []).map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Button onClick={createProposal} disabled={!components.length}><FileText className="h-4 w-4 mr-2" /> Create Proposal</Button>
                {proposalId && (
                  <Button variant="outline" onClick={() => navigate(`/sales/proposal-builder?id=${proposalId}`)}>Open in Proposal Builder <ArrowRight className="h-4 w-4 ml-1" /></Button>
                )}
              </div>
            </Card>
          </TabsContent>

          {/* STEP 6: QUOTATION */}
          <TabsContent value="quotation" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">Convert to Quotation</h3>
              <p className="text-sm text-muted-foreground">Approved cost sheets can be converted directly into a draft quotation with all pricing, taxes, and discounts synced.</p>
              <Button
                disabled={!costSheetId || convertToQuote.isPending}
                onClick={() => costSheetId && convertToQuote.mutate(costSheetId)}
              >
                <Receipt className="h-4 w-4 mr-2" /> Convert to Quotation
              </Button>
              {!costSheetId && <p className="text-xs text-muted-foreground">Save the cost sheet first.</p>}
            </Card>
          </TabsContent>

          {/* STEP 7: APPROVAL */}
          <TabsContent value="approval" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">Approval workflow</h3>
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div><div className="text-muted-foreground text-xs">Final Price</div><div className="font-bold tabular-nums">{fmt(calc.totals.final_price, currency)}</div></div>
                <div><div className="text-muted-foreground text-xs">Margin</div><div className="font-bold">{calc.totals.margin_percent.toFixed(1)}%</div></div>
                <div><div className="text-muted-foreground text-xs">Status</div><div className="font-bold">{calc.totals.approval_required ? 'Approval required' : 'Auto-approve eligible'}</div></div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={submitForApproval} disabled={!components.length}>Submit for Approval</Button>
                {costSheetId && (
                  <>
                    <Button variant="outline" onClick={() => transition.mutate({ id: costSheetId, status: 'approved' })}><CheckCircle2 className="h-4 w-4 mr-1" /> Approve</Button>
                    <Button variant="outline" onClick={() => {
                      const r = window.prompt('Rejection reason?');
                      if (r) transition.mutate({ id: costSheetId, status: 'rejected', rejection_reason: r });
                    }}>Reject</Button>
                  </>
                )}
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-between mt-6 pt-4 border-t">
          <Button variant="outline" onClick={goPrev} disabled={STEPS.findIndex(s => s.key === step) === 0}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <Button onClick={goNext} disabled={STEPS.findIndex(s => s.key === step) === STEPS.length - 1}>
            Next <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CPQWizard;
