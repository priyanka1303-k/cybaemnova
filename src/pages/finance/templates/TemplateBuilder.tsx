import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Eye, Smartphone, Monitor, Printer, Plus, GripVertical, Trash2, Sparkles, Code2, Download } from 'lucide-react';
import { downloadElementAsPdf } from '@/lib/finance/pdfEngine';
import { toast } from 'sonner';
import PageHeader from '@/components/finance/ui/PageHeader';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import StatusChip from '@/components/finance/ui/StatusChip';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTemplate, useUpsertTemplate, useBrands } from '@/hooks/useDocumentTemplates';
import { DOC_THEMES, DOC_TYPE_BY_KEY, type FinanceDocType } from '@/lib/finance/docTypes';
import { TEMPLATE_VARS, varsForDocType, resolveTemplate } from '@/lib/finance/templateVars';

type BlockType = 'header' | 'customer' | 'items' | 'tax' | 'totals' | 'payment' | 'notes' | 'terms' | 'signature' | 'footer';

interface Block {
  id: string;
  type: BlockType;
  content?: string;
  visible?: boolean;
}

const BLOCK_LIBRARY: { type: BlockType; label: string; defaultContent: string }[] = [
  { type: 'header', label: 'Header', defaultContent: '<h1>{{company_name}}</h1><p>{{company_address}}</p>' },
  { type: 'customer', label: 'Customer', defaultContent: '<strong>Bill To:</strong><br/>{{customer_name}}<br/>{{customer_address}}<br/>GST: {{customer_gst}}' },
  { type: 'items', label: 'Line Items', defaultContent: '__items_table__' },
  { type: 'tax', label: 'Tax Breakdown', defaultContent: '__tax_table__' },
  { type: 'totals', label: 'Totals', defaultContent: '__totals_block__' },
  { type: 'payment', label: 'Payment Info', defaultContent: 'Pay via UPI: {{upi_id}}<br/>Or scan: <img src="{{qr_code}}" />' },
  { type: 'notes', label: 'Notes', defaultContent: '<em>Notes:</em> {{notes}}' },
  { type: 'terms', label: 'Terms & Conditions', defaultContent: '<strong>Terms:</strong> Payment due within 14 days.' },
  { type: 'signature', label: 'Signature', defaultContent: '<img src="{{authorized_signature}}" /><p>Authorized Signatory</p>' },
  { type: 'footer', label: 'Footer', defaultContent: 'Thank you for your business — {{company_name}}' },
];

const DEFAULT_BLOCKS: Block[] = ['header', 'customer', 'items', 'totals', 'payment', 'signature', 'footer'].map((t) => {
  const lib = BLOCK_LIBRARY.find((b) => b.type === t)!;
  return { id: crypto.randomUUID(), type: lib.type, content: lib.defaultContent, visible: true };
});

const SAMPLE_DATA = {
  company_name: 'Cybaem Nova Pvt Ltd',
  company_address: '12 MG Road, Bengaluru 560001',
  company_logo: '',
  customer_name: 'Acme Corp',
  customer_address: '21 Park Street, Mumbai 400001',
  customer_gst: '27ABCDE9999F1Z5',
  doc_number: 'INV-2026-0001',
  invoice_number: 'INV-2026-0001',
  doc_date: '2026-05-08',
  due_date: '2026-05-22',
  subtotal: '₹1,00,000',
  tax_total: '₹17,100',
  cgst_total: '₹8,550',
  sgst_total: '₹8,550',
  grand_total: '₹1,17,100',
  upi_id: 'cybaem@hdfcbank',
  qr_code: '',
  authorized_signature: '',
  notes: 'Delivery within 7 working days.',
};

