import React, { useEffect, useMemo, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Plus, Trash2, Sparkles, History, Send, CheckCircle2, FileText, LineChart, GitBranch } from 'lucide-react';
import { toast } from 'sonner';
import {
  CATEGORY_LABELS, CATEGORY_ORDER, computeCostSheet, type PricingCategory,
} from '@/lib/pricing/costEngine';
import {
  PRICING_MODE_LABELS, PRICING_MODE_DESCRIPTIONS, PRICING_MODE_MULTIPLIERS, applyPricingMode, type PricingMode,
} from '@/lib/pricing/pricingModes';
import { useCostSheet, useSaveCostSheet, useCostSheetStatusTransition } from '@/hooks/useCostSheets';
import { useCostSheetItems, useReplaceCostSheetItems, type CostSheetItem } from '@/hooks/useCostSheetItems';
import { usePricingLibrary } from '@/hooks/usePricingLibrary';
import { useApplicableMarginRule } from '@/hooks/useMarginRules';
import { useHistoricalPricing, useSaveRecommendation } from '@/hooks/usePricingRecommendations';
import { useAIPricing } from '@/hooks/useAIPricing';
import { useMarketBenchmarks } from '@/hooks/useMarketBenchmarks';
import { usePricingVersions, useSavePricingVersion } from '@/hooks/usePricingVersions';
import MarginGauge from './MarginGauge';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  costSheetId?: string;
  initialSource?: { source_type: 'lead' | 'prospect' | 'deal' | 'manual'; source_id?: string; title?: string; client_id?: string; industry?: string };
}

type DraftItem = Partial<CostSheetItem> & { _key: string };

const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const formatCurrency = (n: number, c = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0);

