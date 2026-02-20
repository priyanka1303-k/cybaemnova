import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type EntityType = 'clients' | 'leads' | 'closures' | 'prospects' | 'ai_prospects' | 'tasks' | 'projects';

interface DependencyInfo {
  entity: string;
  count: number;
  label: string;
}

interface DeleteCheckResult {
  canDelete: boolean;
  dependencies: DependencyInfo[];
  blockers: string[];
}

const ENTITY_LABELS: Record<EntityType, string> = {
  clients: 'Clients',
  leads: 'Leads',
  closures: 'Deals',
  prospects: 'Prospects',
  ai_prospects: 'AI Prospects',
  tasks: 'Tasks',
  projects: 'Projects',
};

const DEPENDENCY_MAP: Record<EntityType, { table: string; column: string; label: string; blocking?: boolean }[]> = {
  clients: [
    { table: 'leads', column: 'client_id', label: 'Leads' },
    { table: 'closures', column: 'client_id', label: 'Deals' },
    { table: 'projects', column: 'client_id', label: 'Projects' },
  ],
  leads: [
    { table: 'closures', column: 'lead_id', label: 'Deals', blocking: true },
  ],
  closures: [],
  prospects: [
    { table: 'leads', column: 'prospect_id', label: 'Converted Leads' },
  ],
  ai_prospects: [
    { table: 'ai_prospect_outreach', column: 'prospect_id', label: 'Outreach' },
    { table: 'ai_prospect_decision_makers', column: 'prospect_id', label: 'Decision Makers' },
    { table: 'ai_prospect_events', column: 'prospect_id', label: 'Events' },
    { table: 'ai_prospect_intent_signals', column: 'prospect_id', label: 'Intent Signals' },
  ],
  tasks: [],
  projects: [
    { table: 'tasks', column: 'project_id', label: 'Tasks' },
  ],
};

// Safety rules - prevent deletion of certain records
const SAFETY_CHECKS: Partial<Record<EntityType, (ids: string[]) => Promise<string[]>>> = {
  closures: async (ids: string[]) => {
    const blockers: string[] = [];
    const { data } = await supabase
      .from('closures')
      .select('id, payment_status')
      .in('id', ids);
    
    data?.forEach(deal => {
      if (deal.payment_status === 'received') {
        blockers.push(`Deal ${deal.id.slice(0, 8)} has received payment and cannot be deleted`);
      }
    });
    return blockers;
  },
};

export const useBulkDelete = (entityType: EntityType) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();

  const canDelete = role === 'admin';
  const canHardDelete = false; // Only super admin via platform portal

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback((ids: string[]) => {
    setSelectedIds(new Set(ids));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const isSelected = useCallback((id: string) => selectedIds.has(id), [selectedIds]);

  const checkDependencies = useCallback(async (ids: string[]): Promise<DeleteCheckResult> => {
    const dependencies: DependencyInfo[] = [];
    const blockers: string[] = [];

    // Check safety rules
    const safetyCheck = SAFETY_CHECKS[entityType];
    if (safetyCheck) {
      const safetyBlockers = await safetyCheck(ids);
      blockers.push(...safetyBlockers);
    }

    // Check dependencies
    const depConfigs = DEPENDENCY_MAP[entityType] || [];
    for (const dep of depConfigs) {
      const { count } = await supabase
        .from(dep.table as any)
        .select('id', { count: 'exact', head: true })
        .in(dep.column, ids)
        .is('deleted_at' as any, null);

      if (count && count > 0) {
        dependencies.push({ entity: dep.table, count, label: dep.label });
        if (dep.blocking) {
          blockers.push(`${count} ${dep.label} are linked and must be handled first`);
        }
      }
    }

    return {
      canDelete: blockers.length === 0,
      dependencies,
      blockers,
    };
  }, [entityType]);

  const softDelete = useMutation({
    mutationFn: async (ids: string[]) => {
      if (!user?.id) throw new Error('Not authenticated');

      // leads and closures use is_archived for soft-delete (their queries filter on is_archived)
      const usesArchive = entityType === 'leads' || entityType === 'closures';
      const updatePayload = usesArchive
        ? { is_archived: true }
        : { deleted_at: new Date().toISOString(), deleted_by: user.id };

      const { error } = await supabase
        .from(entityType as any)
        .update(updatePayload as any)
        .in('id', ids);

      if (error) throw error;

      // Log deletion (best-effort)
      try {
        await supabase.from('deletion_audit_logs').insert({
          user_id: user.id,
          entity_type: entityType,
          entity_id: ids[0],
          entity_name: `${ids.length} ${ENTITY_LABELS[entityType]}`,
          deletion_type: 'soft',
          action: ids.length > 1 ? 'bulk_delete' : 'delete',
          record_count: ids.length,
          metadata: { ids },
        });
      } catch (_) { /* audit log failure is non-blocking */ }

      return ids.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: [entityType] });
      // Also invalidate related queries
      if (entityType === 'leads') queryClient.invalidateQueries({ queryKey: ['leads'] });
      if (entityType === 'clients') queryClient.invalidateQueries({ queryKey: ['clients'] });
      if (entityType === 'tasks') queryClient.invalidateQueries({ queryKey: ['tasks'] });
      
      toast({ title: `${count} ${ENTITY_LABELS[entityType]} deleted successfully` });
      clearSelection();
    },
    onError: (error: Error) => {
      toast({ title: 'Delete failed', description: error.message, variant: 'destructive' });
    },
  });

  const restoreRecords = useMutation({
    mutationFn: async (ids: string[]) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from(entityType as any)
        .update({ deleted_at: null, deleted_by: null } as any)
        .in('id', ids);

      if (error) throw error;

      await supabase.from('deletion_audit_logs').insert({
        user_id: user.id,
        entity_type: entityType,
        entity_id: ids[0],
        entity_name: `${ids.length} ${ENTITY_LABELS[entityType]}`,
        deletion_type: 'soft',
        action: 'restore',
        record_count: ids.length,
        metadata: { ids },
      });

      return ids.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: [entityType] });
      toast({ title: `${count} ${ENTITY_LABELS[entityType]} restored successfully` });
      clearSelection();
    },
    onError: (error: Error) => {
      toast({ title: 'Restore failed', description: error.message, variant: 'destructive' });
    },
  });

  return {
    selectedIds,
    selectedCount: selectedIds.size,
    toggleSelection,
    selectAll,
    clearSelection,
    isSelected,
    checkDependencies,
    softDelete,
    restoreRecords,
    canDelete,
    canHardDelete,
    entityLabel: ENTITY_LABELS[entityType],
  };
};
