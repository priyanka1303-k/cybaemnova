import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import type { HRCandidate } from '@/hooks/useHRModule';

export interface DuplicateMatch {
  candidate: HRCandidate;
  matchType: 'email' | 'phone' | 'name';
  similarity: number;
}

/** Client-side detection: scan provided candidates for matches against (email, phone, name). */
export const detectDuplicates = (
  candidates: HRCandidate[],
  candidate: { email?: string | null; phone?: string | null; full_name?: string | null; id?: string }
): DuplicateMatch[] => {
  const matches: DuplicateMatch[] = [];
  const email = candidate.email?.trim().toLowerCase();
  const phone = candidate.phone?.replace(/\D/g, '');
  const name = candidate.full_name?.trim().toLowerCase();

  for (const c of candidates) {
    if (candidate.id && c.id === candidate.id) continue;
    if (email && c.email && c.email.trim().toLowerCase() === email) {
      matches.push({ candidate: c, matchType: 'email', similarity: 1 });
      continue;
    }
    if (phone && c.phone && c.phone.replace(/\D/g, '') === phone) {
      matches.push({ candidate: c, matchType: 'phone', similarity: 1 });
      continue;
    }
    if (name && c.full_name && c.full_name.trim().toLowerCase() === name) {
      matches.push({ candidate: c, matchType: 'name', similarity: 0.9 });
    }
  }
  return matches;
};

export const useCandidateDuplicates = () => {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_candidate_duplicates', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_candidate_duplicates' as any)
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenant?.id,
  });

  const log = useMutation({
    mutationFn: async (vals: { primary: string; duplicate: string; matchType: string; similarity: number }) => {
      const { error } = await supabase.from('hr_candidate_duplicates' as any).insert([{
        tenant_id: tenant?.id,
        primary_candidate_id: vals.primary,
        duplicate_candidate_id: vals.duplicate,
        match_type: vals.matchType,
        similarity_score: vals.similarity,
      }] as any);
      if (error && !error.message.includes('duplicate key')) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hr_candidate_duplicates'] }),
  });

  const dismiss = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('hr_candidate_duplicates' as any)
        .update({ status: 'dismissed', resolved_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidate_duplicates'] });
      toast({ title: 'Marked as not a duplicate' });
    },
  });

  return { ...query, log, dismiss };
};
