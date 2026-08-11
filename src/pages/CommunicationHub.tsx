import React, { useMemo } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import EmailCampaignBuilder from './comms/EmailCampaignBuilder';
import DomainManagement from './comms/DomainManagement';
import MailboxManager from './comms/MailboxManager';
import TemplatesManager from './comms/TemplatesManager';
import SequencesManager from './comms/SequencesManager';
import CampaignsList from './comms/CampaignsList';
import { ListsPanel as AudienceListsPanel, SegmentsPanel as AudienceSegmentsPanel } from './comms/AudiencePanels';
import { useQuery } from '@tanstack/react-query';
import MainLayout from '@/components/layout/MainLayout';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import {
  LayoutDashboard, Mail, Send, ListChecks, Users, Layers, FileCode2, Globe,
  ClipboardList, Server, Inbox, ShieldCheck, Flame, RefreshCw, Activity,
  MessageCircle, MessageSquare, Bell, Workflow, Calendar as CalendarIcon,
  CheckSquare, BarChart3, PieChart, Sparkles, Settings, Search, Plus,
  TrendingUp, MailCheck, MailX, MousePointerClick, Reply, Ban, Zap,
} from 'lucide-react';

/* ============================================================
   Communication Hub — Enterprise unified messaging platform
   Reuses: marketing_campaigns, ai_outreach_sequences, user_email_configs,
   email_oauth_accounts, domain_authentications, message_templates,
   marketing_landing_pages, dm_lead_forms, email_queue, email_logs,
   marketing_leads
============================================================ */

