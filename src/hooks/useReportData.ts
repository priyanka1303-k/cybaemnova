import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, subMonths, format } from 'date-fns';

// ─── helpers ──────────────────────────────────────────────────────────────────
export const fmtL = (n: number) =>
  n >= 10000000
    ? `₹${(n / 10000000).toFixed(1)}Cr`
    : n >= 100000
    ? `₹${(n / 100000).toFixed(1)}L`
    : n >= 1000
    ? `₹${(n / 1000).toFixed(0)}K`
    : `₹${n.toLocaleString()}`;

function getCutoff(dateRange: string): string | null {
  const now = new Date();
  if (dateRange === '7d') return new Date(now.getTime() - 7 * 86400000).toISOString();
  if (dateRange === '30d') return new Date(now.getTime() - 30 * 86400000).toISOString();
  if (dateRange === '90d') return new Date(now.getTime() - 90 * 86400000).toISOString();
  if (dateRange === '6m') return subMonths(now, 6).toISOString();
  if (dateRange === '1y') return subMonths(now, 12).toISOString();
  return null;
}

function getLast6Months() {
  const result = [];
  for (let i = 5; i >= 0; i--) {
    const start = startOfMonth(subMonths(new Date(), i));
    const end = startOfMonth(subMonths(new Date(), i - 1));
    result.push({ label: format(start, 'MMM'), start, end });
  }
  return result;
}

