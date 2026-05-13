import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, FileText, Sparkles } from 'lucide-react';
import { useCostSheets } from '@/hooks/useCostSheets';
import { fetchCostSheetWithItems, costItemsToProposalLineItems } from '@/hooks/useConvertCostSheet';
import type { ProposalLineItem } from '@/components/proposals/ProposalLineItemsEditor';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with line items + computed discount amount + tax % derived from the sheet */
  onInsert: (data: { lineItems: ProposalLineItem[]; discountAmount: number; taxPercent: number; currency: string; title: string }) => void;
}

const formatCurrency = (n: number, c = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0);

const InsertCostSheetDialog: React.FC<Props> = ({ open, onOpenChange, onInsert }) => {
  const [search, setSearch] = useState('');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const { data: sheets = [], isLoading } = useCostSheets({ status: 'approved' });

  const filtered = useMemo(
    () => sheets.filter(s => !search || s.title.toLowerCase().includes(search.toLowerCase())),
    [sheets, search],
  );

  const handlePick = async (id: string) => {
    setLoadingId(id);
    try {
      const { sheet, items } = await fetchCostSheetWithItems(id);
      if (!items.length) { toast.error('Cost sheet has no items'); return; }
      const lineItems = costItemsToProposalLineItems(sheet, items);
      onInsert({
        lineItems,
        discountAmount: Number(sheet.discount_amount) || 0,
        taxPercent: Number(sheet.tax_percent) || 0,
        currency: sheet.currency,
        title: sheet.title,
      });
      toast.success(`Inserted ${lineItems.length} line item${lineItems.length !== 1 ? 's' : ''} from cost sheet`);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load cost sheet');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Insert from Cost Sheet
          </DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search approved cost sheets…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="max-h-[400px] overflow-y-auto space-y-2 pr-1">
          {isLoading && <div className="text-sm text-muted-foreground py-8 text-center">Loading…</div>}
          {!isLoading && filtered.length === 0 && (
            <div className="text-sm text-muted-foreground py-8 text-center">
              No approved cost sheets. Create and approve one in the Pricing Engine first.
            </div>
          )}
          {filtered.map(s => (
            <button
              key={s.id}
              onClick={() => handlePick(s.id)}
              disabled={loadingId !== null}
              className="w-full text-left p-3 border rounded hover:bg-accent transition-colors disabled:opacity-50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{s.title}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {s.industry || '—'} · margin {Number(s.margin_percent).toFixed(1)}% · {s.source_type}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold tabular-nums">{formatCurrency(Number(s.final_price), s.currency)}</div>
                  <div className="text-[10px] text-muted-foreground">{loadingId === s.id ? 'Loading…' : 'Click to insert'}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InsertCostSheetDialog;
