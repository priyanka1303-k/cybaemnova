import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';
import type { PricingCategory } from '@/lib/pricing/costEngine';

export interface CostSheetItem {
  id: string;
  cost_sheet_id: string;
  tenant_id: string;
  library_item_id: string | null;
  category: PricingCategory;
  description: string;
  unit: string;
  quantity: number;
  unit_cost: number;
  markup_percent: number;
  line_cost: number;
  line_price: number;
  notes: string | null;
  sort_order: number;
}

export const useCostSheetItems = (cost_sheet_id?: string) => {
  return useQuery({
    queryKey: ['cost-sheet-items', cost_sheet_id],
    queryFn: async () => {
      if (!cost_sheet_id) return [];
      const { data, error } = await (supabase as any)
        .from('cost_sheet_items')
        .select('*')
        .eq('cost_sheet_id', cost_sheet_id)
        .order('category')
        .order('sort_order');
      if (error) throw error;
      return (data || []) as CostSheetItem[];
    },
    enabled: !!cost_sheet_id,
  });
};

export const useReplaceCostSheetItems = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async ({ cost_sheet_id, items }: { cost_sheet_id: string; items: Partial<CostSheetItem>[] }) => {
      // delete existing then insert all (simple atomic-feeling approach)
      const { error: delErr } = await (supabase as any)
        .from('cost_sheet_items').delete().eq('cost_sheet_id', cost_sheet_id);
      if (delErr) throw delErr;
      if (items.length === 0) return;
      const rows = items.map((it, idx) => ({
        ...it,
        cost_sheet_id,
        tenant_id: tenantId,
        sort_order: idx,
      }));
      // strip id to avoid conflict
      rows.forEach((r: any) => delete r.id);
      const { error } = await (supabase as any).from('cost_sheet_items').insert(rows);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['cost-sheet-items', vars.cost_sheet_id] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};
