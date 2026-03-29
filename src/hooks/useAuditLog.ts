import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface AuditLogEntry {
  id: string;
  tenant_id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  performed_by_role: string | null;
  severity: string;
  session_id: string | null;
  created_at: string;
  // Joined
  profiles?: { full_name: string; email: string } | null;
}

/** Roles that can view ALL audit logs */
const AUDIT_ADMIN_ROLES = ['admin', 'tenant_admin', 'founder', 'super_admin'];

/** Roles that can view their own + team audit logs */
const AUDIT_MANAGER_ROLES = ['sales_manager', 'delivery_manager', 'operations_manager', 'branch_manager', 'hr_manager'];

export interface AuditLogFilters {
  entityType?: string;
  action?: string;
  userId?: string;
  severity?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export const useAuditLogs = (filters?: AuditLogFilters) => {
  const { role, user } = useAuth();
  const { tenantId } = useTenantFilter();

  const isAuditAdmin = AUDIT_ADMIN_ROLES.includes(role || '');
  const isAuditManager = AUDIT_MANAGER_ROLES.includes(role || '');

  return useQuery({
    queryKey: ['audit_logs', tenantId, filters, role],
    enabled: !!tenantId && (isAuditAdmin || isAuditManager),
    staleTime: 30 * 1000, // 30 seconds for audit data
    queryFn: async () => {
      let query = supabase
        .from('audit_logs')
        .select('*, profiles:user_id(full_name, email)')
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: false })
        .limit(filters?.limit || 200);

      // Non-admin managers can only see their own logs
      if (!isAuditAdmin && isAuditManager && user?.id) {
        query = query.eq('user_id', user.id);
      }

      if (filters?.entityType) query = query.eq('entity_type', filters.entityType);
      if (filters?.action) query = query.eq('action', filters.action);
      if (filters?.userId) query = query.eq('user_id', filters.userId);
      if (filters?.severity) query = query.eq('severity', filters.severity);
      if (filters?.dateFrom) query = query.gte('created_at', filters.dateFrom);
      if (filters?.dateTo) query = query.lte('created_at', filters.dateTo);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as AuditLogEntry[];
    },
  });
};

/** Manually log a client-side action (for UI events not captured by DB triggers) */
export const useLogAction = () => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();

  return useMutation({
    mutationFn: async (params: {
      action: string;
      entityType: string;
      entityId?: string;
      oldValues?: Record<string, any>;
      newValues?: Record<string, any>;
      severity?: 'info' | 'warning' | 'critical';
    }) => {
      if (!user?.id || !tenantId) return;

      const { error } = await supabase.from('audit_logs').insert({
        tenant_id: tenantId,
        user_id: user.id,
        action: params.action,
        entity_type: params.entityType,
        entity_id: params.entityId || null,
        old_values: params.oldValues || null,
        new_values: params.newValues || null,
        performed_by_role: role || null,
        severity: params.severity || 'info',
        ip_address: null,
      } as any);

      if (error) console.error('Audit log error:', error);
    },
  });
};
