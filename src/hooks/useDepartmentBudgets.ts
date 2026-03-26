import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export interface DepartmentBudget {
  id: string;
  tenant_id: string;
  department: string;
  fiscal_year: string;
  total_budget: number;
  used_amount: number;
  reserved_amount: number;
  remaining_amount: number;
  currency: string;
  is_active: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useDepartmentBudgets = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'department_budgets', queryKeys: [['department_budgets']] });

  const query = useQuery({
    queryKey: ['department_budgets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('department_budgets' as any)
        .select('*')
        .order('department');
      if (error) throw error;
      return (data as unknown as DepartmentBudget[]) || [];
    },
    enabled: !!user,
  });

  const createBudget = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('department_budgets' as any).insert([{
        ...payload,
        created_by: user!.id,
        tenant_id: profile?.tenant_id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['department_budgets'] });
      toast({ title: 'Budget created' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateBudget = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('department_budgets' as any)
        .update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['department_budgets'] });
      toast({ title: 'Budget updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  // Budget validation helper
  const validateBudget = (department: string, amount: number): { allowed: boolean; budget: DepartmentBudget | null; warning: string | null } => {
    const budgets = query.data || [];
    const currentYear = new Date().getFullYear().toString();
    const budget = budgets.find(b => b.department === department && b.fiscal_year === currentYear && b.is_active);
    if (!budget) return { allowed: true, budget: null, warning: 'No budget set for this department' };
    const remaining = Number(budget.remaining_amount);
    if (amount > remaining) {
      return { allowed: false, budget, warning: `Budget exceeded! Remaining: ₹${remaining.toLocaleString()}, Requested: ₹${amount.toLocaleString()}` };
    }
    if (amount > remaining * 0.8) {
      return { allowed: true, budget, warning: `Warning: This will use ${Math.round((amount / remaining) * 100)}% of remaining budget (₹${remaining.toLocaleString()})` };
    }
    return { allowed: true, budget, warning: null };
  };

  return { ...query, budgets: query.data || [], createBudget, updateBudget, validateBudget };
};
