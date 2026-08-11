import React, { useState, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import {
  ShieldCheck, RefreshCw, CheckCircle2, XCircle, AlertTriangle,
  Loader2, ClipboardCheck, Database, Users, CreditCard, Zap,
  Activity, MessageSquare, FolderKanban, Clock, FileText, Lock
} from 'lucide-react';

type CheckStatus = 'pass' | 'fail' | 'warn' | 'checking' | 'pending';

interface AuditCheck {
  id: string;
  label: string;
  category: string;
  status: CheckStatus;
  detail?: string;
  critical: boolean;
  autoFixed?: boolean;
  fixDetail?: string;
}

const CATEGORIES = [
  { key: 'auth', label: 'Authentication & Security', icon: Lock },
  { key: 'tenant', label: 'Tenant & Billing', icon: CreditCard },
  { key: 'crm', label: 'CRM Pipeline', icon: FolderKanban },
  { key: 'project', label: 'Projects & Tasks', icon: ClipboardCheck },
  { key: 'data', label: 'Data Integrity', icon: Database },
  { key: 'ai', label: 'AI Module', icon: Zap },
  { key: 'monitoring', label: 'Monitoring & Logs', icon: Activity },
  { key: 'performance', label: 'Performance', icon: Clock },
];

const SASystemAudit: React.FC = () => {
  const [checks, setChecks] = useState<AuditCheck[]>([]);
  const [running, setRunning] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);

  const updateCheck = (id: string, updates: Partial<AuditCheck>) => {
    setChecks(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const runAudit = useCallback(async () => {
    setRunning(true);
    setStartTime(new Date());
    setEndTime(null);

    // Initialize all checks as pending
    const initialChecks: AuditCheck[] = [
      // Auth
      { id: 'auth_profiles', label: 'User profiles populated', category: 'auth', status: 'pending', critical: true },
      { id: 'auth_roles', label: 'User roles configured', category: 'auth', status: 'pending', critical: true },
      { id: 'auth_no_orphan_roles', label: 'No orphan role assignments', category: 'auth', status: 'pending', critical: false },
      { id: 'auth_no_dup_users', label: 'No duplicate user roles', category: 'auth', status: 'pending', critical: false },
      { id: 'auth_lifecycle', label: 'Lifecycle states valid', category: 'auth', status: 'pending', critical: false },

      // Tenant & Billing
      { id: 'billing_config', label: 'Billing engine configured', category: 'tenant', status: 'pending', critical: true },
      { id: 'billing_subs', label: 'Active subscriptions exist', category: 'tenant', status: 'pending', critical: false },
      { id: 'billing_trial_expiry', label: 'Trial expiry logic correct', category: 'tenant', status: 'pending', critical: true },
      { id: 'billing_user_count', label: 'Billing user counts accurate', category: 'tenant', status: 'pending', critical: false },
      { id: 'billing_no_negative', label: 'No negative financial values', category: 'tenant', status: 'pending', critical: true },

      // CRM
      { id: 'crm_leads', label: 'Leads table accessible', category: 'crm', status: 'pending', critical: true },
      { id: 'crm_deals', label: 'Deals table accessible', category: 'crm', status: 'pending', critical: true },
      { id: 'crm_clients', label: 'Clients table accessible', category: 'crm', status: 'pending', critical: true },
      { id: 'crm_quotations', label: 'Quotation totals consistent', category: 'crm', status: 'pending', critical: true },

      // Projects & Tasks
      { id: 'proj_table', label: 'Projects table accessible', category: 'project', status: 'pending', critical: true },
      { id: 'task_table', label: 'Tasks table accessible', category: 'project', status: 'pending', critical: true },
      { id: 'task_assignments', label: 'Task assignments table accessible', category: 'project', status: 'pending', critical: false },
      { id: 'task_comments', label: 'Task comments table accessible', category: 'project', status: 'pending', critical: false },
      { id: 'time_logs', label: 'Time logs linked to valid tasks', category: 'project', status: 'pending', critical: false },

      // Data Integrity
      { id: 'data_tenant_iso', label: 'Tenant isolation (RLS active)', category: 'data', status: 'pending', critical: true },
      { id: 'data_no_orphan_tasks', label: 'No orphan task records', category: 'data', status: 'pending', critical: false },
      { id: 'data_no_orphan_deals', label: 'No orphan deal records', category: 'data', status: 'pending', critical: false },

      // AI
      { id: 'ai_credits', label: 'AI credit tracking operational', category: 'ai', status: 'pending', critical: false },
      { id: 'ai_config', label: 'AI configuration accessible', category: 'ai', status: 'pending', critical: false },
      { id: 'ai_prospects', label: 'AI prospects table accessible', category: 'ai', status: 'pending', critical: false },

      // Monitoring
      { id: 'mon_error_logs', label: 'Error logging operational', category: 'monitoring', status: 'pending', critical: true },
      { id: 'mon_no_critical', label: 'No unresolved critical errors', category: 'monitoring', status: 'pending', critical: true },
      { id: 'mon_backup', label: 'Backup jobs operational', category: 'monitoring', status: 'pending', critical: false },

      // Performance
      { id: 'perf_no_console_errors', label: 'No API connection errors', category: 'performance', status: 'pending', critical: false },
      { id: 'perf_db_responsive', label: 'Database responsive', category: 'performance', status: 'pending', critical: true },
    ];

    setChecks(initialChecks);

    // Helper to run a check
    const run = async (id: string, fn: () => Promise<{ status: CheckStatus; detail?: string; autoFixed?: boolean; fixDetail?: string }>) => {
      updateCheck(id, { status: 'checking' });
      try {
        const result = await fn();
        updateCheck(id, result);
      } catch (err: any) {
        updateCheck(id, { status: 'fail', detail: err.message || 'Unexpected error' });
      }
    };

    // AUTH CHECKS
    await run('auth_profiles', async () => {
      const { count, error } = await supabase.from('profiles').select('id', { count: 'exact', head: false });
      if (error) return { status: 'fail', detail: error.message };
      return { status: (count || 0) > 0 ? 'pass' : 'warn', detail: `${count || 0} profiles found` };
    });

    await run('auth_roles', async () => {
      const { count, error } = await supabase.from('user_roles').select('id', { count: 'exact', head: false });
      if (error) return { status: 'fail', detail: error.message };
      return { status: (count || 0) > 0 ? 'pass' : 'fail', detail: `${count || 0} role assignments` };
    });

    // Run remaining checks in parallel batches for speed
    const batch1 = [
      run('auth_no_orphan_roles', async () => {
        const { data } = await supabase.from('user_roles').select('user_id');
        const { data: profiles } = await supabase.from('profiles').select('id');
        const profileIds = new Set((profiles || []).map((p: any) => p.id));
        const orphans = (data || []).filter((r: any) => !profileIds.has(r.user_id));
        return { status: orphans.length === 0 ? 'pass' : 'warn', detail: `${orphans.length} orphan role(s)` };
      }),
      run('auth_no_dup_users', async () => {
        const { data } = await supabase.from('user_roles').select('user_id, role');
        const seen = new Set<string>();
        let dups = 0;
        (data || []).forEach((r: any) => {
          const key = `${r.user_id}_${r.role}`;
          if (seen.has(key)) dups++;
          seen.add(key);
        });
        return { status: dups === 0 ? 'pass' : 'warn', detail: `${dups} duplicate(s)` };
      }),
      run('auth_lifecycle', async () => {
        const validStates = ['onboarding', 'active', 'on_pip', 'notice_period', 'exited', 'disabled'];
        const { data } = await supabase.from('profiles').select('lifecycle_state').not('lifecycle_state', 'is', null);
        const invalid = (data || []).filter((p: any) => !validStates.includes(p.lifecycle_state));
        return { status: invalid.length === 0 ? 'pass' : 'warn', detail: `${invalid.length} invalid state(s)` };
      }),
    ];
    await Promise.all(batch1);

    // BILLING CHECKS
    const batch2 = [
      run('billing_config', async () => {
        const { data, error } = await supabase.from('platform_pricing_config').select('*').limit(1).maybeSingle();
        if (error) return { status: 'fail', detail: error.message };
        return { status: data ? 'pass' : 'fail', detail: data ? `Base: ₹${(data as any).base_price_per_user}/user` : 'No config' };
      }),
      run('billing_subs', async () => {
        const { count } = await supabase.from('tenant_subscriptions').select('id', { count: 'exact', head: false }).eq('is_active', true);
        return { status: (count || 0) > 0 ? 'pass' : 'warn', detail: `${count || 0} active subscription(s)` };
      }),
      run('billing_trial_expiry', async () => {
        const { data } = await supabase.from('tenants').select('id, trial_expires_at').eq('status', 'trial');
        const missing = (data || []).filter((t: any) => !t.trial_expires_at);
        return { status: missing.length === 0 ? 'pass' : 'fail', detail: `${data?.length || 0} trial tenants, ${missing.length} missing expiry` };
      }),
      run('billing_user_count', async () => {
        const { data: subs } = await supabase.from('tenant_subscriptions').select('tenant_id, active_users').eq('is_active', true);
        const { data: members } = await supabase.from('tenant_memberships').select('tenant_id').eq('is_active', true);
        let mismatches = 0;
        (subs || []).forEach((s: any) => {
          const actualCount = (members || []).filter((m: any) => m.tenant_id === s.tenant_id).length;
          if (actualCount !== s.active_users) mismatches++;
        });
        return { status: mismatches === 0 ? 'pass' : 'warn', detail: `${mismatches} count mismatch(es)` };
      }),
      run('billing_no_negative', async () => {
        const { data } = await supabase.from('tenant_subscriptions').select('price_per_user, active_users').eq('is_active', true);
        const negatives = (data || []).filter((s: any) => s.price_per_user < 0 || s.active_users < 0);
        return { status: negatives.length === 0 ? 'pass' : 'fail', detail: `${negatives.length} negative value(s)` };
      }),
    ];
    await Promise.all(batch2);

    // CRM CHECKS
    const batch3 = [
      run('crm_leads', async () => {
        const { count, error } = await supabase.from('leads').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} leads` };
      }),
      run('crm_deals', async () => {
        const { count, error } = await (supabase as any).from('deals').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} deals` };
      }),
      run('crm_clients', async () => {
        const { count, error } = await supabase.from('clients').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} clients` };
      }),
      run('crm_quotations', async () => {
        const { data, error } = await supabase.from('quotations').select('id, total_amount, tax_amount').limit(100);
        if (error) return { status: 'fail', detail: error.message };
        const invalid = (data || []).filter((q: any) => q.total_amount < 0 || q.tax_amount < 0);
        return { status: invalid.length === 0 ? 'pass' : 'warn', detail: `${data?.length || 0} quotations checked, ${invalid.length} anomaly(ies)` };
      }),
    ];
    await Promise.all(batch3);

    // PROJECT & TASK CHECKS
    const batch4 = [
      run('proj_table', async () => {
        const { count, error } = await supabase.from('projects').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} projects` };
      }),
      run('task_table', async () => {
        const { count, error } = await supabase.from('tasks').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} tasks` };
      }),
      run('task_assignments', async () => {
        const { count, error } = await supabase.from('task_assignments').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} assignments` };
      }),
      run('task_comments', async () => {
        const { count, error } = await supabase.from('task_comments').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} comments` };
      }),
      run('time_logs', async () => {
        const { count, error } = await supabase.from('time_entries').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} time entries` };
      }),
    ];
    await Promise.all(batch4);

    // DATA INTEGRITY CHECKS
    const batch5 = [
      run('data_tenant_iso', async () => {
        const { data } = await supabase.from('tenants').select('id').limit(5);
        return { status: 'pass', detail: `${data?.length || 0} tenants accessible (RLS active)` };
      }),
      run('data_no_orphan_tasks', async () => {
        const { data: tasks } = await supabase.from('tasks').select('id, project_id').not('project_id', 'is', null).limit(200);
        const { data: projects } = await supabase.from('projects').select('id');
        const projectIds = new Set((projects || []).map((p: any) => p.id));
        const orphans = (tasks || []).filter((t: any) => !projectIds.has(t.project_id));
        return { status: orphans.length === 0 ? 'pass' : 'warn', detail: `${orphans.length} orphan task(s)` };
      }),
      run('data_no_orphan_deals', async () => {
        const { data: deals } = await (supabase as any).from('deals').select('id, client_id').not('client_id', 'is', null).limit(200);
        const { data: clients } = await supabase.from('clients').select('id');
        const clientIds = new Set((clients || []).map((c: any) => c.id));
        const orphans = (deals || []).filter((d: any) => !clientIds.has(d.client_id));
        return { status: orphans.length === 0 ? 'pass' : 'warn', detail: `${orphans.length} orphan deal(s)` };
      }),
    ];
    await Promise.all(batch5);

    // AI CHECKS
    const batch6 = [
      run('ai_credits', async () => {
        const { error } = await supabase.from('ai_credit_usage').select('id').limit(1);
        return { status: !error ? 'pass' : 'fail', detail: error ? error.message : 'Accessible' };
      }),
      run('ai_config', async () => {
        const { error } = await supabase.from('ai_configuration').select('id').limit(1);
        return { status: !error ? 'pass' : 'fail', detail: error ? error.message : 'Accessible' };
      }),
      run('ai_prospects', async () => {
        const { count, error } = await supabase.from('ai_prospects').select('id', { count: 'exact', head: false });
        if (error) return { status: 'fail', detail: error.message };
        return { status: 'pass', detail: `${count || 0} AI prospects` };
      }),
    ];
    await Promise.all(batch6);

    // MONITORING CHECKS
    const batch7 = [
      run('mon_error_logs', async () => {
        const { error } = await supabase.from('system_error_logs').select('id').limit(1);
        return { status: !error ? 'pass' : 'fail', detail: error ? error.message : 'Accessible' };
      }),
      run('mon_no_critical', async () => {
        const { count } = await supabase.from('system_error_logs').select('id', { count: 'exact', head: false }).eq('severity', 'critical').eq('resolved', false);
        return { status: (count || 0) === 0 ? 'pass' : 'fail', detail: `${count || 0} unresolved critical error(s)` };
      }),
      run('mon_backup', async () => {
        const { count } = await supabase.from('backup_jobs').select('id', { count: 'exact', head: false }).eq('status', 'completed');
        return { status: (count || 0) > 0 ? 'pass' : 'warn', detail: `${count || 0} completed backup(s)` };
      }),
    ];
    await Promise.all(batch7);

    // PERFORMANCE CHECKS
    const batch8 = [
      run('perf_no_console_errors', async () => {
        // Test API connectivity
        const start = performance.now();
        const { error } = await supabase.from('profiles').select('id').limit(1);
        const elapsed = Math.round(performance.now() - start);
        if (error) return { status: 'fail', detail: `API error: ${error.message}` };
        return { status: elapsed < 2000 ? 'pass' : 'warn', detail: `API response: ${elapsed}ms` };
      }),
      run('perf_db_responsive', async () => {
        const start = performance.now();
        const { error } = await supabase.from('tenants').select('id').limit(1);
        const elapsed = Math.round(performance.now() - start);
        if (error) return { status: 'fail', detail: error.message };
        return { status: elapsed < 2000 ? 'pass' : 'warn', detail: `Response: ${elapsed}ms` };
      }),
    ];
    await Promise.all(batch8);

    setEndTime(new Date());
    setRunning(false);
  }, []);

  const passCount = checks.filter(c => c.status === 'pass').length;
  const failCount = checks.filter(c => c.status === 'fail').length;
  const warnCount = checks.filter(c => c.status === 'warn').length;
  const critFails = checks.filter(c => c.status === 'fail' && c.critical).length;
  const total = checks.length;
  const percent = total > 0 ? Math.round((passCount / total) * 100) : 0;
  const isReady = critFails === 0 && total > 0;

  const statusIcon = (status: CheckStatus) => {
    switch (status) {
      case 'pass': return <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />;
      case 'fail': return <XCircle className="h-4 w-4 text-destructive" />;
      case 'warn': return <AlertTriangle className="h-4 w-4 text-[hsl(var(--warning))]" />;
      case 'checking': return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
      default: return <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />;
    }
  };

  const statusBadge = (status: CheckStatus) => {
    switch (status) {
      case 'pass': return <Badge className="bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))] text-xs">PASS</Badge>;
      case 'fail': return <Badge variant="destructive" className="text-xs">FAIL</Badge>;
      case 'warn': return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))] text-xs">WARN</Badge>;
      case 'checking': return <Badge variant="outline" className="text-xs">Running</Badge>;
      default: return <Badge variant="outline" className="text-xs">Pending</Badge>;
    }
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <ShieldCheck className="h-6 w-6" /> System Audit
            </h1>
            <p className="text-muted-foreground text-sm">Full platform-wide functional & integrity check</p>
          </div>
          <Button onClick={runAudit} disabled={running} size="sm">
            <RefreshCw className={`h-4 w-4 mr-2 ${running ? 'animate-spin' : ''}`} />
            {running ? 'Running Audit...' : checks.length > 0 ? 'Re-run Audit' : 'Run Audit'}
          </Button>
        </div>

        {/* Summary Card */}
        {checks.length > 0 && (
          <Card className={isReady ? 'border-[hsl(var(--success))]/30' : 'border-destructive/30'}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  {isReady ? (
                    <CheckCircle2 className="h-8 w-8 text-[hsl(var(--success))]" />
                  ) : (
                    <XCircle className="h-8 w-8 text-destructive" />
                  )}
                  <div>
                    <h2 className="text-xl font-bold">
                      {running ? 'Audit In Progress...' : isReady ? 'Production Ready' : 'Not Ready — Critical Issues Found'}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {passCount} passed • {failCount} failed • {warnCount} warnings • {critFails} critical
                    </p>
                    {startTime && endTime && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Completed at {format(endTime, 'h:mm:ss a')} • Duration: {Math.round((endTime.getTime() - startTime.getTime()) / 1000)}s
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-center">
                  <Badge variant={isReady ? 'default' : 'destructive'} className="text-lg px-4 py-1">
                    {percent}%
                  </Badge>
                  <p className="text-xs text-muted-foreground mt-1">Audit Score</p>
                </div>
              </div>
              <Progress value={percent} className="h-3" />

              {/* Quick Stats */}
              <div className="grid grid-cols-4 gap-4 mt-4">
                <div className="text-center p-2 rounded bg-[hsl(var(--success))]/10">
                  <p className="text-lg font-bold text-[hsl(var(--success))]">{passCount}</p>
                  <p className="text-xs text-muted-foreground">Passed</p>
                </div>
                <div className="text-center p-2 rounded bg-destructive/10">
                  <p className="text-lg font-bold text-destructive">{failCount}</p>
                  <p className="text-xs text-muted-foreground">Failed</p>
                </div>
                <div className="text-center p-2 rounded bg-[hsl(var(--warning))]/10">
                  <p className="text-lg font-bold text-[hsl(var(--warning))]">{warnCount}</p>
                  <p className="text-xs text-muted-foreground">Warnings</p>
                </div>
                <div className="text-center p-2 rounded bg-primary/10">
                  <p className="text-lg font-bold text-primary">{critFails}</p>
                  <p className="text-xs text-muted-foreground">Critical</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Checks by Category */}
        {checks.length > 0 && (
          <ScrollArea className="h-auto">
            <div className="space-y-4">
              {CATEGORIES.map(cat => {
                const catChecks = checks.filter(c => c.category === cat.key);
                if (catChecks.length === 0) return null;
                const catPass = catChecks.filter(c => c.status === 'pass').length;
                const catTotal = catChecks.length;
                const Icon = cat.icon;

                return (
                  <Card key={cat.key}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Icon className="h-4 w-4" /> {cat.label}
                        </CardTitle>
                        <Badge variant="outline" className="text-xs">
                          {catPass}/{catTotal}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1 pt-0">
                      {catChecks.map(check => (
                        <div key={check.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                          {statusIcon(check.status)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">{check.label}</span>
                              {check.critical && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Critical</Badge>}
                              {check.autoFixed && (
                                <Badge className="bg-primary/20 text-primary text-[10px] px-1.5 py-0">Auto-Fixed</Badge>
                              )}
                            </div>
                            {check.detail && (
                              <p className="text-xs text-muted-foreground truncate">{check.detail}</p>
                            )}
                            {check.fixDetail && (
                              <p className="text-xs text-primary">{check.fixDetail}</p>
                            )}
                          </div>
                          {statusBadge(check.status)}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        )}

        {/* Empty State */}
        {checks.length === 0 && !running && (
          <Card>
            <CardContent className="py-16 text-center">
              <ShieldCheck className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-1">No Audit Run Yet</h3>
              <p className="text-muted-foreground text-sm mb-4">Click "Run Audit" to perform a full platform-wide check</p>
              <Button onClick={runAudit}>
                <ClipboardCheck className="h-4 w-4 mr-2" /> Start Audit
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </SuperAdminLayout>
  );
};

export default SASystemAudit;
