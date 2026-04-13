import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useState, useCallback, useMemo } from 'react';
import type { Prospect, ProspectStatus, ProspectDataScope } from '@/hooks/useProspects';

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager', 'operations_manager'];
const CLOSED_STATUSES: ProspectStatus[] = ['converted_to_lead', 'not_interested', 'do_not_call'];

export interface ProspectServerFilters {
  search: string;
  statusTab: string; // 'active' | 'all' | specific status
  source: string;
  priority: string;
  enrichment: string;
  assignees: string[];
  serviceCategory: string;
  tag: string;
}

export const DEFAULT_FILTERS: ProspectServerFilters = {
  search: '',
  statusTab: 'active',
  source: 'all',
  priority: 'all',
  enrichment: 'all',
  assignees: [],
  serviceCategory: 'all',
  tag: 'all',
};

type SortField = 'prospect_number' | 'created_at' | 'business_name' | 'status' | 'ai_score' | 'updated_at';
type SortDir = 'asc' | 'desc';

export const useServerPaginatedProspects = (dataScope: ProspectDataScope = 'all') => {
  const { role, user } = useAuth();
  const { tenantId } = useTenantFilter();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState<ProspectServerFilters>(DEFAULT_FILTERS);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const isManagerRole = MANAGER_ROLES.includes(role || '');
  const effectiveScope = isManagerRole ? dataScope : 'my';

  const updateFilter = useCallback(<K extends keyof ProspectServerFilters>(key: K, value: ProspectServerFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const toggleSort = useCallback((field: SortField) => {
    setSortField(prev => {
      if (prev === field) {
        setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        return field;
      }
      setSortDir('desc');
      return field;
    });
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setPage(1);
  }, []);

  // Build query key from all parameters
  const queryKey = useMemo(() => [
    'prospects_paginated', tenantId, effectiveScope, user?.id,
    page, pageSize, filters, sortField, sortDir,
  ], [tenantId, effectiveScope, user?.id, page, pageSize, filters, sortField, sortDir]);

  const { data, isLoading } = useQuery({
    queryKey,
    enabled: !!tenantId && !!user,
    queryFn: async () => {
      // 1. Get junction-assigned prospect IDs for 'my' scope
      let junctionProspectIds: string[] = [];
      if (effectiveScope === 'my' && user?.id) {
        const { data: assignments } = await supabase
          .from('prospect_assignments')
          .select('prospect_id')
          .eq('user_id', user.id);
        junctionProspectIds = (assignments || []).map(a => a.prospect_id);
      }

      // 2. Build base query for count
      const buildQuery = (forCount: boolean) => {
        let q = supabase
          .from('prospects')
          .select(forCount ? '*' : '*', { count: 'exact', head: forCount })
          .eq('tenant_id', tenantId!)
          .is('deleted_at', null);

        // Scope filtering
        if (effectiveScope === 'my' && user?.id) {
          if (role === 'lead_partner') {
            q = q.eq('created_by_user_id', user.id);
          } else if (junctionProspectIds.length > 0) {
            q = q.or(`assigned_sales_executive_id.eq.${user.id},created_by_user_id.eq.${user.id},id.in.(${junctionProspectIds.join(',')})`);
          } else {
            q = q.or(`assigned_sales_executive_id.eq.${user.id},created_by_user_id.eq.${user.id}`);
          }
        }

        // Status tab filter
        if (filters.statusTab === 'active') {
          q = q.not('status', 'in', `(${CLOSED_STATUSES.join(',')})`);
        } else if (filters.statusTab === 'converted_to_lead') {
          q = q.eq('status', 'converted_to_lead');
        } else if (filters.statusTab === 'not_interested') {
          q = q.in('status', ['not_interested', 'do_not_call'] as ProspectStatus[]);
        } else if (filters.statusTab === 'follow_up') {
          q = q.in('status', ['follow_up_required', 'callback_scheduled'] as ProspectStatus[]);
        } else if (filters.statusTab === 'call_attempted') {
          q = q.in('status', ['call_attempted', 'not_reachable', 'connected', 'contacted'] as ProspectStatus[]);
        } else if (filters.statusTab !== 'all') {
          q = q.eq('status', filters.statusTab as ProspectStatus);
        }

        // Source filter
        if (filters.source !== 'all') {
          q = q.eq('source', filters.source as any);
        }

        // Priority filter (AI score ranges)
        if (filters.priority === 'high') {
          q = q.gte('ai_score', 80);
        } else if (filters.priority === 'medium') {
          q = q.gte('ai_score', 50).lt('ai_score', 80);
        } else if (filters.priority === 'low') {
          q = q.lt('ai_score', 50);
        }

        // Enrichment filter
        if (filters.enrichment === 'enriched') {
          q = q.gt('ai_score', 0);
        } else if (filters.enrichment === 'partial') {
          q = q.not('intent_signal', 'is', null);
          q = q.or('ai_score.is.null,ai_score.eq.0');
        } else if (filters.enrichment === 'pending') {
          q = q.is('intent_signal', null);
          q = q.or('ai_score.is.null,ai_score.eq.0');
        }

        // Search (server-side ilike)
        if (filters.search.trim()) {
          const s = filters.search.trim();
          q = q.or(`business_name.ilike.%${s}%,mobile.ilike.%${s}%,contact_person.ilike.%${s}%,email.ilike.%${s}%`);
        }

        // Assignee filter
        if (filters.assignees.length > 0) {
          const userIds = filters.assignees.filter(v => v !== '_unassigned');
          const wantsUnassigned = filters.assignees.includes('_unassigned');
          if (userIds.length > 0 && wantsUnassigned) {
            q = q.or(`assigned_sales_executive_id.in.(${userIds.join(',')}),assigned_sales_executive_id.is.null`);
          } else if (userIds.length > 0) {
            q = q.in('assigned_sales_executive_id', userIds);
          } else if (wantsUnassigned) {
            q = q.is('assigned_sales_executive_id', null);
          }
        }
        // Tag filter
        if (filters.tag !== 'all') {
          q = q.contains('tags', [filters.tag]);
        }

        return q;
      };

      // 3. Get total count
      const { count: totalCount, error: countError } = await buildQuery(true);
      if (countError) throw countError;

      // 4. Get paginated data
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      
      let dataQuery = buildQuery(false)
        .order(sortField, { ascending: sortDir === 'asc' })
        .range(from, to);

      const { data: rows, error } = await dataQuery;
      if (error) throw error;

      // 5. Enrich with related data
      const prospectIds = (rows || []).map(p => p.id);
      const userIds = [...new Set((rows || []).map(p => p.assigned_sales_executive_id).filter(Boolean))] as string[];

      const [profilesRes, assignmentsRes] = await Promise.all([
        userIds.length > 0
          ? supabase.from('profiles').select('id, full_name').in('id', userIds)
          : { data: [] as { id: string; full_name: string }[] },
        prospectIds.length > 0
          ? supabase.from('prospect_assignments').select('prospect_id, user_id').in('prospect_id', prospectIds)
          : { data: [] as { prospect_id: string; user_id: string }[] },
      ]);

      // Fetch profile names for assignment users
      const assignmentUserIds = [...new Set((assignmentsRes.data || []).map(a => a.user_id))];
      const allProfileMap = new Map<string, { id: string; full_name: string }>(
        (profilesRes.data || []).map(p => [p.id, p] as const)
      );
      if (assignmentUserIds.length > 0) {
        const missingIds = assignmentUserIds.filter(id => !allProfileMap.has(id));
        if (missingIds.length > 0) {
          const { data: extra } = await supabase.from('profiles').select('id, full_name').in('id', missingIds);
          (extra || []).forEach(p => allProfileMap.set(p.id, p));
        }
      }

      // Group assignments
      const assignmentsMap = new Map<string, { user_id: string; full_name: string }[]>();
      (assignmentsRes.data || []).forEach(a => {
        const list = assignmentsMap.get(a.prospect_id) || [];
        const profile = allProfileMap.get(a.user_id);
        list.push({ user_id: a.user_id, full_name: profile?.full_name || 'Unknown' });
        assignmentsMap.set(a.prospect_id, list);
      });

      const prospects = (rows || []).map(prospect => ({
        ...prospect,
        assigned_user: prospect.assigned_sales_executive_id
          ? allProfileMap.get(prospect.assigned_sales_executive_id)
          : undefined,
        prospect_assignments: assignmentsMap.get(prospect.id) || [],
      })) as Prospect[];

      return {
        prospects,
        total: totalCount || 0,
        page,
        pageSize,
        totalPages: Math.ceil((totalCount || 0) / pageSize),
      };
    },
  });

  const hasActiveFilters = useMemo(() => 
    filters.statusTab !== 'active' || filters.source !== 'all' ||
    filters.priority !== 'all' || filters.enrichment !== 'all' ||
    filters.assignees.length > 0 || filters.serviceCategory !== 'all' ||
    filters.tag !== 'all' || filters.search !== '',
  [filters]);

  return {
    prospects: data?.prospects || [],
    total: data?.total || 0,
    totalPages: data?.totalPages || 1,
    page,
    pageSize,
    isLoading,
    filters,
    sortField,
    sortDir,
    hasActiveFilters,
    isManagerRole,
    setPage,
    setPageSize: handlePageSizeChange,
    updateFilter,
    clearFilters,
    toggleSort,
  };
};
