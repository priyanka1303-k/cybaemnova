import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FileText, FileType2, Code2, FileDown, Loader2 } from 'lucide-react';
import {
  PAGE_SIZES, MARGIN_PRESETS, DEFAULT_PAGE_SETUP,
  exportPdf, exportDocx, exportHtml, exportTxt,
  type PageSize, type Orientation, type MarginPreset, type ExportFormat, type PageSetup,
} from '@/lib/agreements/exportFormats';
import type { Agreement, AgreementSection } from '@/hooks/useAgreements';
import type { CompanyProfile } from '@/hooks/useCompanyProfile';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  agreement: Agreement;
  sections: AgreementSection[];
  company?: CompanyProfile | null;
  defaultFormat?: ExportFormat;
}

const FORMAT_META: Record<ExportFormat, { label: string; icon: React.ComponentType<{ className?: string }>; desc: string }> = {
  pdf:  { label: 'PDF',          icon: FileDown,  desc: 'Print-ready, signature-quality document' },
  docx: { label: 'Word (.docx)', icon: FileType2, desc: 'Editable in Microsoft Word & Google Docs' },
  html: { label: 'HTML',         icon: Code2,     desc: 'Self-contained webpage' },
  txt:  { label: 'Plain text',   icon: FileText,  desc: 'Simple .txt for archives or email' },
};

export const ExportAgreementDialog: React.FC<Props> = ({
  open, onOpenChange, agreement, sections, company, defaultFormat = 'pdf',
}) => {
  const { toast } = useToast();
  const [format, setFormat] = useState<ExportFormat>(defaultFormat);
  const [setup, setSetup] = useState<PageSetup>({ ...DEFAULT_PAGE_SETUP });
  const [busy, setBusy] = useState(false);

  const supportsPageSetup = format !== 'txt';

  const applyPreset = (preset: MarginPreset) => {
    if (preset === 'custom') {
      setSetup(s => ({ ...s, marginPreset: 'custom' }));
      return;
    }
    setSetup(s => ({ ...s, marginPreset: preset, margins: { ...MARGIN_PRESETS[preset] } }));
  };

  const updateMargin = (key: keyof PageSetup['margins'], val: string) => {
    const num = Math.max(0, Math.min(60, Number(val) || 0));
    setSetup(s => ({ ...s, marginPreset: 'custom', margins: { ...s.margins, [key]: num } }));
  };

  const sizeMm = useMemo(() => PAGE_SIZES[setup.size].mm, [setup.size]);

  const handleExport = async () => {
    setBusy(true);
    try {
      if (format === 'pdf') {
        exportPdf({ agreement, sections, company, pageSetup: setup });
      } else if (format === 'docx') {
        await exportDocx({ agreement, sections, company, pageSetup: setup });
      } else if (format === 'html') {
        exportHtml({ agreement, sections, company, pageSetup: setup });
      } else {
        exportTxt({ agreement, sections, company });
      }
      toast({ title: 'Export started', description: `${FORMAT_META[format].label} download is in progress.` });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: 'Export failed', description: e?.message || 'Unable to export', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Export Agreement</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Format */}
          <div>
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Format</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {(Object.keys(FORMAT_META) as ExportFormat[]).map((f) => {
                const meta = FORMAT_META[f];
                const Icon = meta.icon;
                const active = format === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border text-left transition',
                      active
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                        : 'border-border hover:border-primary/40 hover:bg-muted/40',
                    )}
                  >
                    <div className={cn(
                      'h-9 w-9 rounded-md flex items-center justify-center shrink-0',
                      active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    )}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{meta.label}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2">{meta.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {supportsPageSetup && (
            <>
              {/* Page size + orientation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Page size</Label>
                  <Select value={setup.size} onValueChange={(v: PageSize) => setSetup(s => ({ ...s, size: v }))}>
                    <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(PAGE_SIZES) as PageSize[]).map(k => (
                        <SelectItem key={k} value={k}>{PAGE_SIZES[k].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Orientation</Label>
                  <RadioGroup
                    value={setup.orientation}
                    onValueChange={(v: Orientation) => setSetup(s => ({ ...s, orientation: v }))}
                    className="mt-2 flex gap-2"
                  >
                    {(['portrait', 'landscape'] as Orientation[]).map(o => (
                      <label
                        key={o}
                        className={cn(
                          'flex-1 flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer text-sm capitalize transition',
                          setup.orientation === o ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/40',
                        )}
                      >
                        <RadioGroupItem value={o} className="sr-only" />
                        <div className={cn(
                          'rounded-sm border-2 border-current',
                          o === 'portrait' ? 'h-4 w-3' : 'h-3 w-4',
                          setup.orientation === o ? 'text-primary' : 'text-muted-foreground'
                        )} />
                        {o}
                      </label>
                    ))}
                  </RadioGroup>
                </div>
              </div>

              {/* Margins */}
              <div>
                <div className="flex items-baseline justify-between">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Margins (mm)</Label>
                  <span className="text-[11px] text-muted-foreground">
                    Page: {sizeMm.w} × {sizeMm.h} mm
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {(['narrow', 'normal', 'wide', 'custom'] as MarginPreset[]).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className={cn(
                        'px-3 py-2 rounded-md border text-xs font-medium capitalize transition',
                        setup.marginPreset === p
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-border hover:bg-muted/40 text-foreground/70'
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                  {(['top', 'right', 'bottom', 'left'] as const).map(k => (
                    <div key={k}>
                      <Label htmlFor={`m-${k}`} className="text-[11px] text-muted-foreground capitalize">{k}</Label>
                      <Input
                        id={`m-${k}`}
                        type="number"
                        min={0}
                        max={60}
                        step={1}
                        value={setup.margins[k]}
                        onChange={(e) => updateMargin(k, e.target.value)}
                        className="mt-1 h-9"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={handleExport} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Export {FORMAT_META[format].label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
