import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useMemo } from 'react';

export interface UnifiedFunnelLead {
  id: string;
  source: 'marketing' | 'sales';
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  stage: string;
  score: number;
  assignee_name: string | null;
  campaign_name: string | null;
  lead_source: string;
  created_at: string;
  updated_at: string;
  mql_at: string | null;
  sql_at: string | null;
  converted_at: string | null;
  original_id: string;
}

const STAGE_ORDER: Record<string, number> = {
  new: 0,
  engaged: 1,
  mql: 2,
  sql: 3,
  interested: 3,
  requirement_discussion: 4,
  proposal_sent: 5,
  negotiation: 6,
  converted: 7,
  won: 8,
  lost: 9,
};

export const useUnifiedLeadFunnel = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  // Marketing leads
  const { data: marketingLeads = [], isLoading: mlLoading } = useQuery({
    queryKey: ['unified-funnel-marketing', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('marketing_leads')
        .select('id, lead_name, email, phone, company_name, status, lead_score, lead_source, created_at, updated_at, mql_at, sql_at, converted_at, campaign_id, assigned_to, is_deleted')
        .eq('tenant_id', tenantId)
        .eq('is_deleted', false);
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  // Sales leads (that don't originate from marketing)
  const { data: salesLeads = [], isLoading: slLoading } = useQuery({
    queryKey: ['unified-funnel-sales', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('leads')
        .select('id, contact_person, email, mobile, business_name, call_status, lead_score, lead_source, created_at, updated_at, is_converted, converted_at, campaign_name, sales_executive_id, is_archived')
        .eq('tenant_id', tenantId)
        .or('is_archived.is.null,is_archived.eq.false');
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  // Stage transitions for funnel metrics
  const { data: transitions = [], isLoading: trLoading } = useQuery({
    queryKey: ['unified-funnel-transitions', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('lead_stage_transitions')
        .select('from_stage, to_stage, transitioned_at, trigger_type, marketing_lead_id, sales_lead_id')
        .eq('tenant_id', tenantId)
        .order('transitioned_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  // Merge into unified list
  const unifiedLeads = useMemo((): UnifiedFunnelLead[] => {
    const mLeads: UnifiedFunnelLead[] = marketingLeads.map((l: any) => ({
      id: `ml-${l.id}`,
      source: 'marketing' as const,
      name: l.lead_name || '',
      email: l.email,
      phone: l.phone,
      company: l.company_name,
      stage: l.status || 'new',
      score: l.lead_score || 0,
      assignee_name: null,
      campaign_name: null,
      lead_source: l.lead_source || 'other',
      created_at: l.created_at,
      updated_at: l.updated_at,
      mql_at: l.mql_at,
      sql_at: l.sql_at,
      converted_at: l.converted_at,
      original_id: l.id,
    }));

    const sLeads: UnifiedFunnelLead[] = salesLeads.map((l: any) => ({
      id: `sl-${l.id}`,
      source: 'sales' as const,
      name: l.contact_person || '',
      email: l.email,
      phone: l.mobile,
      company: l.business_name,
      stage: l.is_converted ? 'converted' : (l.call_status || 'new'),
      score: l.lead_score || 0,
      assignee_name: null,
      campaign_name: l.campaign_name,
      lead_source: l.lead_source || 'other',
      created_at: l.created_at,
      updated_at: l.updated_at,
      mql_at: null,
      sql_at: null,
      converted_at: l.converted_at,
      original_id: l.id,
    }));

    return [...mLeads, ...sLeads].sort((a, b) => 
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [marketingLeads, salesLeads]);

  // Funnel counts
  const funnelMetrics = useMemo(() => {
    const counts: Record<string, number> = {};
    unifiedLeads.forEach(l => {
      counts[l.stage] = (counts[l.stage] || 0) + 1;
    });

    return {
      total: unifiedLeads.length,
      new: counts['new'] || 0,
      engaged: counts['engaged'] || 0,
      mql: counts['mql'] || 0,
      sql: counts['sql'] || 0,
      interested: counts['interested'] || 0,
      converted: counts['converted'] || 0,
      won: counts['won'] || 0,
      lost: counts['lost'] || 0,
      avgScore: unifiedLeads.length > 0
        ? Math.round(unifiedLeads.reduce((s, l) => s + l.score, 0) / unifiedLeads.length)
        : 0,
      bySource: unifiedLeads.reduce((acc, l) => {
        acc[l.lead_source] = (acc[l.lead_source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  }, [unifiedLeads]);

  // Conversion rates
  const conversionRates = useMemo(() => {
    const m = funnelMetrics;
    const topFunnel = m.new + m.engaged + m.mql + m.sql + m.interested + m.converted + m.won + m.lost;
    return {
      newToEngaged: topFunnel > 0 ? Math.round(((m.engaged + m.mql + m.sql + m.converted + m.won) / topFunnel) * 100) : 0,
      engagedToMql: (m.engaged + m.mql + m.sql + m.converted + m.won) > 0
        ? Math.round(((m.mql + m.sql + m.converted + m.won) / (m.engaged + m.mql + m.sql + m.converted + m.won)) * 100) : 0,
      mqlToSql: (m.mql + m.sql + m.converted + m.won) > 0
        ? Math.round(((m.sql + m.converted + m.won) / (m.mql + m.sql + m.converted + m.won)) * 100) : 0,
      sqlToConverted: (m.sql + m.converted + m.won) > 0
        ? Math.round(((m.converted + m.won) / (m.sql + m.converted + m.won)) * 100) : 0,
    };
  }, [funnelMetrics]);

  return {
    unifiedLeads,
    funnelMetrics,
    conversionRates,
    transitions,
    isLoading: mlLoading || slLoading || trLoading,
    STAGE_ORDER,
  };
};
