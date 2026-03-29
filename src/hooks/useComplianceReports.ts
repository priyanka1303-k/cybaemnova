import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from './useTenantFilter';
import { usePermissions } from './usePermissions';
import { useCallback } from 'react';

export interface AuditLogEntry {
  id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  old_data: any;
  new_data: any;
  performed_by: string;
  created_at: string;
  ip_address: string | null;
  user_agent: string | null;
  performer_name?: string;
}

interface ComplianceFilters {
  dateFrom?: string;
  dateTo?: string;
  actionType?: string;
  entityType?: string;
  userId?: string;
}

export const useComplianceReports = (filters: ComplianceFilters = {}) => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { isAdmin, isManager, dataScope } = usePermissions();

  const { data: auditLogs = [], isLoading } = useQuery({
    queryKey: ['compliance-audit-logs', tenantId, filters],
    queryFn: async () => {
      if (!tenantId) return [];
      let query = supabase
        .from('activity_logs')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(500);

      if (filters.dateFrom) query = query.gte('created_at', filters.dateFrom);
      if (filters.dateTo) query = query.lte('created_at', filters.dateTo);
      if (filters.actionType) query = query.eq('action_type', filters.actionType);
      if (filters.entityType) query = query.eq('entity_type', filters.entityType);
      if (filters.userId) query = query.eq('performed_by', filters.userId);

      // Scope: non-admins see only own logs
      if (dataScope === 'own') {
        query = query.eq('performed_by', user?.id || '');
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch performer names
      const userIds = [...new Set((data || []).map(d => d.performed_by).filter(Boolean))];
      let nameMap: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);
        profiles?.forEach(p => { nameMap[p.id] = p.full_name || 'Unknown'; });
      }

      return (data || []).map(d => ({
        ...d,
        performer_name: nameMap[d.performed_by] || 'Unknown',
      })) as AuditLogEntry[];
    },
    enabled: !!tenantId,
  });

  const exportToCSV = useCallback(() => {
    if (auditLogs.length === 0) return;

    const headers = ['Timestamp', 'Action', 'Entity Type', 'Entity ID', 'Performed By', 'IP Address'];
    const rows = auditLogs.map(log => [
      new Date(log.created_at).toISOString(),
      log.action_type,
      log.entity_type,
      log.entity_id || '',
      log.performer_name || log.performed_by,
      log.ip_address || '',
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `compliance-audit-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    // Log the export
    if (tenantId && user?.id) {
      supabase.from('compliance_report_exports').insert({
        tenant_id: tenantId,
        report_type: 'audit_log',
        format: 'csv',
        filters: filters as any,
        record_count: auditLogs.length,
        exported_by: user.id,
      } as any);
    }
  }, [auditLogs, filters, tenantId, user?.id]);

  const exportToPDF = useCallback(() => {
    if (auditLogs.length === 0) return;

    // Generate a printable HTML page and trigger print dialog for PDF
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Compliance Audit Report</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; font-size: 11px; }
          h1 { font-size: 18px; margin-bottom: 4px; }
          .meta { color: #666; margin-bottom: 16px; font-size: 10px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
          th { background: #f5f5f5; font-weight: 600; }
          tr:nth-child(even) { background: #fafafa; }
        </style>
      </head>
      <body>
        <h1>Compliance Audit Report</h1>
        <div class="meta">Generated: ${new Date().toLocaleString()} | Records: ${auditLogs.length}</div>
        <table>
          <thead><tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>User</th><th>IP</th></tr></thead>
          <tbody>
            ${auditLogs.map(log => `
              <tr>
                <td>${new Date(log.created_at).toLocaleString()}</td>
                <td>${log.action_type}</td>
                <td>${log.entity_type}${log.entity_id ? ` #${log.entity_id.slice(0, 8)}` : ''}</td>
                <td>${log.performer_name}</td>
                <td>${log.ip_address || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.onload = () => printWindow.print();
    }

    if (tenantId && user?.id) {
      supabase.from('compliance_report_exports').insert({
        tenant_id: tenantId,
        report_type: 'audit_log',
        format: 'pdf',
        filters: filters as any,
        record_count: auditLogs.length,
        exported_by: user.id,
      } as any);
    }
  }, [auditLogs, filters, tenantId, user?.id]);

  return { auditLogs, isLoading, exportToCSV, exportToPDF };
};