interface NavItem {
  path: string;
  label: string;
  icon: any;
}
interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [{ path: '/comms', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Outbound',
    items: [
      { path: '/comms/email-marketing', label: 'Email Marketing', icon: Mail },
      { path: '/comms/cold-outreach', label: 'Cold Outreach', icon: Send },
      { path: '/comms/campaigns', label: 'Campaigns', icon: Layers },
      { path: '/comms/sequences', label: 'Sequences', icon: ListChecks },
    ],
  },
  {
    label: 'Audience',
    items: [
      { path: '/comms/lists', label: 'Lists', icon: Users },
      { path: '/comms/segments', label: 'Segments', icon: Layers },
      { path: '/comms/templates', label: 'Templates', icon: FileCode2 },
      { path: '/comms/landing-pages', label: 'Landing Pages', icon: Globe },
      { path: '/comms/forms', label: 'Forms', icon: ClipboardList },
    ],
  },
  {
    label: 'Infrastructure',
    items: [
      { path: '/comms/smtp', label: 'SMTP Accounts', icon: Server },
      { path: '/comms/mailboxes', label: 'Mailbox Manager', icon: Inbox },
      { path: '/comms/domains', label: 'Domains', icon: ShieldCheck },
      { path: '/comms/warmup', label: 'Email Warmup', icon: Flame },
      { path: '/comms/rotation', label: 'Inbox Rotation', icon: RefreshCw },
      { path: '/comms/deliverability', label: 'Deliverability', icon: Activity },
    ],
  },
  {
    label: 'Channels',
    items: [
      { path: '/comms/whatsapp', label: 'WhatsApp Campaigns', icon: MessageCircle },
      { path: '/comms/sms', label: 'SMS Campaigns', icon: MessageSquare },
      { path: '/comms/push', label: 'Push Notifications', icon: Bell },
    ],
  },
  {
    label: 'Productivity',
    items: [
      { path: '/comms/automation', label: 'Automation', icon: Workflow },
      { path: '/comms/calendar', label: 'Calendar', icon: CalendarIcon },
      { path: '/comms/tasks', label: 'Tasks', icon: CheckSquare },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { path: '/comms/reports', label: 'Reports', icon: BarChart3 },
      { path: '/comms/analytics', label: 'Analytics', icon: PieChart },
      { path: '/comms/ai', label: 'AI Assistant', icon: Sparkles },
      { path: '/comms/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((s) => s.items);

/* ------------------ Sub-nav ------------------ */
function CommsSubNav() {
  const { pathname } = useLocation();
  return (
    <aside className="w-56 shrink-0 border-r border-border bg-card/30 h-[calc(100vh-6rem)] overflow-y-auto sticky top-16">
      <div className="p-3 space-y-4">
        {NAV.map((section) => (
          <div key={section.label}>
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {section.label}
            </div>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname === item.path;
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] transition-colors',
                      active
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-foreground/70 hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

/* ------------------ Shared bits ------------------ */
function KpiCard({ label, value, delta, icon: Icon }: { label: string; value: React.ReactNode; delta?: string; icon: any }) {
  return (
    <Card className="rounded-lg border-border/60">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
            <div className="text-2xl font-semibold tracking-tight mt-1 text-foreground">{value}</div>
            {delta && <div className="text-[11px] text-muted-foreground mt-1">{delta}</div>}
          </div>
          <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyRow({ colSpan, label }: { colSpan: number; label: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center py-12 text-sm text-muted-foreground">
        {label}
      </td>
    </tr>
  );
}

function TableShell({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border overflow-hidden bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              {headers.map((h) => (
                <th key={h} className="text-left px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

function RoadmapCard({ title, features }: { title: string; features: string[] }) {
  return (
    <Card className="rounded-lg border-dashed border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> {title} — Roadmap
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] text-muted-foreground">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span> {f}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/* ------------------ Data hooks ------------------ */
function useCommsData() {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  const campaigns = useQuery({
    queryKey: ['comms.campaigns', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('marketing_campaigns').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false }).limit(200);
      return data || [];
    },
  });

  const outreach = useQuery({
    queryKey: ['comms.outreach', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('ai_outreach_sequences').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false }).limit(200);
      return data || [];
    },
  });

  const mailboxes = useQuery({
    queryKey: ['comms.mailboxes', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [smtp, oauth] = await Promise.all([
        supabase.from('user_email_configs').select('*').eq('tenant_id', tenantId!),
        supabase.from('email_oauth_accounts').select('*').eq('tenant_id', tenantId!),
      ]);
      return { smtp: smtp.data || [], oauth: oauth.data || [] };
    },
  });

  const domains = useQuery({
    queryKey: ['comms.domains', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('domain_authentications').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false });
      return data || [];
    },
  });

  const templates = useQuery({
    queryKey: ['comms.templates', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('message_templates').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false }).limit(200);
      return data || [];
    },
  });

  const landings = useQuery({
    queryKey: ['comms.landings', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('marketing_landing_pages').select('id,name,slug,status,views_count,submissions_count,published_at,updated_at').eq('tenant_id', tenantId!).order('updated_at', { ascending: false });
      return data || [];
    },
  });

  const forms = useQuery({
    queryKey: ['comms.forms', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('dm_lead_forms').select('id,form_name,form_type,is_active,submission_count,updated_at').eq('tenant_id', tenantId!).order('updated_at', { ascending: false });
      return data || [];
    },
  });

  const leads = useQuery({
    queryKey: ['comms.leads.count', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { count } = await supabase.from('marketing_leads').select('*', { count: 'exact', head: false }).eq('tenant_id', tenantId!);
      return count || 0;
    },
  });

  const emailStats = useQuery({
    queryKey: ['comms.emailStats', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 86400000).toISOString();
      const [q, l] = await Promise.all([
        supabase.from('email_queue').select('status', { count: 'exact' }).eq('tenant_id', tenantId!).gte('created_at', since),
        supabase.from('email_logs').select('status,direction,sent_at', { count: 'exact' }).eq('tenant_id', tenantId!).gte('created_at', since).limit(1000),
      ]);
      const queue = q.data || [];
      const logs = l.data || [];
      return {
        queued: queue.filter((x: any) => x.status === 'pending' || x.status === 'queued').length,
        sent: logs.filter((x: any) => x.status === 'sent' || x.direction === 'outbound').length,
        received: logs.filter((x: any) => x.direction === 'inbound').length,
        totalQueue: queue.length,
        totalLogs: logs.length,
      };
    },
  });

  return { campaigns, outreach, mailboxes, domains, templates, landings, forms, leads, emailStats };
}

/* ------------------ Panels ------------------ */

function DashboardPanel() {
  const d = useCommsData();
  const activeCampaigns = (d.campaigns.data || []).filter((c: any) => c.status === 'active' || c.status === 'running').length;
  const activeSeq = (d.outreach.data || []).filter((s: any) => s.is_active).length;
  const totalMailboxes = ((d.mailboxes.data?.smtp.length || 0) + (d.mailboxes.data?.oauth.length || 0));
  const verifiedDomains = (d.domains.data || []).filter((x: any) => x.verification_status === 'verified' || (x.spf_verified && x.dkim_verified)).length;
  const es = d.emailStats.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communication Hub"
        subtitle="Unified command center for email, outreach, campaigns and cross-channel delivery"
        actions={
          <>
            <Button size="sm" variant="outline"><Search className="h-3.5 w-3.5 mr-1.5" />Search</Button>
            <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New Campaign</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Active Campaigns" value={d.campaigns.isLoading ? <Skeleton className="h-7 w-12" /> : activeCampaigns} delta={`${d.campaigns.data?.length || 0} total`} icon={Layers} />
        <KpiCard label="Active Sequences" value={d.outreach.isLoading ? <Skeleton className="h-7 w-12" /> : activeSeq} delta={`${d.outreach.data?.length || 0} total`} icon={ListChecks} />
        <KpiCard label="Connected Mailboxes" value={d.mailboxes.isLoading ? <Skeleton className="h-7 w-12" /> : totalMailboxes} delta={`${d.mailboxes.data?.oauth.length || 0} OAuth · ${d.mailboxes.data?.smtp.length || 0} SMTP`} icon={Inbox} />
        <KpiCard label="Verified Domains" value={d.domains.isLoading ? <Skeleton className="h-7 w-12" /> : verifiedDomains} delta={`${d.domains.data?.length || 0} configured`} icon={ShieldCheck} />
        <KpiCard label="Emails Sent (30d)" value={es?.sent ?? '—'} icon={MailCheck} />
        <KpiCard label="Emails Queued" value={es?.queued ?? '—'} icon={Send} />
        <KpiCard label="Replies Received" value={es?.received ?? '—'} icon={Reply} />
        <KpiCard label="Leads in Audience" value={d.leads.data ?? '—'} icon={Users} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" />Recent Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <TableShell headers={['Campaign', 'Channel', 'Status', 'Leads', 'Spent']}>
              {(d.campaigns.data || []).slice(0, 6).map((c: any) => (
                <tr key={c.id} className="hover:bg-muted/30">
                  <td className="px-3 py-2 font-medium">{c.campaign_name}</td>
                  <td className="px-3 py-2 text-muted-foreground">{c.channel || '—'}</td>
                  <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{c.status || 'draft'}</Badge></td>
                  <td className="px-3 py-2">{c.leads_generated || 0}</td>
                  <td className="px-3 py-2">{c.spent ? `₹${Number(c.spent).toLocaleString()}` : '—'}</td>
                </tr>
              ))}
              {!d.campaigns.isLoading && (d.campaigns.data?.length || 0) === 0 && <EmptyRow colSpan={5} label="No campaigns yet" />}
            </TableShell>
          </CardContent>
        </Card>

        <Card className="rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><Activity className="h-4 w-4 text-primary" />Delivery Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Domain Auth', value: verifiedDomains, total: d.domains.data?.length || 0, icon: ShieldCheck },
              { label: 'Mailbox Health', value: totalMailboxes, total: totalMailboxes, icon: Inbox },
              { label: 'Warmup Coverage', value: 0, total: totalMailboxes, icon: Flame },
            ].map((m) => {
              const pct = m.total ? Math.round((m.value / m.total) * 100) : 0;
              return (
                <div key={m.label}>
                  <div className="flex items-center justify-between text-[13px] mb-1">
                    <span className="flex items-center gap-1.5"><m.icon className="h-3.5 w-3.5 text-muted-foreground" />{m.label}</span>
                    <span className="text-muted-foreground">{m.value}/{m.total}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ---------- Email Marketing / Campaigns ---------- */
function CampaignsPanel({ channelFilter, title, subtitle }: { channelFilter?: string; title: string; subtitle: string }) {
  const { campaigns } = useCommsData();
  const navigate = useNavigate();
  const rows = (campaigns.data || []).filter((c: any) => (channelFilter ? (c.channel || '').toLowerCase().includes(channelFilter) : true));
  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Button size="sm" onClick={() => navigate('/comms/email-marketing/builder')}>
            <Plus className="h-3.5 w-3.5 mr-1.5" />New Campaign
          </Button>
        }
      />

      <div className="flex gap-2">
        <Input placeholder="Search campaigns…" className="max-w-sm h-9" />
        <Button variant="outline" size="sm">All statuses</Button>
        <Button variant="outline" size="sm">All owners</Button>
      </div>
      <TableShell headers={['Name', 'Channel', 'Status', 'Leads', 'Conversion', 'Spent', 'Updated']}>
        {campaigns.isLoading && <EmptyRow colSpan={7} label="Loading…" />}
        {!campaigns.isLoading && rows.length === 0 && <EmptyRow colSpan={7} label="No campaigns match this view yet." />}
        {rows.map((c: any) => (
          <tr key={c.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{c.campaign_name}</td>
            <td className="px-3 py-2 text-muted-foreground">{c.channel || '—'}</td>
            <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{c.status || 'draft'}</Badge></td>
            <td className="px-3 py-2">{c.leads_generated || 0}</td>
            <td className="px-3 py-2">{c.conversion_rate ? `${Number(c.conversion_rate).toFixed(1)}%` : '—'}</td>
            <td className="px-3 py-2">{c.spent ? `₹${Number(c.spent).toLocaleString()}` : '—'}</td>
            <td className="px-3 py-2 text-muted-foreground">{new Date(c.updated_at).toLocaleDateString()}</td>
          </tr>
        ))}
      </TableShell>
      <RoadmapCard
        title={title}
        features={[
          'Drag-drop email builder',
          'AI subject line generator',
          'Desktop / mobile / dark preview',
          'A/B testing with statistical winner',
          'Timezone-aware scheduling',
          'Recurring campaigns',
          'Approval workflow + version history',
          'Campaign clone, export, import',
        ]}
      />
    </div>
  );
}

/* ---------- Cold Outreach / Sequences ---------- */
function SequencesPanel({ title, subtitle }: { title: string; subtitle: string }) {
  const { outreach } = useCommsData();
  const rows = outreach.data || [];
  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New Sequence</Button>}
      />
      <TableShell headers={['Name', 'Type', 'Steps', 'Status', 'Created']}>
        {outreach.isLoading && <EmptyRow colSpan={5} label="Loading…" />}
        {!outreach.isLoading && rows.length === 0 && <EmptyRow colSpan={5} label="No sequences yet. Create your first multi-step outreach." />}
        {rows.map((s: any) => (
          <tr key={s.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{s.sequence_name}</td>
            <td className="px-3 py-2 text-muted-foreground">{s.sequence_type || 'email'}</td>
            <td className="px-3 py-2">{Array.isArray(s.steps) ? s.steps.length : (s.steps ? Object.keys(s.steps).length : 0)}</td>
            <td className="px-3 py-2"><Badge variant={s.is_active ? 'default' : 'outline'} className="text-[10px]">{s.is_active ? 'Active' : 'Paused'}</Badge></td>
            <td className="px-3 py-2 text-muted-foreground">{new Date(s.created_at).toLocaleDateString()}</td>
          </tr>
        ))}
      </TableShell>
      <RoadmapCard
        title={title}
        features={[
          'Unlimited multi-step follow-ups',
          'Conditional branching + reply detection',
          'Auto-pause on reply / bounce / unsubscribe',
          'Open & click tracking with UTM',
          'AI-generated sequence copy',
          'Sequence templates library',
          'Per-lead status & re-enrollment',
          'Team-level sequence analytics',
        ]}
      />
    </div>
  );
}

/* ---------- Mailboxes / SMTP ---------- */
function MailboxesPanel({ variant }: { variant: 'all' | 'smtp' }) {
  const { mailboxes } = useCommsData();
  const smtp = mailboxes.data?.smtp || [];
  const oauth = mailboxes.data?.oauth || [];
  const rows = variant === 'smtp' ? smtp.map((s: any) => ({ ...s, kind: 'SMTP' })) : [...oauth.map((o: any) => ({ ...o, kind: 'OAuth', email: o.email })), ...smtp.map((s: any) => ({ ...s, kind: 'SMTP', email: s.email_address }))];
  return (
    <div className="space-y-4">
      <PageHeader
        title={variant === 'smtp' ? 'SMTP Accounts' : 'Mailbox Manager'}
        subtitle={variant === 'smtp' ? 'SMTP relay identities used for transactional & campaign sending' : 'All connected sending identities across OAuth and SMTP providers'}
        actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />Connect Mailbox</Button>}
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="OAuth Mailboxes" value={oauth.length} icon={Inbox} />
        <KpiCard label="SMTP Accounts" value={smtp.length} icon={Server} />
        <KpiCard label="Verified" value={smtp.filter((x: any) => x.is_verified).length + oauth.filter((x: any) => x.is_active).length} icon={ShieldCheck} />
        <KpiCard label="Default Senders" value={smtp.filter((x: any) => x.is_default).length} icon={MailCheck} />
      </div>
      <TableShell headers={['Email', 'Provider', 'Type', 'Status', 'Last Sync']}>
        {mailboxes.isLoading && <EmptyRow colSpan={5} label="Loading…" />}
        {!mailboxes.isLoading && rows.length === 0 && <EmptyRow colSpan={5} label="No mailboxes connected. Add Gmail, Outlook, or an SMTP relay to start sending." />}
        {rows.map((m: any) => (
          <tr key={m.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{m.email || m.email_address}</td>
            <td className="px-3 py-2 text-muted-foreground">{m.provider || m.oauth_provider || m.smtp_host || 'SMTP'}</td>
            <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{m.kind}</Badge></td>
            <td className="px-3 py-2">
              <Badge variant={m.is_active || m.is_verified ? 'default' : 'outline'} className="text-[10px]">
                {m.is_active ? 'Active' : m.is_verified ? 'Verified' : 'Pending'}
              </Badge>
            </td>
            <td className="px-3 py-2 text-muted-foreground">{m.last_sync_at ? new Date(m.last_sync_at).toLocaleString() : '—'}</td>
          </tr>
        ))}
      </TableShell>
      <RoadmapCard
        title="Mailbox Manager"
        features={[
          'Google Workspace / Gmail OAuth',
          'Microsoft 365 / Exchange / Outlook OAuth',
          'IMAP + SMTP for any provider',
          'Amazon SES, SendGrid, Mailgun, Postmark, Resend',
          'Per-mailbox daily & hourly send limits',
          'Real-time health score',
          'Automatic pause on bounce spike',
        ]}
      />
    </div>
  );
}

/* ---------- Domains ---------- */
function DomainsPanel() {
  const { domains } = useCommsData();
  const rows = domains.data || [];
  return (
    <div className="space-y-4">
      <PageHeader
        title="Domain Management"
        subtitle="SPF, DKIM, DMARC and DNS health for every sending domain"
        actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />Add Domain</Button>}
      />
      <TableShell headers={['Domain', 'SPF', 'DKIM', 'DMARC', 'Status', 'Verified']}>
        {domains.isLoading && <EmptyRow colSpan={6} label="Loading…" />}
        {!domains.isLoading && rows.length === 0 && <EmptyRow colSpan={6} label="No domains configured. Add a sending domain to unlock deliverability." />}
        {rows.map((d: any) => (
          <tr key={d.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{d.domain_name}</td>
            <td className="px-3 py-2">{d.spf_verified ? <Badge className="text-[10px]">Pass</Badge> : <Badge variant="outline" className="text-[10px]">—</Badge>}</td>
            <td className="px-3 py-2">{d.dkim_verified ? <Badge className="text-[10px]">Pass</Badge> : <Badge variant="outline" className="text-[10px]">—</Badge>}</td>
            <td className="px-3 py-2">{d.dmarc_verified ? <Badge className="text-[10px]">Pass</Badge> : <Badge variant="outline" className="text-[10px]">—</Badge>}</td>
            <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{d.verification_status || 'pending'}</Badge></td>
            <td className="px-3 py-2 text-muted-foreground">{d.last_verified_at ? new Date(d.last_verified_at).toLocaleDateString() : '—'}</td>
          </tr>
        ))}
      </TableShell>
      <RoadmapCard
        title="Domain Intelligence"
        features={['MX record checker', 'Blacklist monitoring (Spamhaus, Barracuda, SORBS)', 'Domain reputation score', 'Warmup posture per domain', 'Auto-generate SPF/DKIM/DMARC records', 'DNS health alerts']}
      />
    </div>
  );
}

/* ---------- Warmup / Rotation / Deliverability ---------- */
function WarmupPanel() {
  const { mailboxes } = useCommsData();
  const total = (mailboxes.data?.smtp.length || 0) + (mailboxes.data?.oauth.length || 0);
  return (
    <div className="space-y-4">
      <PageHeader title="Email Warmup" subtitle="Automated warmup builds inbox reputation for every connected mailbox" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Mailboxes" value={total} icon={Inbox} />
        <KpiCard label="Warming" value={0} icon={Flame} />
        <KpiCard label="Avg Warmup Score" value="—" icon={TrendingUp} />
        <KpiCard label="Spam Placements" value="—" icon={MailX} />
      </div>
      <Alert>
        <AlertDescription className="text-sm">
          Warmup service is provisioned per-mailbox. Enable warmup on a connected mailbox to begin automated daily send/reply exchange with the warmup network.
        </AlertDescription>
      </Alert>
      <RoadmapCard title="Warmup Engine" features={['Daily automated warmup schedule', 'Warmup score per mailbox', 'Spam placement analytics', 'Inbox placement across Gmail/Outlook/Yahoo', 'Domain + mailbox health correlation', 'Auto-throttle when score drops']} />
    </div>
  );
}

function RotationPanel() {
  const { mailboxes } = useCommsData();
  const total = (mailboxes.data?.smtp.length || 0) + (mailboxes.data?.oauth.length || 0);
  return (
    <div className="space-y-4">
      <PageHeader title="Inbox Rotation" subtitle="Distribute sends across mailboxes to protect deliverability" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Rotation Pool" value={total} icon={RefreshCw} />
        <KpiCard label="Strategy" value="Round Robin" icon={Zap} />
        <KpiCard label="Hourly Cap" value="—" icon={Activity} />
        <KpiCard label="Daily Cap" value="—" icon={Activity} />
      </div>
      <RoadmapCard title="Rotation Strategies" features={['Round Robin', 'Random shuffle', 'Weighted by health score', 'Priority-based sender', 'Auto-pause unhealthy mailboxes', 'Auto-resume after cooldown', 'Per-campaign rotation overrides']} />
    </div>
  );
}

function DeliverabilityPanel() {
  return (
    <div className="space-y-4">
      <PageHeader title="Deliverability" subtitle="Inbox placement, bounce rates and reputation across providers" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Inbox Rate" value="—" icon={MailCheck} />
        <KpiCard label="Bounce Rate" value="—" icon={MailX} />
        <KpiCard label="Spam Rate" value="—" icon={Ban} />
        <KpiCard label="Reputation" value="—" icon={ShieldCheck} />
      </div>
      <RoadmapCard title="Deliverability Suite" features={['Provider-level inbox placement (Gmail, Outlook, Yahoo, iCloud)', 'Bounce classification & auto-suppression', 'Spam trap detection', 'Content spam scoring', 'Blacklist watch', 'Weekly deliverability report']} />
    </div>
  );
}

/* ---------- Audience ---------- */
function ListsPanel() {
  const { leads } = useCommsData();
  return (
    <div className="space-y-4">
      <PageHeader title="Audience Lists" subtitle="Contact lists and mailing groups" actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New List</Button>} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Total Contacts" value={leads.data ?? '—'} icon={Users} />
        <KpiCard label="Active Lists" value="—" icon={Layers} />
        <KpiCard label="Suppressed" value="—" icon={Ban} />
        <KpiCard label="Unsubscribed" value="—" icon={MailX} />
      </div>
      <RoadmapCard title="Audience Engine" features={['Static & dynamic lists', 'Import via CSV, XLSX, API', 'Duplicate detection', 'Merge & deduplication', 'Suppression list', 'Global unsubscribe registry', 'Custom fields', 'GDPR consent tracking']} />
    </div>
  );
}

function SegmentsPanel() {
  return (
    <div className="space-y-4">
      <PageHeader title="Segments" subtitle="Behaviour-based dynamic audience segments" actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New Segment</Button>} />
      <RoadmapCard title="Segment Builder" features={['Visual condition builder (AND/OR nested)', 'Engagement-based segments (opens, clicks, replies)', 'Firmographic segments', 'Behavioural triggers', 'Saved & shared segments', 'Live count preview']} />
    </div>
  );
}

function TemplatesPanel() {
  const { templates } = useCommsData();
  const rows = (templates.data || []).filter((t: any) => t.is_email_template);
  return (
    <div className="space-y-4">
      <PageHeader title="Templates" subtitle="Reusable email, SMS and WhatsApp templates" actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New Template</Button>} />
      <TableShell headers={['Name', 'Type', 'Subject', 'Status', 'Updated']}>
        {templates.isLoading && <EmptyRow colSpan={5} label="Loading…" />}
        {!templates.isLoading && rows.length === 0 && <EmptyRow colSpan={5} label="No templates yet." />}
        {rows.map((t: any) => (
          <tr key={t.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{t.template_name}</td>
            <td className="px-3 py-2 text-muted-foreground">{t.template_type || 'email'}</td>
            <td className="px-3 py-2 truncate max-w-[280px]">{t.email_subject || '—'}</td>
            <td className="px-3 py-2"><Badge variant={t.is_active ? 'default' : 'outline'} className="text-[10px]">{t.is_active ? 'Active' : 'Draft'}</Badge></td>
            <td className="px-3 py-2 text-muted-foreground">{new Date(t.updated_at).toLocaleDateString()}</td>
          </tr>
        ))}
      </TableShell>
    </div>
  );
}

function LandingPagesPanel() {
  const { landings } = useCommsData();
  const rows = landings.data || [];
  return (
    <div className="space-y-4">
      <PageHeader title="Landing Pages" subtitle="Conversion-optimized landing pages with SEO and analytics" actions={<Button size="sm" onClick={() => window.location.assign('/marketing/campaigns')}><Plus className="h-3.5 w-3.5 mr-1.5" />Manage in Marketing</Button>} />
      <TableShell headers={['Name', 'Slug', 'Status', 'Views', 'Submissions', 'Published']}>
        {landings.isLoading && <EmptyRow colSpan={6} label="Loading…" />}
        {!landings.isLoading && rows.length === 0 && <EmptyRow colSpan={6} label="No landing pages yet." />}
        {rows.map((p: any) => (
          <tr key={p.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{p.name}</td>
            <td className="px-3 py-2 text-muted-foreground">/{p.slug}</td>
            <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{p.status || 'draft'}</Badge></td>
            <td className="px-3 py-2">{p.views_count || 0}</td>
            <td className="px-3 py-2">{p.submissions_count || 0}</td>
            <td className="px-3 py-2 text-muted-foreground">{p.published_at ? new Date(p.published_at).toLocaleDateString() : '—'}</td>
          </tr>
        ))}
      </TableShell>
    </div>
  );
}

function FormsPanel() {
  const { forms } = useCommsData();
  const rows = forms.data || [];
  return (
    <div className="space-y-4">
      <PageHeader title="Forms" subtitle="Lead capture forms with validation, captcha and CRM sync" actions={<Button size="sm" onClick={() => window.location.assign('/marketing/leads')}><Plus className="h-3.5 w-3.5 mr-1.5" />Manage in Marketing</Button>} />
      <TableShell headers={['Form', 'Type', 'Status', 'Submissions', 'Updated']}>
        {forms.isLoading && <EmptyRow colSpan={5} label="Loading…" />}
        {!forms.isLoading && rows.length === 0 && <EmptyRow colSpan={5} label="No forms yet." />}
        {rows.map((f: any) => (
          <tr key={f.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 font-medium">{f.form_name}</td>
            <td className="px-3 py-2 text-muted-foreground">{f.form_type || 'inline'}</td>
            <td className="px-3 py-2"><Badge variant={f.is_active ? 'default' : 'outline'} className="text-[10px]">{f.is_active ? 'Active' : 'Inactive'}</Badge></td>
            <td className="px-3 py-2">{f.submission_count || 0}</td>
            <td className="px-3 py-2 text-muted-foreground">{new Date(f.updated_at).toLocaleDateString()}</td>
          </tr>
        ))}
      </TableShell>
    </div>
  );
}

/* ---------- Channels ---------- */
function ChannelPanel({ icon: Icon, title, subtitle, features }: { icon: any; title: string; subtitle: string; features: string[] }) {
  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle={subtitle} actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New Campaign</Button>} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Campaigns" value="—" icon={Icon} />
        <KpiCard label="Sent" value="—" icon={Send} />
        <KpiCard label="Delivered" value="—" icon={MailCheck} />
        <KpiCard label="Failed" value="—" icon={MailX} />
      </div>
      <RoadmapCard title={title} features={features} />
    </div>
  );
}

/* ---------- Simple stubs ---------- */
function AutomationPanel() {
  return (
    <div className="space-y-4">
      <PageHeader title="Automation Studio" subtitle="Visual drag-drop workflow builder for cross-channel automation" actions={<Button size="sm"><Plus className="h-3.5 w-3.5 mr-1.5" />New Workflow</Button>} />
      <RoadmapCard
        title="Automation Engine"
        features={[
          'Triggers: lead created, opened, clicked, no-reply, purchase, appointment, deal won/lost, birthday, custom event',
          'Actions: send email/SMS/WhatsApp, assign lead, notify team, create task, update CRM, webhook, delay, approval',
          'Logic: conditions, branches, loops, wait steps',
          'Version history & rollback',
          'Live execution logs',
          'Concurrency & rate-limit controls',
        ]}
      />
    </div>
  );
}

function AIPanel() {
  return (
    <div className="space-y-4">
      <PageHeader title="Nova AI Assistant" subtitle="Composition, optimization and analysis powered by Nova AI" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { t: 'Generate Subject Line', d: 'AI-crafted subject lines optimized for open rate' },
          { t: 'Write Email Copy', d: 'Full email drafts from a brief' },
          { t: 'Rewrite / Improve Tone', d: 'Rewrite with tone, length and audience controls' },
          { t: 'Generate Follow-up', d: 'Context-aware follow-up drafts' },
          { t: 'Build Full Sequence', d: '5-step cadence with pacing recommendations' },
          { t: 'Spam & Grammar Check', d: 'Spam-score, deliverability and grammar review' },
          { t: 'Send-Time Recommender', d: 'Best send time per recipient timezone & activity' },
          { t: 'Lead Analysis', d: 'ICP fit + intent + next-best-action per lead' },
          { t: 'Reply Suggestions', d: 'Draft context-aware replies to incoming messages' },
        ].map((c) => (
          <Card key={c.t} className="rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" />{c.t}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[13px] text-muted-foreground">{c.d}</p>
              <Button size="sm" variant="outline" className="mt-3">Open</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ReportsPanel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle={subtitle} actions={<Button size="sm" variant="outline">Export</Button>} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Open Rate" value="—" icon={MailCheck} />
        <KpiCard label="Click Rate" value="—" icon={MousePointerClick} />
        <KpiCard label="Reply Rate" value="—" icon={Reply} />
        <KpiCard label="Bounce Rate" value="—" icon={MailX} />
      </div>
      <RoadmapCard
        title={title}
        features={[
          'Campaign performance', 'Mailbox performance', 'Domain reputation',
          'Sequence funnel', 'Revenue attribution & ROI',
          'Device / country breakdown', 'Heatmaps',
          'Executive summary reports', 'Scheduled email delivery',
          'Export PDF, Excel, CSV',
        ]}
      />
    </div>
  );
}

function SettingsPanel() {
  return (
    <div className="space-y-4">
      <PageHeader title="Communication Hub Settings" subtitle="Global configuration for delivery, tracking and compliance" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          { t: 'Sending Defaults', d: 'Default from-name, reply-to, footer, unsubscribe link' },
          { t: 'Tracking', d: 'Open pixel, click tracking, UTM defaults, custom domains' },
          { t: 'Webhooks', d: 'Delivery events, replies, unsubscribes, bounces' },
          { t: 'Notifications', d: 'Team alerts for replies, bounces, campaign completion' },
          { t: 'Compliance', d: 'GDPR / CAN-SPAM / DPDP consent tracking' },
          { t: 'API Keys', d: 'Programmatic access to Communication Hub' },
        ].map((c) => (
          <Card key={c.t} className="rounded-lg">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">{c.t}</CardTitle></CardHeader>
            <CardContent><p className="text-[13px] text-muted-foreground">{c.d}</p></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ------------------ Router ------------------ */
const routeMap: Record<string, React.ReactNode> = {
  '/comms': <DashboardPanel />,
  '/comms/email-marketing': <CampaignsPanel channelFilter="email" title="Email Marketing" subtitle="Broadcast, transactional and drip campaigns" />,
  '/comms/email-marketing/builder': <EmailCampaignBuilder />,
  '/comms/campaigns': <CampaignsList />,
  '/comms/cold-outreach': <SequencesManager title="Cold Outreach" subtitle="Multi-step outbound sequences with reply detection" />,
  '/comms/sequences': <SequencesManager title="Sequences" subtitle="All automated cadences" />,
  '/comms/lists': <AudienceListsPanel />,
  '/comms/segments': <AudienceSegmentsPanel />,
  '/comms/templates': <TemplatesManager />,
  '/comms/landing-pages': <LandingPagesPanel />,
  '/comms/forms': <FormsPanel />,
  '/comms/smtp': <MailboxManager variant="smtp" />,
  '/comms/mailboxes': <MailboxManager variant="all" />,
  '/comms/domains': <DomainManagement />,
  '/comms/warmup': <WarmupPanel />,
  '/comms/rotation': <RotationPanel />,
  '/comms/deliverability': <DeliverabilityPanel />,
  '/comms/whatsapp': (
    <ChannelPanel
      icon={MessageCircle}
      title="WhatsApp Campaigns"
      subtitle="Broadcast via WhatsApp Business API with templates and media"
      features={['WhatsApp Business API', 'Approved template library', 'Media (image/video/document) support', 'Variable substitution', 'Broadcast lists', 'Automation & auto-replies', 'Inbound reply routing', 'Delivery, read, reply analytics']}
    />
  ),
  '/comms/sms': (
    <ChannelPanel
      icon={MessageSquare}
      title="SMS Campaigns"
      subtitle="Global SMS via Twilio, MessageBird and regional providers"
      features={['Template library', 'Global sender IDs', 'Scheduling', 'Delivery reports', 'Two-way replies', 'Opt-out handling', 'Automation triggers']}
    />
  ),
  '/comms/push': (
    <ChannelPanel
      icon={Bell}
      title="Push Notifications"
      subtitle="Browser, mobile and desktop push"
      features={['Web push (VAPID)', 'Mobile push (FCM/APNs)', 'Desktop push', 'Segmentation', 'Rich media notifications', 'Scheduling & throttling', 'Engagement analytics']}
    />
  ),
  '/comms/automation': <AutomationPanel />,
  '/comms/calendar': <ReportsPanel title="Communication Calendar" subtitle="Unified calendar across email, outreach, WhatsApp, SMS and push" />,
  '/comms/tasks': <ReportsPanel title="Communication Tasks" subtitle="Manual follow-ups, review approvals and comms-linked tasks" />,
  '/comms/reports': <ReportsPanel title="Reports" subtitle="Campaign, mailbox, revenue and deliverability reporting" />,
  '/comms/analytics': <ReportsPanel title="Analytics" subtitle="Realtime performance across every channel" />,
  '/comms/ai': <AIPanel />,
  '/comms/settings': <SettingsPanel />,
};

export default function CommunicationHub() {
  const { pathname } = useLocation();
  const content = useMemo(() => {
    // exact match first, then fallback
    if (routeMap[pathname]) return routeMap[pathname];
    return <DashboardPanel />;
  }, [pathname]);

  return (
    <MainLayout>
      <div className="p-6">{content}</div>
    </MainLayout>
  );
}