// ─── fetch ALL report stats in one hook ───────────────────────────────────────
export function useReportData(filters: Record<string, string>) {
  const dateRange = filters.dateRange || '30d';
  const cutoff = getCutoff(dateRange);

  // ── View-driven: revenue summary (SSOT - no frontend aggregation) ──
  const { data: viewRevenueSummary } = useQuery({
    queryKey: ['view-revenue-summary'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_revenue_summary' as any).select('*');
      if (error) return [];
      return data ?? [];
    },
  });

  // ── View-driven: lead conversion funnel (SSOT) ──
  const { data: viewLeadFunnel } = useQuery({
    queryKey: ['view-lead-funnel'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_lead_conversion_funnel' as any).select('*');
      if (error) return null;
      return (data ?? [])[0] ?? null;
    },
  });

  // ── View-driven: sales executive performance (SSOT) ──
  const { data: viewSalesPerformance } = useQuery({
    queryKey: ['view-sales-performance'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_sales_executive_performance' as any).select('*');
      if (error) return [];
      return data ?? [];
    },
  });

  // ── View-driven: project delivery health (SSOT) ──
  const { data: viewProjectHealth } = useQuery({
    queryKey: ['view-project-health'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_project_delivery_health' as any).select('*');
      if (error) return null;
      return (data ?? [])[0] ?? null;
    },
  });

  // ── View-driven: client lifetime value (SSOT) ──
  const { data: viewClientLTV } = useQuery({
    queryKey: ['view-client-ltv'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_client_lifetime_value' as any).select('*').order('lifetime_value', { ascending: false }).limit(20);
      if (error) return [];
      return data ?? [];
    },
  });

  // ── View-driven: user target achievement (SSOT) ──
  const { data: viewTargetAchievement } = useQuery({
    queryKey: ['view-target-achievement'],
    queryFn: async () => {
      const { data, error } = await supabase.from('v_user_target_achievement' as any).select('*');
      if (error) return [];
      return data ?? [];
    },
  });

  // ── Data integrity logs (last run) ──
  const { data: integrityLogs } = useQuery({
    queryKey: ['report-integrity-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('data_integrity_logs' as any)
        .select('*')
        .order('ran_at', { ascending: false })
        .limit(50);
      return (data ?? []) as any[];
    },
  });

  // ── leads ──
  const { data: leadsData, isLoading: leadsLoading } = useQuery({
    queryKey: ['report-leads', filters],
    queryFn: async () => {
      let q = supabase
        .from('leads')
        .select('id, call_status, lead_source, expected_amount, created_at, sales_executive_id, status_reason, lead_priority')
        .is('deleted_at', null);
      if (cutoff) q = q.gte('created_at', cutoff);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── closures (deals) ──
  const { data: closuresData, isLoading: closuresLoading } = useQuery({
    queryKey: ['report-closures', filters],
    queryFn: async () => {
      let q = supabase
        .from('closures')
        .select('id, amount, payment_status, created_at, sales_executive_id, selected_services, currency, deal_probability, business_name')
        .is('deleted_at', null);
      if (cutoff) q = q.gte('created_at', cutoff);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── clients ──
  const { data: clientsData, isLoading: clientsLoading } = useQuery({
    queryKey: ['report-clients', filters],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, created_at, industry_id, city, business_name, company_name')
        .is('deleted_at', null);
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── profiles (sales reps) ──
  const { data: profilesData } = useQuery({
    queryKey: ['report-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('is_active', true)
        .is('deleted_at', null);
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── projects summary ──
  const { data: projectsSummary, isLoading: projectsLoading } = useQuery({
    queryKey: ['report-projects'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_projects_summary');
      if (error) {
        // fallback: direct query
        const { data: projects } = await supabase
          .from('projects')
          .select('id, status, budget, actual_cost')
          .or('is_deleted.is.null,is_deleted.eq.false');
        const p = projects ?? [];
        return {
          total_projects: p.length,
          active_projects: p.filter((x: any) => !['completed', 'cancelled'].includes(x.status)).length,
          completed_projects: p.filter((x: any) => x.status === 'completed').length,
          on_hold_projects: p.filter((x: any) => x.status === 'on_hold').length,
          cancelled_projects: p.filter((x: any) => x.status === 'cancelled').length,
          at_risk_projects: p.filter((x: any) => x.status === 'at_risk').length,
        };
      }
      return data as any ?? {};
    },
  });

  // ── tasks summary ──
  const { data: tasksSummary, isLoading: tasksLoading } = useQuery({
    queryKey: ['report-tasks'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_tasks_summary');
      if (error) {
        const { data: tasks } = await supabase
          .from('tasks')
          .select('id, status, due_date')
          .or('is_deleted.is.null,is_deleted.eq.false');
        const t = tasks ?? [];
        const now = new Date();
        return {
          total_tasks: t.length,
          completed_tasks: t.filter((x: any) => ['done', 'completed'].includes(x.status)).length,
          overdue_tasks: t.filter((x: any) => x.due_date && new Date(x.due_date) < now && !['done', 'completed'].includes(x.status)).length,
          in_progress_tasks: t.filter((x: any) => x.status === 'in_progress').length,
        };
      }
      return data as any ?? {};
    },
  });

  // ── communications summary ──
  const { data: commsSummary, isLoading: commsLoading } = useQuery({
    queryKey: ['report-comms'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_communications_summary');
      if (error) {
        const { data: calls } = await supabase
          .from('call_logs')
          .select('id, call_status, call_outcome, duration_seconds')
          .gte('created_at', new Date(Date.now() - 30 * 86400000).toISOString());
        const c = calls ?? [];
        return {
          total_calls: c.length,
          connected_calls: c.filter((x: any) => x.call_status === 'connected' || x.call_outcome === 'connected').length,
          total_duration_mins: Math.round(c.reduce((s: number, x: any) => s + (x.duration_seconds ?? 0), 0) / 60),
          avg_duration_mins: c.length > 0 ? Math.round(c.reduce((s: number, x: any) => s + (x.duration_seconds ?? 0), 0) / c.length / 60) : 0,
        };
      }
      return data as any ?? {};
    },
  });

  // ── automations summary ──
  const { data: automationsSummary } = useQuery({
    queryKey: ['report-automations'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_automations_summary');
      if (error) {
        const { data: autos } = await supabase
          .from('automations')
          .select('id, is_active, execution_count, success_rate');
        const a = autos ?? [];
        return {
          total_automations: a.length,
          active_automations: a.filter((x: any) => x.is_active).length,
          total_executions: a.reduce((s: number, x: any) => s + (x.execution_count ?? 0), 0),
          avg_success_rate: a.length > 0 ? Math.round(a.reduce((s: number, x: any) => s + (x.success_rate ?? 0), 0) / a.length) : 0,
        };
      }
      return data as any ?? {};
    },
  });

  // ── incentives summary ──
  const { data: incentivesSummary } = useQuery({
    queryKey: ['report-incentives'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_incentives_summary');
      if (error) {
        const { data: payouts } = await (supabase as any)
          .from('incentive_payouts')
          .select('id, amount, status');
        const ip = (payouts ?? []) as any[];
        return {
          total_paid: ip.filter((x: any) => x.status === 'paid').reduce((s: number, x: any) => s + (x.amount ?? 0), 0),
          total_pending: ip.filter((x: any) => x.status === 'pending').reduce((s: number, x: any) => s + (x.amount ?? 0), 0),
          total_records: ip.length,
          paid_records: ip.filter((x: any) => x.status === 'paid').length,
        };
      }
      return data as any ?? {};
    },
  });

  // ── security summary ──
  const { data: securitySummary } = useQuery({
    queryKey: ['report-security'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_security_summary');
      if (error) {
        return { failed_logins: 0, total_exports: 0, permission_changes: 0, total_events_30d: 0 };
      }
      return data as any ?? {};
    },
  });

  // ── security audit log entries (real) ──
  const { data: securityLogEntries } = useQuery({
    queryKey: ['report-security-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('security_audit_logs')
        .select('id, event_type, user_email, ip_address, created_at, success, user_agent')
        .order('created_at', { ascending: false })
        .limit(20);
      return data ?? [];
    },
  });

  // ── client health summary ──
  const { data: clientHealthSummary } = useQuery({
    queryKey: ['report-client-health'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_report_client_health_summary');
      if (error) {
        const { data: health } = await supabase.from('account_health').select('health_score');
        const h = health ?? [];
        return {
          healthy: h.filter((x: any) => (x.health_score ?? 0) >= 80).length,
          good: h.filter((x: any) => (x.health_score ?? 0) >= 60 && (x.health_score ?? 0) < 80).length,
          at_risk: h.filter((x: any) => (x.health_score ?? 0) >= 40 && (x.health_score ?? 0) < 60).length,
          critical: h.filter((x: any) => (x.health_score ?? 0) < 40).length,
          avg_health_score: h.length > 0 ? Math.round(h.reduce((s: number, x: any) => s + (x.health_score ?? 0), 0) / h.length) : 0,
          total: h.length,
        };
      }
      return data as any ?? {};
    },
  });

  // ── top performers via RPC ──
  const { data: topPerformersData } = useQuery({
    queryKey: ['report-top-performers', dateRange],
    queryFn: async () => {
      const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : dateRange === '90d' ? 90 : dateRange === '6m' ? 180 : 365;
      const { data, error } = await supabase.rpc('get_report_top_performers', { p_days: days });
      if (error) return [];
      return data ?? [];
    },
  });

  // ── activity logs for communication report ──
  const { data: activityLogEntries } = useQuery({
    queryKey: ['report-activity-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('activity_logs')
        .select('id, action_type, entity_type, performed_by, created_at')
        .order('created_at', { ascending: false })
        .gte('created_at', new Date(Date.now() - 30 * 86400000).toISOString())
        .limit(500);
      return data ?? [];
    },
  });

  // ── incentive payouts detail ──
  const { data: incentivePayoutsDetail } = useQuery({
    queryKey: ['report-incentive-payouts-detail'],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from('incentive_payouts')
        .select('id, amount, status, user_id, payout_date, created_at, profiles(full_name)')
        .order('amount', { ascending: false })
        .limit(20);
      return (data ?? []) as any[];
    },
  });

  // ── derived stats ──────────────────────────────────────────────────────────
  const leads = leadsData ?? [];
  const closures = closuresData ?? [];
  const clients = clientsData ?? [];
  const profiles = profilesData ?? [];

  const totalLeads = leads.length;
  const closedLeads = leads.filter(l => l.call_status === 'closed').length;
  const lostLeads = leads.filter(l => l.call_status === 'lost').length;
  const hotLeads = leads.filter(l => l.lead_priority === 'hot').length;
  const conversionRate = totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0;

  const totalDealsValue = closures.reduce((s, c) => s + (c.amount ?? 0), 0);
  const paidDeals = closures.filter(c => c.payment_status === 'paid' || c.payment_status === 'partial');
  const receivedRevenue = paidDeals.reduce((s, c) => s + (c.amount ?? 0), 0);
  const avgDealSize = closures.length > 0 ? Math.round(totalDealsValue / closures.length) : 0;

  // ── leads by status ──
  const statusCounts: Record<string, number> = {};
  leads.forEach(l => {
    const s = l.call_status ?? 'unknown';
    statusCounts[s] = (statusCounts[s] ?? 0) + 1;
  });
  const leadsByStatus = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  // ── leads by source ──
  const sourceCounts: Record<string, { count: number; closed: number }> = {};
  leads.forEach(l => {
    const src = l.lead_source ?? 'unknown';
    if (!sourceCounts[src]) sourceCounts[src] = { count: 0, closed: 0 };
    sourceCounts[src].count++;
    if (l.call_status === 'closed') sourceCounts[src].closed++;
  });
  const leadsBySource = Object.entries(sourceCounts)
    .map(([source, v]) => ({
      source,
      count: v.count,
      conversion: v.count > 0 ? Math.round((v.closed / v.count) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // ── monthly trend (last 6 months) ──
  const monthlyTrend = getLast6Months().map(({ label, start, end }) => {
    const monthLeads = leads.filter(l => { const d = new Date(l.created_at); return d >= start && d < end; });
    const monthClosures = closures.filter(c => { const d = new Date(c.created_at); return d >= start && d < end; });
    const revenue = monthClosures.reduce((s, c) => s + (c.amount ?? 0), 0);
    return { month: label, leads: monthLeads.length, closures: monthClosures.length, revenue };
  });

  // ── top sales reps (from RPC if available, else client-side) ──
  const topReps = (topPerformersData && topPerformersData.length > 0)
    ? topPerformersData.map((r: any) => ({
        name: r.full_name,
        leads: Number(r.total_leads),
        closed: Number(r.closed_leads),
        rate: Number(r.conv_rate),
        revenue: Number(r.total_revenue),
      }))
    : (() => {
        const repMap: Record<string, { name: string; leads: number; closed: number; revenue: number }> = {};
        leads.forEach(l => {
          const id = l.sales_executive_id;
          if (!id) return;
          if (!repMap[id]) {
            const p = profiles.find(p => p.id === id);
            repMap[id] = { name: p?.full_name ?? 'Unknown', leads: 0, closed: 0, revenue: 0 };
          }
          repMap[id].leads++;
          if (l.call_status === 'closed') repMap[id].closed++;
        });
        closures.forEach(c => {
          const id = c.sales_executive_id;
          if (id && repMap[id]) repMap[id].revenue += c.amount ?? 0;
        });
        return Object.values(repMap)
          .map(r => ({ ...r, rate: r.leads > 0 ? Math.round((r.closed / r.leads) * 100) : 0 }))
          .sort((a, b) => b.closed - a.closed)
          .slice(0, 10);
      })();

  // ── lost reason ──
  const lostReasonMap: Record<string, number> = {};
  leads.filter(l => l.call_status === 'lost').forEach(l => {
    const r = l.status_reason ?? 'Other';
    lostReasonMap[r] = (lostReasonMap[r] ?? 0) + 1;
  });
  const totalLost = lostLeads || 1;
  const lostReasons = Object.entries(lostReasonMap)
    .map(([reason, count]) => ({ reason, count, pct: Math.round((count / totalLost) * 100) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  if (lostReasons.length === 0 && lostLeads > 0) lostReasons.push({ reason: 'Unspecified', count: lostLeads, pct: 100 });

  // ── win/loss pie ──
  const winLossData = [
    { name: 'Won', value: closedLeads, color: 'hsl(var(--success))' },
    { name: 'Lost', value: lostLeads, color: 'hsl(var(--destructive))' },
  ];

  // ── payment status map ──
  const paymentStatusMap: Record<string, number> = {};
  closures.forEach(c => {
    const s = c.payment_status ?? 'unknown';
    paymentStatusMap[s] = (paymentStatusMap[s] ?? 0) + 1;
  });

  // ── activity breakdown ──
  const activityLogs = activityLogEntries ?? [];
  const callCount = activityLogs.filter(a => ['call', 'called', 'call_made'].includes(a.action_type ?? '')).length;
  const emailCount = activityLogs.filter(a => ['email', 'emailed', 'email_sent'].includes(a.action_type ?? '')).length;
  const meetingCount = activityLogs.filter(a => ['meeting', 'met', 'meeting_done'].includes(a.action_type ?? '')).length;
  const noteCount = activityLogs.filter(a => a.action_type === 'note').length;

  return {
    isLoading: leadsLoading || closuresLoading || clientsLoading || projectsLoading || tasksLoading || commsLoading,
    // raw
    leads,
    closures,
    clients,
    profiles,
    // core stats
    totalLeads,
    closedLeads,
    lostLeads,
    hotLeads,
    conversionRate,
    totalDealsValue,
    receivedRevenue,
    avgDealSize,
    // charts
    leadsByStatus,
    leadsBySource,
    monthlyTrend,
    topReps,
    lostReasons,
    winLossData,
    paymentStatusMap,
    // projects / delivery
    projectsSummary: projectsSummary ?? {} as any,
    tasksSummary: tasksSummary ?? {} as any,
    // communication
    commsSummary: commsSummary ?? {} as any,
    activityLogs,
    callCount,
    emailCount,
    meetingCount,
    noteCount,
    // automations / workflows
    automationsSummary: automationsSummary ?? {} as any,
    // incentives
    incentivesSummary: incentivesSummary ?? {} as any,
    incentivePayoutsDetail: incentivePayoutsDetail ?? [],
    // security
    securitySummary: securitySummary ?? {} as any,
    securityLogEntries: securityLogEntries ?? [],
    // client health
    clientHealthSummary: clientHealthSummary ?? {} as any,
    // formatted helpers
    fmtL,
    // ── SSOT view-driven data (no frontend aggregation) ──
    viewRevenueSummary: (viewRevenueSummary ?? []) as any[],
    viewLeadFunnel: viewLeadFunnel as any,
    viewSalesPerformance: (viewSalesPerformance ?? []) as any[],
    viewProjectHealth: viewProjectHealth as any,
    viewClientLTV: (viewClientLTV ?? []) as any[],
    viewTargetAchievement: (viewTargetAchievement ?? []) as any[],
    integrityLogs: (integrityLogs ?? []) as any[],
  };
}