export default function TemplateBuilder() {
  const { id, docType } = useParams<{ id: string; docType: FinanceDocType }>();
  const navigate = useNavigate();
  const { data: tpl, isLoading } = useTemplate(id);
  const { data: brands = [] } = useBrands();
  const upsert = useUpsertTemplate();

  const [name, setName] = useState('');
  const [theme, setTheme] = useState('modern_saas');
  const [brandId, setBrandId] = useState<string | undefined>();
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('draft');
  const [blocks, setBlocks] = useState<Block[]>(DEFAULT_BLOCKS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | 'print'>('print');
  const [exporting, setExporting] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const handleExportPdf = async () => {
    if (!previewRef.current) return;
    setExporting(true);
    try {
      await downloadElementAsPdf(previewRef.current, {
        filename: `${name || 'template'}-${docType}`,
        watermark: status === 'draft' ? 'DRAFT' : undefined,
      });
      toast.success('PDF exported');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (tpl) {
      setName(tpl.name);
      setTheme(tpl.theme);
      setBrandId(tpl.brand_id ?? undefined);
      setStatus(tpl.status);
      const loadedBlocks = (tpl.layout_json?.blocks as Block[] | undefined) ?? [];
      setBlocks(loadedBlocks.length ? loadedBlocks : DEFAULT_BLOCKS);
    }
  }, [tpl?.id]);

  const selected = blocks.find((b) => b.id === selectedId) ?? null;
  const docMeta = docType ? DOC_TYPE_BY_KEY[docType] : null;
  const themeColor = DOC_THEMES.find((t) => t.key === theme)?.accent ?? '#4F46E5';
  const vars = useMemo(() => (docType ? varsForDocType(docType) : TEMPLATE_VARS), [docType]);

  const addBlock = (type: BlockType) => {
    const lib = BLOCK_LIBRARY.find((b) => b.type === type)!;
    setBlocks((bs) => [...bs, { id: crypto.randomUUID(), type, content: lib.defaultContent, visible: true }]);
  };

  const updateBlock = (id: string, patch: Partial<Block>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const removeBlock = (id: string) => setBlocks((bs) => bs.filter((b) => b.id !== id));

  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((bs) => {
      const idx = bs.findIndex((b) => b.id === id);
      if (idx < 0) return bs;
      const tgt = idx + dir;
      if (tgt < 0 || tgt >= bs.length) return bs;
      const next = [...bs];
      [next[idx], next[tgt]] = [next[tgt], next[idx]];
      return next;
    });
  };

  const handleSave = async () => {
    if (!id || !docType) return;
    await upsert.mutateAsync({
      id,
      doc_type: docType,
      name,
      theme,
      brand_id: brandId,
      status,
      layout_json: { blocks },
    });
  };

  if (isLoading) {
    return <div className="px-6 py-10 text-muted-foreground">Loading template…</div>;
  }

  return (
    <div className="px-4 md:px-6 py-6 space-y-4">
      <PageHeader
        title={name || 'Untitled template'}
        subtitle={`${docMeta?.label ?? 'Document'} · v${tpl?.version ?? 1}`}
        actions={
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('/finance/templates')} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <StatusChip status={status} />
            <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={exporting} className="gap-1.5">
              <Download className="h-4 w-4" /> {exporting ? 'Exporting…' : 'Export PDF'}
            </Button>
            <Button onClick={handleSave} disabled={upsert.isPending} className="gap-1.5">
              <Save className="h-4 w-4" /> Save
            </Button>
          </div>
        }
      />

      {/* 3-pane layout */}
      <div className="grid grid-cols-12 gap-4 min-h-[calc(100vh-220px)]">
        {/* Left — Blocks palette + Settings */}
        <FinanceCard className="col-span-12 lg:col-span-3 p-4 space-y-4">
          <Tabs defaultValue="blocks">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="blocks">Blocks</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <TabsContent value="blocks" className="space-y-2 pt-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Add Block</p>
              <div className="grid grid-cols-2 gap-1.5">
                {BLOCK_LIBRARY.map((b) => (
                  <Button
                    key={b.type}
                    variant="outline"
                    size="sm"
                    className="justify-start text-xs h-8"
                    onClick={() => addBlock(b.type)}
                  >
                    <Plus className="h-3 w-3 mr-1" /> {b.label}
                  </Button>
                ))}
              </div>
              <div className="pt-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold mb-2">Outline</p>
                <div className="space-y-1">
                  {blocks.map((b, i) => (
                    <div
                      key={b.id}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs cursor-pointer hover:bg-muted ${
                        selectedId === b.id ? 'bg-primary/10 text-primary' : ''
                      }`}
                      onClick={() => setSelectedId(b.id)}
                    >
                      <GripVertical className="h-3 w-3 text-muted-foreground" />
                      <span className="capitalize flex-1">{b.type}</span>
                      <button onClick={(e) => { e.stopPropagation(); moveBlock(b.id, -1); }} disabled={i === 0} className="hover:text-foreground disabled:opacity-30">↑</button>
                      <button onClick={(e) => { e.stopPropagation(); moveBlock(b.id, 1); }} disabled={i === blocks.length - 1} className="hover:text-foreground disabled:opacity-30">↓</button>
                      <button onClick={(e) => { e.stopPropagation(); removeBlock(b.id); }} className="hover:text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
            <TabsContent value="settings" className="space-y-3 pt-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Template name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Theme</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DOC_THEMES.map((t) => (
                      <SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Brand</Label>
                <Select value={brandId ?? '__none__'} onValueChange={(v) => setBrandId(v === '__none__' ? undefined : v)}>
                  <SelectTrigger><SelectValue placeholder="No brand" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">No brand</SelectItem>
                    {brands.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
          </Tabs>
        </FinanceCard>

        {/* Center — Canvas / Preview */}
        <div className="col-span-12 lg:col-span-6 space-y-3">
          <FinanceCard className="p-2 flex items-center justify-between">
            <Tabs value={previewMode} onValueChange={(v) => setPreviewMode(v as typeof previewMode)}>
              <TabsList className="h-8">
                <TabsTrigger value="desktop" className="h-7 text-xs gap-1.5"><Monitor className="h-3.5 w-3.5" />Desktop</TabsTrigger>
                <TabsTrigger value="mobile" className="h-7 text-xs gap-1.5"><Smartphone className="h-3.5 w-3.5" />Mobile</TabsTrigger>
                <TabsTrigger value="print" className="h-7 text-xs gap-1.5"><Printer className="h-3.5 w-3.5" />A4</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Eye className="h-3.5 w-3.5" /> Live preview with sample data
            </div>
          </FinanceCard>

          <div className="bg-muted/30 rounded-xl p-4 md:p-8 overflow-auto" style={{ minHeight: '60vh' }}>
            <div
              ref={previewRef}
              className="mx-auto bg-white shadow-lg rounded-md transition-all"
              style={{
                width: previewMode === 'mobile' ? 375 : previewMode === 'print' ? 794 : '100%',
                maxWidth: previewMode === 'desktop' ? 900 : undefined,
                minHeight: previewMode === 'print' ? 1123 : undefined,
                fontFamily: 'Plus Jakarta Sans, sans-serif',
              }}
            >
              <div style={{ padding: '32px 36px' }}>
                <div className="border-b-4 mb-6 pb-3" style={{ borderColor: themeColor }}>
                  <div className="text-[11px] uppercase tracking-wider font-bold" style={{ color: themeColor }}>
                    {docMeta?.label}
                  </div>
                </div>
                {blocks.filter((b) => b.visible !== false).map((b) => (
                  <BlockPreview key={b.id} block={b} accent={themeColor} onClick={() => setSelectedId(b.id)} selected={selectedId === b.id} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right — Inspector */}
        <FinanceCard className="col-span-12 lg:col-span-3 p-4 space-y-3">
          {!selected ? (
            <div className="text-center py-10">
              <Sparkles className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
              <p className="text-xs text-muted-foreground">Select a block to edit</p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Block</p>
                <h3 className="font-semibold capitalize">{selected.type}</h3>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1">
                  <Code2 className="h-3 w-3" /> Content (HTML + variables)
                </Label>
                <Textarea
                  rows={10}
                  value={selected.content ?? ''}
                  onChange={(e) => updateBlock(selected.id, { content: e.target.value })}
                  className="font-mono text-[11px]"
                />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold mb-2">Insert Variable</p>
                <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                  {vars.map((v) => (
                    <button
                      key={v.key}
                      className="w-full text-left text-[11px] px-2 py-1 rounded hover:bg-muted flex items-center justify-between"
                      onClick={() => updateBlock(selected.id, { content: (selected.content ?? '') + ` {{${v.key}}}` })}
                    >
                      <span className="font-mono text-primary">{`{{${v.key}}}`}</span>
                      <span className="text-muted-foreground truncate ml-2">{v.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </FinanceCard>
      </div>
    </div>
  );
}

function BlockPreview({ block, accent, selected, onClick }: { block: Block; accent: string; selected: boolean; onClick: () => void }) {
  const data = SAMPLE_DATA;
  if (block.type === 'items') {
    return (
      <div className={`my-4 ${selected ? 'ring-2 ring-primary rounded' : ''}`} onClick={onClick}>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr style={{ background: `${accent}11` }}>
              <th className="text-left p-2">Item</th>
              <th className="text-right p-2">Qty</th>
              <th className="text-right p-2">Rate</th>
              <th className="text-right p-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {[
              { name: 'Premium Subscription', qty: 12, rate: 5000, amount: 60000 },
              { name: 'Implementation Fee', qty: 1, rate: 40000, amount: 40000 },
            ].map((r, i) => (
              <tr key={i} className={i % 2 ? 'bg-muted/30' : ''}>
                <td className="p-2">{r.name}</td>
                <td className="p-2 text-right">{r.qty}</td>
                <td className="p-2 text-right">₹{r.rate.toLocaleString('en-IN')}</td>
                <td className="p-2 text-right">₹{r.amount.toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (block.type === 'totals') {
    return (
      <div className={`my-4 flex justify-end ${selected ? 'ring-2 ring-primary rounded' : ''}`} onClick={onClick}>
        <div className="w-64 text-sm space-y-1">
          <Row label="Subtotal" value={data.subtotal} />
          <Row label="CGST" value={data.cgst_total} />
          <Row label="SGST" value={data.sgst_total} />
          <div className="pt-2 mt-2 border-t font-semibold flex justify-between" style={{ color: accent }}>
            <span>Grand Total</span>
            <span>{data.grand_total}</span>
          </div>
        </div>
      </div>
    );
  }
  if (block.type === 'tax') {
    return (
      <div className={`my-4 ${selected ? 'ring-2 ring-primary rounded' : ''}`} onClick={onClick}>
        <div className="text-xs text-muted-foreground">Tax Breakdown · CGST 9% / SGST 9%</div>
      </div>
    );
  }
  const html = resolveTemplate(block.content ?? '', data as Record<string, unknown>);
  return (
    <div
      className={`my-3 ${selected ? 'ring-2 ring-primary rounded p-1' : ''} ${block.type === 'header' ? 'mb-6' : ''}`}
      onClick={onClick}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
