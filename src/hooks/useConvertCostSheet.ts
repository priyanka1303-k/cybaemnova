import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import type { ProposalLineItem } from '@/components/proposals/ProposalLineItemsEditor';
import type { CostSheet } from '@/hooks/useCostSheets';
import type { CostSheetItem } from '@/hooks/useCostSheetItems';

/**
 * Map cost sheet items into proposal line items shape.
 * One row per cost-sheet item. Tax % is uniform from the sheet (proposal lines are per-row).
 */
export const costItemsToProposalLineItems = (
  sheet: Pick<CostSheet, 'tax_percent'>,
  items: CostSheetItem[],
): ProposalLineItem[] =>
  items.map((it, idx) => ({
    sr_no: idx + 1,
    item_name: it.description || it.category,
    description: it.notes || '',
    quantity: Number(it.quantity) || 0,
    rate: Number(it.line_price) / Math.max(1, Number(it.quantity) || 1),
    tax_percent: Number(sheet.tax_percent) || 0,
    total: Number(it.line_price) || 0,
  }));

interface FetchedSheet { sheet: CostSheet; items: CostSheetItem[] }

export const fetchCostSheetWithItems = async (id: string): Promise<FetchedSheet> => {
  const { data: sheet, error: e1 } = await (supabase as any)
    .from('cost_sheets').select('*').eq('id', id).maybeSingle();
  if (e1 || !sheet) throw new Error(e1?.message || 'Cost sheet not found');
  const { data: items, error: e2 } = await (supabase as any)
    .from('cost_sheet_items').select('*').eq('cost_sheet_id', id).order('sort_order');
  if (e2) throw new Error(e2.message);
  return { sheet, items: items || [] };
};

/**
 * Convert an approved cost sheet into a draft quotation.
 * Creates the quotation row, then marks the cost sheet as 'converted' and stores quotation_id.
 */
export const useConvertCostSheetToQuotation = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (cost_sheet_id: string) => {
      const { sheet, items } = await fetchCostSheetWithItems(cost_sheet_id);
      if (sheet.status !== 'approved') {
        throw new Error('Only approved cost sheets can be converted');
      }
      if (!items.length) throw new Error('Cost sheet has no items');

      const line_items = items.map((it) => ({
        description: it.description || it.category,
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_cost) * (1 + Number(it.markup_percent) / 100),
        total: Number(it.line_price) || 0,
      }));

      const subtotal = Number(sheet.subtotal) || 0;
      const discount_amount = Number(sheet.discount_amount) || 0;
      const tax_amount = Number(sheet.tax_amount) || 0;
      const total_amount = Number(sheet.final_price) || 0;

      const payload: any = {
        business_name: sheet.title,
        title: sheet.title,
        client_id: sheet.client_id,
        line_items,
        amount: subtotal,
        discount_amount,
        discount_percent: Number(sheet.discount_percent) || 0,
        tax_amount,
        tax_percent: Number(sheet.tax_percent) || 0,
        total_amount,
        currency: sheet.currency,
        internal_notes: `Generated from cost sheet ${sheet.sheet_number || sheet.id}. Margin: ${Number(sheet.margin_percent).toFixed(1)}%`,
        tenant_id: sheet.tenant_id,
        status: 'draft',
      };
      if (sheet.source_type === 'lead' && sheet.source_id) payload.lead_id = sheet.source_id;
      if (sheet.source_type === 'deal' && sheet.source_id) payload.closure_id = sheet.source_id;

      const { data: quotation, error } = await (supabase as any)
        .from('quotations').insert(payload).select('id, formatted_number').single();
      if (error) throw error;

      await (supabase as any)
        .from('cost_sheets')
        .update({ status: 'converted', quotation_id: quotation.id })
        .eq('id', cost_sheet_id);

      return quotation as { id: string; formatted_number: string | null };
    },
    onSuccess: (q) => {
      toast.success(`Quotation ${q.formatted_number || ''} created`);
      qc.invalidateQueries({ queryKey: ['cost-sheets'] });
      qc.invalidateQueries({ queryKey: ['quotations'] });
      navigate(`/finance/quotations/${q.id}`);
    },
    onError: (e: any) => toast.error(e.message || 'Conversion failed'),
  });
};
