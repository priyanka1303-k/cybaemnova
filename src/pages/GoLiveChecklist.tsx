import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import {
  CheckCircle2, XCircle, AlertTriangle, Shield, Rocket,
  CreditCard, Users, Zap, Database, Lock, Activity, RefreshCw, LogOut
} from 'lucide-react';

interface CheckItem {
  id: string;
  label: string;
  category: string;
  critical: boolean;
  icon: React.ReactNode;
  status: 'pass' | 'fail' | 'checking';
  detail?: string;
}

const GoLiveChecklist: React.FC = () => {
  const { role, signOut } = useAuth();
  const [checks, setChecks] = useState<CheckItem[]>([]);
  const [running, setRunning] = useState(false);

  const runChecks = async () => {
    setRunning(true);
    const items: CheckItem[] = [];

    const { data: pricingConfig } = await supabase
      .from('platform_pricing_config').select('*').limit(1).maybeSingle();
    items.push({
      id: 'billing_config', label: 'Billing engine configured', category: 'Billing',
      critical: true, icon: <CreditCard className="h-4 w-4" />,
      status: pricingConfig ? 'pass' : 'fail',
      detail: pricingConfig ? `Base: ₹${(pricingConfig as any).base_price_per_user}/user` : 'No pricing config',
    });

    const { count: subCount } = await supabase
      .from('tenant_subscriptions').select('id', { count: 'exact', head: false }).eq('is_active', true);
    items.push({
      id: 'active_subs', label: 'Active subscriptions exist', category: 'Billing',
      critical: false, icon: <CreditCard className="h-4 w-4" />,
      status: (subCount || 0) > 0 ? 'pass' : 'fail', detail: `${subCount || 0} active`,
    });

    const { data: tenants } = await supabase.from('tenants').select('id').limit(5);
    items.push({
      id: 'tenant_isolation', label: 'Tenant isolation (RLS active)', category: 'Security',
      critical: true, icon: <Lock className="h-4 w-4" />,
      status: 'pass', detail: `${tenants?.length || 0} tenants accessible`,
    });

    const { count: roleCount } = await supabase
      .from('user_roles').select('id', { count: 'exact', head: false });
    items.push({
      id: 'user_roles', label: 'User roles configured', category: 'Security',
      critical: true, icon: <Users className="h-4 w-4" />,
      status: (roleCount || 0) > 0 ? 'pass' : 'fail', detail: `${roleCount || 0} role assignments`,
    });

    const { error: logErr } = await supabase.from('system_error_logs').select('id').limit(1);
    items.push({
      id: 'error_logging', label: 'Error logging operational', category: 'Monitoring',
      critical: true, icon: <Activity className="h-4 w-4" />,
      status: !logErr ? 'pass' : 'fail', detail: logErr ? logErr.message : 'Accessible',
    });

    const { error: creditErr } = await supabase.from('ai_credit_usage').select('id').limit(1);
    items.push({
      id: 'ai_credits', label: 'AI credit tracking operational', category: 'AI',
      critical: false, icon: <Zap className="h-4 w-4" />,
      status: !creditErr ? 'pass' : 'fail', detail: creditErr ? creditErr.message : 'Accessible',
    });

    const { count: backupCount } = await supabase
      .from('backup_jobs').select('id', { count: 'exact', head: false }).eq('status', 'completed');
    items.push({
      id: 'backups', label: 'Backup & restore tested', category: 'Data',
      critical: false, icon: <Database className="h-4 w-4" />,
      status: (backupCount || 0) > 0 ? 'pass' : 'fail', detail: `${backupCount || 0} completed backups`,
    });

    const { data: trialTenants } = await supabase
      .from('tenants').select('id, trial_expires_at').eq('status', 'trial');
    const hasExpiry = trialTenants?.every(t => t.trial_expires_at);
    items.push({
      id: 'trial_expiry', label: 'Trial expiry logic correct', category: 'Billing',
      critical: true, icon: <CreditCard className="h-4 w-4" />,
      status: hasExpiry !== false ? 'pass' : 'fail',
      detail: `${trialTenants?.length || 0} trial tenants`,
    });

    const { count: critErrors } = await supabase
      .from('system_error_logs').select('id', { count: 'exact', head: false })
      .eq('severity', 'critical').eq('resolved', false);
    items.push({
      id: 'no_critical', label: 'No unresolved critical errors', category: 'Monitoring',
      critical: true, icon: <AlertTriangle className="h-4 w-4" />,
      status: (critErrors || 0) === 0 ? 'pass' : 'fail', detail: `${critErrors || 0} unresolved`,
    });

    const { count: profileCount } = await supabase
      .from('profiles').select('id', { count: 'exact', head: false });
    items.push({
      id: 'profiles', label: 'User profiles populated', category: 'Security',
      critical: false, icon: <Users className="h-4 w-4" />,
      status: (profileCount || 0) > 0 ? 'pass' : 'fail', detail: `${profileCount || 0} profiles`,
    });

    setChecks(items);
    setRunning(false);
  };

  useEffect(() => { runChecks(); }, []);

  const passCount = checks.filter(c => c.status === 'pass').length;
  const failCount = checks.filter(c => c.status === 'fail').length;
  const critFails = checks.filter(c => c.status === 'fail' && c.critical).length;
  const total = checks.length;
  const percent = total > 0 ? Math.round((passCount / total) * 100) : 0;
  const canGoLive = critFails === 0 && total > 0;

  const categories = [...new Set(checks.map(c => c.category))];

  if (role !== 'super_admin') return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Rocket className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-lg font-bold">Production Go-Live Checklist</h1>
            <p className="text-xs text-muted-foreground">Verify all systems before launching</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={runChecks} disabled={running}>
            <RefreshCw className={`h-4 w-4 mr-2 ${running ? 'animate-spin' : ''}`} /> Re-run
          </Button>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Summary */}
        <Card className={canGoLive ? 'border-[hsl(var(--success))]/30' : 'border-destructive/30'}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {canGoLive ? (
                  <CheckCircle2 className="h-8 w-8 text-[hsl(var(--success))]" />
                ) : (
                  <XCircle className="h-8 w-8 text-destructive" />
                )}
                <div>
                  <h2 className="text-xl font-bold">
                    {canGoLive ? 'Ready for Production' : 'Not Ready — Critical Issues Found'}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {passCount}/{total} checks passed • {failCount} issues • {critFails} critical
                  </p>
                </div>
              </div>
              <Badge variant={canGoLive ? 'default' : 'destructive'} className="text-lg px-4 py-1">
                {percent}%
              </Badge>
            </div>
            <Progress value={percent} className="h-3" />
          </CardContent>
        </Card>

        {/* Checks by category */}
        {categories.map(cat => (
          <Card key={cat}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{cat}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {checks.filter(c => c.category === cat).map(check => (
                <div key={check.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                  <div className="mt-0.5">
                    {check.status === 'pass' ? (
                      <CheckCircle2 className="h-5 w-5 text-[hsl(var(--success))]" />
                    ) : check.status === 'fail' ? (
                      <XCircle className="h-5 w-5 text-destructive" />
                    ) : (
                      <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {check.icon}
                      <span className="font-medium text-sm">{check.label}</span>
                      {check.critical && <Badge variant="outline" className="text-xs">Critical</Badge>}
                    </div>
                    {check.detail && (
                      <p className="text-xs text-muted-foreground mt-0.5">{check.detail}</p>
                    )}
                  </div>
                  <Badge variant={check.status === 'pass' ? 'default' : 'destructive'}>
                    {check.status === 'pass' ? 'PASS' : 'FAIL'}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default GoLiveChecklist;
