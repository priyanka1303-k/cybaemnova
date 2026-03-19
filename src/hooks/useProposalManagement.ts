import { useState, useMemo, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Proposal } from '@/hooks/useInvoices';

export type ProposalStatus = 'draft' | 'sent' | 'accepted' | 'rejected';
export type SortField = 'proposal_number' | 'title' | 'amount' | 'status' | 'created_at';
export type SortDir = 'asc' | 'desc';

export interface ProposalFilters {
  search: string;
  status: string;
  dateFrom: Date | null;
  dateTo: Date | null;
}

export const useProposalManagement = (proposals: Proposal[]) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filters, setFilters] = useState<ProposalFilters>({
    search: '',
    status: 'all',
    dateFrom: null,
    dateTo: null,
  });
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Filtering
  const filtered = useMemo(() => {
    let result = [...proposals];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(p =>
        p.title.toLowerCase().includes(q) ||
        String(p.proposal_number).includes(q) ||
        (p.content?.client?.company || '').toLowerCase().includes(q) ||
        (p.content?.client?.name || '').toLowerCase().includes(q)
      );
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter(p => p.status === filters.status);
    }

    if (filters.dateFrom) {
      result = result.filter(p => new Date(p.created_at) >= filters.dateFrom!);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      result = result.filter(p => new Date(p.created_at) <= to);
    }

    return result;
  }, [proposals, filters]);

  // Sorting
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'proposal_number':
          cmp = (a.proposal_number || 0) - (b.proposal_number || 0);
          break;
        case 'title':
          cmp = (a.title || '').localeCompare(b.title || '');
          break;
        case 'amount':
          cmp = (Number(a.amount) || 0) - (Number(b.amount) || 0);
          break;
        case 'status':
          cmp = (a.status || '').localeCompare(b.status || '');
          break;
        case 'created_at':
          cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDir]);

  const toggleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }, [sortField]);

  // Selection
  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.size === sorted.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sorted.map(p => p.id)));
    }
  }, [sorted, selectedIds.size]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  // Bulk delete
  const bulkDelete = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('proposals').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      clearSelection();
      toast({ title: `${selectedIds.size} proposal(s) deleted` });
    },
    onError: (e: Error) => {
      toast({ title: 'Delete failed', description: e.message, variant: 'destructive' });
    },
  });

  // Bulk status update
  const bulkUpdateStatus = useMutation({
    mutationFn: async ({ ids, status }: { ids: string[]; status: string }) => {
      const updates: any = { status };
      if (status === 'sent') updates.sent_at = new Date().toISOString();
      if (status === 'accepted') updates.accepted_at = new Date().toISOString();
      const { error } = await supabase.from('proposals').update(updates).in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      clearSelection();
      toast({ title: 'Proposals updated' });
    },
  });

  // Duplicate
  const duplicateProposal = useMutation({
    mutationFn: async (proposal: Proposal) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('proposals')
        .insert({
          title: `${proposal.title} (Copy)`,
          content: proposal.content,
          amount: proposal.amount,
          currency: proposal.currency,
          closure_id: proposal.closure_id || undefined,
          created_by: userData.user.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({ title: 'Proposal duplicated' });
    },
  });

  // Delete single
  const deleteProposal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('proposals').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({ title: 'Proposal deleted' });
    },
  });

  // Stats
  const stats = useMemo(() => {
    const total = proposals.length;
    const draft = proposals.filter(p => p.status === 'draft').length;
    const sent = proposals.filter(p => p.status === 'sent').length;
    const accepted = proposals.filter(p => p.status === 'accepted').length;
    const rejected = proposals.filter(p => p.status === 'rejected').length;
    const acceptedRevenue = proposals
      .filter(p => p.status === 'accepted')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return { total, draft, sent, accepted, rejected, acceptedRevenue };
  }, [proposals]);

  return {
    filters,
    setFilters,
    sortField,
    sortDir,
    toggleSort,
    sorted,
    selectedIds,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    bulkDelete,
    bulkUpdateStatus,
    duplicateProposal,
    deleteProposal,
    stats,
  };
};