const CostSheetEditor: React.FC<Props> = ({ open, onOpenChange, costSheetId, initialSource }) => {
  const { data: sheet } = useCostSheet(costSheetId);
  const { data: existingItems = [] } = useCostSheetItems(costSheetId);
  const saveSheet = useSaveCostSheet();
  const replaceItems = useReplaceCostSheetItems();
  const transition = useCostSheetStatusTransition();
  const { data: library = [] } = usePricingLibrary();
  const aiPricing = useAIPricing();
  const saveRec = useSaveRecommendation();
  const saveVersion = useSavePricingVersion();
  const { data: versions = [] } = usePricingVersions(costSheetId);

  // form state
  const [pricingMode, setPricingMode] = useState<PricingMode | null>(null);
  const [title, setTitle] = useState('');
  const [industry, setIndustry] = useState('');
  const [region, setRegion] = useState('');
  const [customerSize, setCustomerSize] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(18);
  const [finalOverride, setFinalOverride] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DraftItem[]>([]);

  const rule = useApplicableMarginRule(sheet?.service_category_id ?? null, industry || null);
  const minMargin = rule?.min_margin_percent ?? 10;
  const recMargin = rule?.recommended_margin_percent ?? 25;
  const approvalThreshold = rule?.requires_approval_below ?? 15;

  const historical = useHistoricalPricing({
    service_category_id: sheet?.service_category_id ?? null,
    industry: industry || null,
    region: region || null,
  });
  const { data: benchmarks = [] } = useMarketBenchmarks({ industry: industry || null, region: region || null });
  const benchmark = benchmarks[0];

  // hydrate
  useEffect(() => {
    if (!open) return;
    if (sheet) {
      setTitle(sheet.title);
      setIndustry(sheet.industry ?? '');
      setRegion(sheet.region ?? '');
      setCustomerSize(sheet.customer_size ?? '');
      setCurrency(sheet.currency);
      setDiscount(Number(sheet.discount_percent));
      setTax(Number(sheet.tax_percent));
      setFinalOverride(sheet.final_price && Number(sheet.final_price) !== Number(sheet.recommended_price) ? Number(sheet.final_price) : '');
      setNotes(sheet.notes ?? '');
    } else if (initialSource) {
      setTitle(initialSource.title ?? `Cost Sheet ${new Date().toLocaleDateString()}`);
      setIndustry(initialSource.industry ?? '');
    } else {
      setTitle(`Cost Sheet ${new Date().toLocaleDateString()}`);
    }
  }, [open, sheet, initialSource]);

  useEffect(() => {
    if (!open) return;
    if (existingItems.length) {
      setItems(existingItems.map(i => ({ ...i, _key: i.id })));
    } else if (!costSheetId) {
      setItems([]);
    }
  }, [open, existingItems, costSheetId]);

  const addRow = (category: PricingCategory) => {
    setItems(prev => [...prev, {
      _key: newKey(),
      category,
      description: '',
      unit: 'unit',
      quantity: 1,
      unit_cost: 0,
      markup_percent: 20,
      line_cost: 0,
      line_price: 0,
    }]);
  };

  const addFromLibrary = (libId: string) => {
    const lib = library.find(l => l.id === libId);
    if (!lib) return;
    setItems(prev => [...prev, {
      _key: newKey(),
      library_item_id: lib.id,
      category: lib.category,
      description: lib.name,
      unit: lib.unit,
      quantity: 1,
      unit_cost: Number(lib.default_cost),
      markup_percent: Number(lib.default_markup_percent),
      line_cost: 0,
      line_price: 0,
    }]);
  };

  const updateRow = (key: string, patch: Partial<DraftItem>) => {
    setItems(prev => prev.map(it => it._key === key ? { ...it, ...patch } : it));
  };

  const removeRow = (key: string) => setItems(prev => prev.filter(it => it._key !== key));

  // live calculation
  const calc = useMemo(() => {
    const c = computeCostSheet(
      items.map(i => ({
        quantity: Number(i.quantity) || 0,
        unit_cost: Number(i.unit_cost) || 0,
        markup_percent: Number(i.markup_percent) || 0,
      })),
      {
        discount_percent: discount,
        tax_percent: tax,
        final_price_override: finalOverride === '' ? null : Number(finalOverride),
        min_margin_threshold: approvalThreshold,
      }
    );
    return c;
  }, [items, discount, tax, finalOverride, approvalThreshold]);

  const itemsByCategory = useMemo(() => {
    const map: Record<string, DraftItem[]> = {};
    items.forEach((it, idx) => {
      const k = it.category || 'other';
      (map[k] ||= []).push({ ...it, _key: it._key, line_cost: calc.lines[idx]?.line_cost, line_price: calc.lines[idx]?.line_price });
    });
    return map;
  }, [items, calc.lines]);

  const persist = async (newStatus?: 'draft' | 'pending_approval'): Promise<string | null> => {
    if (!title.trim()) { toast.error('Title required'); return null; }
    const payload: any = {
      title,
      industry: industry || null,
      region: region || null,
      customer_size: customerSize || null,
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
      notes: notes || null,
    };
    if (!costSheetId && initialSource) {
      payload.source_type = initialSource.source_type;
      payload.source_id = initialSource.source_id ?? null;
      payload.client_id = initialSource.client_id ?? null;
    }
    if (newStatus) payload.status = newStatus;

    const id = await saveSheet.mutateAsync({ id: costSheetId, payload });
    await replaceItems.mutateAsync({
      cost_sheet_id: id,
      items: calc.lines.map((l, idx) => {
        const src = items[idx];
        return {
          library_item_id: src.library_item_id ?? null,
          category: (src.category || 'other') as PricingCategory,
          description: src.description || '',
          unit: src.unit || 'unit',
          quantity: l.quantity,
          unit_cost: l.unit_cost,
          markup_percent: l.markup_percent,
          line_cost: l.line_cost,
          line_price: l.line_price,
          notes: src.notes ?? null,
        };
      }),
    });
    // snapshot version
    try {
      await saveVersion.mutateAsync({
        cost_sheet_id: id,
        total_cost: calc.totals.total_cost,
        subtotal: calc.totals.subtotal,
        recommended_price: calc.totals.recommended_price,
        final_price: calc.totals.final_price,
        margin_percent: calc.totals.margin_percent,
        pricing_mode: pricingMode,
        snapshot: { items: calc.lines, totals: calc.totals, discount, tax },
        note: newStatus ? `Saved as ${newStatus}` : null,
      } as any);
    } catch {/* non-blocking */}
    return id;
  };

  const handleSaveDraft = async () => {
    const id = await persist('draft');
    if (id) toast.success('Draft saved');
  };

  const handleSubmit = async () => {
    const status = calc.totals.approval_required ? 'pending_approval' : 'pending_approval';
    const id = await persist(status);
    if (id) toast.success(calc.totals.approval_required ? 'Submitted for approval (low margin)' : 'Submitted');
  };

  const handleAISuggest = async () => {
    if (!items.length) { toast.error('Add at least one line item'); return; }
    try {
      const rec = await aiPricing.getRecommendation.mutateAsync({
        service_id: sheet?.service_category_id || 'general',
        service_name: title || 'General service',
        client_industry: industry || undefined,
        deal_size: customerSize || undefined,
        currency,
        current_price: calc.totals.recommended_price,
      });
      if (costSheetId) {
        await saveRec.mutateAsync({
          cost_sheet_id: costSheetId,
          source: 'ai',
          recommended_price: rec.recommended_price,
          price_min: rec.price_range.min,
          price_max: rec.price_range.max,
          confidence_percent: rec.confidence_percent,
          reasoning: rec.reasoning,
        });
      }
      toast.success(`AI suggests ${formatCurrency(rec.recommended_price, currency)}`);
      setFinalOverride(rec.recommended_price);
    } catch {/* handled in hook */}
  };

  const isApproved = sheet?.status === 'approved' || sheet?.status === 'converted';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[1100px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {costSheetId ? 'Edit Cost Sheet' : 'New Cost Sheet'}
            {sheet && <Badge variant="outline" className="ml-2">{sheet.status}</Badge>}
          </SheetTitle>
        </SheetHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Left: form + items */}
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Title</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Acme Corp - CRM Implementation" />
              </div>
              <div>
                <Label>Industry</Label>
                <Input value={industry} onChange={e => setIndustry(e.target.value)} placeholder="IT Services" />
              </div>
              <div>
                <Label>Region</Label>
                <Input value={region} onChange={e => setRegion(e.target.value)} placeholder="India" />
              </div>
              <div>
                <Label>Customer Size</Label>
                <Select value={customerSize} onValueChange={setCustomerSize}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="smb">SMB</SelectItem>
                    <SelectItem value="mid_market">Mid-Market</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Currency</Label>
                <Input value={currency} onChange={e => setCurrency(e.target.value.toUpperCase())} maxLength={3} />
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Costing Components</h3>
                <Select onValueChange={addFromLibrary}>
                  <SelectTrigger className="w-56"><SelectValue placeholder="+ Add from library" /></SelectTrigger>
                  <SelectContent>
                    {library.length === 0 && <div className="p-2 text-xs text-muted-foreground">Library is empty</div>}
                    {library.map(l => (
                      <SelectItem key={l.id} value={l.id}>
                        {CATEGORY_LABELS[l.category]} · {l.name} · {formatCurrency(Number(l.default_cost), l.currency)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Accordion type="multiple" defaultValue={CATEGORY_ORDER.slice(0, 4)} className="space-y-1">
                {CATEGORY_ORDER.map(cat => {
                  const rows = itemsByCategory[cat] || [];
                  return (
                    <AccordionItem key={cat} value={cat} className="border rounded-md">
                      <AccordionTrigger className="px-3 hover:no-underline">
                        <div className="flex items-center justify-between w-full pr-2">
                          <span className="font-medium">{CATEGORY_LABELS[cat]}</span>
                          <span className="text-xs text-muted-foreground">
                            {rows.length} item{rows.length !== 1 ? 's' : ''} · {formatCurrency(rows.reduce((s, r) => s + (r.line_price || 0), 0), currency)}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-3 pb-3 space-y-2">
                        {rows.map(row => (
                          <div key={row._key} className="grid grid-cols-12 gap-2 items-end p-2 border rounded">
                            <div className="col-span-4">
                              <Label className="text-[10px] uppercase">Description</Label>
                              <Input value={row.description || ''} onChange={e => updateRow(row._key, { description: e.target.value })} />
                            </div>
                            <div className="col-span-1">
                              <Label className="text-[10px] uppercase">Qty</Label>
                              <Input type="number" min={0} value={row.quantity ?? 1} onChange={e => updateRow(row._key, { quantity: Number(e.target.value) })} />
                            </div>
                            <div className="col-span-2">
                              <Label className="text-[10px] uppercase">Unit Cost</Label>
                              <Input type="number" min={0} value={row.unit_cost ?? 0} onChange={e => updateRow(row._key, { unit_cost: Number(e.target.value) })} />
                            </div>
                            <div className="col-span-1">
                              <Label className="text-[10px] uppercase">M%</Label>
                              <Input type="number" min={0} value={row.markup_percent ?? 0} onChange={e => updateRow(row._key, { markup_percent: Number(e.target.value) })} />
                            </div>
                            <div className="col-span-2 text-right">
                              <Label className="text-[10px] uppercase">Line Price</Label>
                              <div className="text-sm font-medium tabular-nums py-2">{formatCurrency(row.line_price || 0, currency)}</div>
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <Button variant="ghost" size="icon" onClick={() => removeRow(row._key)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => addRow(cat)}>
                          <Plus className="h-3 w-3 mr-1" /> Add row
                        </Button>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
            </div>
          </div>

          {/* Right: live summary */}
          <div className="space-y-4">
            <Card className="p-4 space-y-2">
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Total Cost</span><span className="tabular-nums">{formatCurrency(calc.totals.total_cost, currency)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Markup</span><span className="tabular-nums">{formatCurrency(calc.totals.total_markup, currency)}</span></div>
              <div className="flex justify-between text-sm border-t pt-2"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{formatCurrency(calc.totals.subtotal, currency)}</span></div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <Label className="text-[10px] uppercase">Discount %</Label>
                  <Input type="number" value={discount} onChange={e => setDiscount(Number(e.target.value))} />
                </div>
                <div>
                  <Label className="text-[10px] uppercase">Tax %</Label>
                  <Input type="number" value={tax} onChange={e => setTax(Number(e.target.value))} />
                </div>
              </div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Discount</span><span className="tabular-nums">−{formatCurrency(calc.totals.discount_amount, currency)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Tax</span><span className="tabular-nums">+{formatCurrency(calc.totals.tax_amount, currency)}</span></div>
              <div className="flex justify-between text-base border-t pt-2 font-semibold"><span>Recommended</span><span className="tabular-nums">{formatCurrency(calc.totals.recommended_price, currency)}</span></div>
              <div className="pt-2">
                <Label className="text-[10px] uppercase">Final Price (override)</Label>
                <Input type="number" value={finalOverride} placeholder={String(calc.totals.recommended_price)} onChange={e => setFinalOverride(e.target.value === '' ? '' : Number(e.target.value))} />
              </div>
              <div className="flex justify-between text-base border-t pt-2 font-bold text-primary"><span>Final Price</span><span className="tabular-nums">{formatCurrency(calc.totals.final_price, currency)}</span></div>
            </Card>

            <MarginGauge margin={calc.totals.margin_percent} minMargin={minMargin} recommendedMargin={recMargin} />

            {historical.data && historical.data.won_count > 0 && (
              <Card className="p-4 space-y-1">
                <div className="flex items-center gap-2 text-sm font-medium"><History className="h-4 w-4" /> Historical</div>
                <div className="text-xs text-muted-foreground">{historical.data.won_count} won deals · {historical.data.win_rate.toFixed(0)}% win rate</div>
                <div className="text-sm">Avg <span className="font-medium tabular-nums">{formatCurrency(historical.data.avg, currency)}</span></div>
                <div className="text-xs text-muted-foreground tabular-nums">Range {formatCurrency(historical.data.min, currency)} – {formatCurrency(historical.data.max, currency)}</div>
              </Card>
            )}

            <Card className="p-3 space-y-2">
              <div className="text-xs font-medium flex items-center gap-1"><Sparkles className="h-3 w-3" /> Pricing Modes</div>
              <div className="grid grid-cols-2 gap-1">
                {(Object.keys(PRICING_MODE_LABELS) as PricingMode[]).map(m => (
                  <Button
                    key={m}
                    type="button"
                    size="sm"
                    variant={pricingMode === m ? 'default' : 'outline'}
                    className="text-xs h-auto py-1.5 flex flex-col items-start"
                    onClick={() => {
                      setPricingMode(m);
                      setFinalOverride(applyPricingMode(calc.totals.recommended_price, m));
                    }}
                    title={PRICING_MODE_DESCRIPTIONS[m]}
                  >
                    <span>{PRICING_MODE_LABELS[m]}</span>
                    <span className="text-[10px] opacity-70">×{PRICING_MODE_MULTIPLIERS[m]}</span>
                  </Button>
                ))}
              </div>
            </Card>

            {benchmark && (
              <Card className="p-3 space-y-1">
                <div className="text-xs font-medium flex items-center gap-1"><LineChart className="h-3 w-3" /> Market Intel</div>
                <div className="text-xs text-muted-foreground">{benchmark.industry || 'All industries'}{benchmark.region ? ` · ${benchmark.region}` : ''}</div>
                <div className="text-xs flex justify-between"><span>Market avg</span><span className="tabular-nums font-medium">{formatCurrency(Number(benchmark.market_avg_price), currency)}</span></div>
                <div className="text-xs flex justify-between text-muted-foreground"><span>Range</span><span className="tabular-nums">{formatCurrency(Number(benchmark.market_min_price), currency)} – {formatCurrency(Number(benchmark.market_max_price), currency)}</span></div>
                <div className="text-xs flex justify-between"><span>Competitive bid</span><span className="tabular-nums">{formatCurrency(Number(benchmark.competitive_price), currency)}</span></div>
              </Card>
            )}

            {versions.length > 0 && (
              <Card className="p-3 space-y-1">
                <div className="text-xs font-medium flex items-center gap-1"><GitBranch className="h-3 w-3" /> Versions ({versions.length})</div>
                <div className="max-h-24 overflow-auto space-y-1">
                  {versions.slice(0, 5).map(v => (
                    <div key={v.id} className="text-[11px] flex justify-between gap-2">
                      <span className="text-muted-foreground">v{v.version_number} · {new Date(v.created_at).toLocaleDateString()}</span>
                      <span className="tabular-nums">{formatCurrency(Number(v.final_price), currency)} · {Number(v.margin_percent).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Button variant="outline" className="w-full" onClick={handleAISuggest} disabled={aiPricing.isLoading}>
              <Sparkles className="h-4 w-4 mr-2" /> {aiPricing.isLoading ? 'Analyzing…' : 'AI Pricing Suggestion'}
            </Button>

            {calc.totals.approval_required && (
              <div className="p-3 rounded-md bg-yellow-500/10 border border-yellow-500/30 text-xs">
                Margin {calc.totals.margin_percent.toFixed(1)}% is below threshold ({approvalThreshold}%). Approval required.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={handleSaveDraft} disabled={saveSheet.isPending || replaceItems.isPending}>Save Draft</Button>
          {!isApproved && (
            <Button onClick={handleSubmit} disabled={saveSheet.isPending || replaceItems.isPending}>
              <Send className="h-4 w-4 mr-2" /> Submit{calc.totals.approval_required ? ' for Approval' : ''}
            </Button>
          )}
          {sheet?.status === 'approved' && (
            <>
              <Button variant="secondary" onClick={() => transition.mutate({ id: sheet.id, status: 'converted' })}>
                <CheckCircle2 className="h-4 w-4 mr-2" /> Mark Converted
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CostSheetEditor;
