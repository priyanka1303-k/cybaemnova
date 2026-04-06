import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Activity, AlertTriangle, ArrowDown, ArrowUp, CheckCircle2,
  Mail, MailX, MousePointerClick, Reply, Send, Shield, TrendingUp, XCircle
} from 'lucide-react';
import { useDomainAuthentication } from '@/hooks/useDomainAuthentication';
import { useEmailReputation } from '@/hooks/useEmailReputation';
import { useState } from 'react';

const ScoreBadge = ({ score, level }: { score: number; level: string }) => {
  const config: Record<string, { color: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    excellent: { color: 'text-green-600 dark:text-green-400', variant: 'default' },
    good: { color: 'text-blue-600 dark:text-blue-400', variant: 'secondary' },
    risk: { color: 'text-amber-600 dark:text-amber-400', variant: 'outline' },
    critical: { color: 'text-red-600 dark:text-red-400', variant: 'destructive' },
  };
  const c = config[level] || config.risk;
  return (
    <div className="flex items-center gap-3">
      <span className={`text-3xl font-bold ${c.color}`}>{score}</span>
      <div>
        <Badge variant={c.variant} className="capitalize">{level}</Badge>
        <p className="text-xs text-muted-foreground mt-0.5">out of 100</p>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, sub, trend }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; trend?: 'up' | 'down' | null;
}) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between mb-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        {trend === 'up' && <ArrowUp className="h-3 w-3 text-green-500" />}
        {trend === 'down' && <ArrowDown className="h-3 w-3 text-destructive" />}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-1">{sub}</p>}
    </CardContent>
  </Card>
);

const DnsStatusRow = ({ label, verified, detail }: { label: string; verified: boolean; detail?: string }) => (
  <div className="flex items-center justify-between py-2.5 border-b last:border-0">
    <div className="flex items-center gap-2">
      <Shield className="h-4 w-4 text-muted-foreground" />
      <span className="font-medium text-sm">{label}</span>
    </div>
    <div className="flex items-center gap-2">
      {detail && <span className="text-xs text-muted-foreground hidden sm:inline">{detail}</span>}
      {verified ? (
        <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" /> Verified</Badge>
      ) : (
        <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> Not Found</Badge>
      )}
    </div>
  </div>
);

const IssueItem = ({ message, severity }: { message: string; severity: 'warning' | 'error' }) => (
  <div className={`flex items-start gap-2 py-2 px-3 rounded-md text-sm ${
    severity === 'error' ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
  }`}>
    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
    <span>{message}</span>
  </div>
);

const DomainHealthDashboard: React.FC = () => {
  const { domains } = useDomainAuthentication();
  const [selectedDomain, setSelectedDomain] = useState<string>('');
  const domain = domains.find((d) => d.id === selectedDomain) || domains[0];
  const { latest, totals, isLoading } = useEmailReputation(domain?.id);

  const issues: { message: string; severity: 'warning' | 'error' }[] = [];
  if (domain) {
    if (!domain.spf_verified) issues.push({ message: 'SPF record not found — emails may be rejected', severity: 'error' });
    if (!domain.dkim_verified) issues.push({ message: 'DKIM record not found — emails cannot be authenticated', severity: 'error' });
    if (!domain.dmarc_verified) issues.push({ message: 'DMARC record not found — no spoofing protection', severity: 'error' });
    if (domain.dmarc_verified && domain.dmarc_record?.includes('p=none')) {
      issues.push({ message: 'DMARC policy is set to "none" — consider upgrading to "quarantine" or "reject"', severity: 'warning' });
    }
    if (totals.bounced > 0 && totals.sent > 0 && (totals.bounced / totals.sent) > 0.05) {
      issues.push({ message: `High bounce rate (${((totals.bounced / totals.sent) * 100).toFixed(1)}%) — clean your mailing list`, severity: 'warning' });
    }
    if (totals.spam > 0) {
      issues.push({ message: `${totals.spam} spam complaint(s) received — review email content`, severity: 'error' });
    }
  }

  if (!domains.length) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <Activity className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No domains configured</p>
          <p className="text-sm">Add a domain in the Domain Setup tab to see health metrics.</p>
        </CardContent>
      </Card>
    );
  }

  const score = latest?.reputation_score ?? 100;
  const level = latest?.reputation_level ?? 'excellent';
  const deliveryRate = totals.sent > 0 ? ((totals.delivered / totals.sent) * 100).toFixed(1) : '0';
  const bounceRate = totals.sent > 0 ? ((totals.bounced / totals.sent) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Domain selector */}
      {domains.length > 1 && (
        <Select value={selectedDomain || domain?.id} onValueChange={setSelectedDomain}>
          <SelectTrigger className="max-w-xs">
            <SelectValue placeholder="Select domain" />
          </SelectTrigger>
          <SelectContent>
            {domains.map((d) => (
              <SelectItem key={d.id} value={d.id}>{d.domain_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Header card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between flex-wrap gap-2">
            <span className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              {domain?.domain_name}
            </span>
            <Badge variant={domain?.verification_status === 'verified' ? 'default' : 'destructive'} className="capitalize">
              {domain?.verification_status}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            <DnsStatusRow label="SPF" verified={domain?.spf_verified || false} />
            <DnsStatusRow label="DKIM" verified={domain?.dkim_verified || false} />
            <DnsStatusRow
              label="DMARC"
              verified={domain?.dmarc_verified || false}
              detail={domain?.dmarc_verified && domain?.dmarc_record?.includes('p=none') ? 'Weak policy' : undefined}
            />
          </div>
        </CardContent>
      </Card>

      {/* Reputation score + Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Reputation Score</CardTitle>
          </CardHeader>
          <CardContent>
            <ScoreBadge score={score} level={level} />
            <Progress value={score} className="mt-4 h-2" />
          </CardContent>
        </Card>

        <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard icon={Send} label="Sent" value={totals.sent} />
          <StatCard icon={Mail} label="Delivered" value={totals.delivered} sub={`${deliveryRate}%`} trend="up" />
          <StatCard icon={MailX} label="Bounced" value={totals.bounced} sub={`${bounceRate}%`} trend={totals.bounced > 0 ? 'down' : null} />
        </div>
      </div>

      {/* Engagement metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Mail} label="Open Rate" value={`${latest?.open_rate?.toFixed(1) || '0'}%`} />
        <StatCard icon={MousePointerClick} label="Click Rate" value={`${latest?.click_rate?.toFixed(1) || '0'}%`} />
        <StatCard icon={Reply} label="Reply Rate" value={`${latest?.reply_rate?.toFixed(1) || '0'}%`} />
        <StatCard icon={AlertTriangle} label="Spam Complaints" value={totals.spam} />
      </div>

      {/* Issues */}
      {issues.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Issues & Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {issues.map((issue, i) => (
              <IssueItem key={i} message={issue.message} severity={issue.severity} />
            ))}
          </CardContent>
        </Card>
      )}

      {issues.length === 0 && (
        <Card>
          <CardContent className="py-6 text-center">
            <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
            <p className="font-medium text-green-600 dark:text-green-400">All checks passed!</p>
            <p className="text-xs text-muted-foreground">Your domain is properly configured for email delivery.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DomainHealthDashboard;
