import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { PhoneCall, Mail, MessageSquare, Calendar, Clock, TrendingUp } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const callsData = [
  { week: 'W1', calls: 312, answered: 198, duration: 4.2 },
  { week: 'W2', calls: 287, answered: 162, duration: 3.9 },
  { week: 'W3', calls: 341, answered: 224, duration: 4.8 },
  { week: 'W4', calls: 298, answered: 171, duration: 4.1 },
];

const emailMetrics = [
  { campaign: 'HOT Lead Re-engagement', sent: 142, opened: 68, clicked: 24, replied: 18 },
  { campaign: 'Proposal Follow-up', sent: 98, opened: 52, clicked: 31, replied: 22 },
  { campaign: 'Renewal Reminder', sent: 76, opened: 48, clicked: 19, replied: 14 },
  { campaign: 'Welcome Onboarding', sent: 54, opened: 49, clicked: 42, replied: 38 },
];

const channelComparison = [
  { channel: 'WhatsApp', responseRate: 72, avgTime: '1.2h' },
  { channel: 'Email', responseRate: 28, avgTime: '6.8h' },
  { channel: 'Phone', responseRate: 52, avgTime: '0.5h' },
  { channel: 'LinkedIn', responseRate: 18, avgTime: '24h' },
];

const CommunicationReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Total Calls" value="1,238" change="+142 WoW" positive icon={PhoneCall} />
      <KPICard label="Call Answer Rate" value="62%" change="-5% this week" positive={false} icon={PhoneCall} />
      <KPICard label="Email Open Rate" value="38%" change="vs 21% avg" positive icon={Mail} />
      <KPICard label="WhatsApp Response" value="72%" change="Best channel" positive icon={MessageSquare} />
    </div>

    {/* Call Summary */}
    <ReportCard title="Calls Summary" subtitle="Weekly call volume and answer rates">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={callsData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="week" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="calls" name="Total Calls" fill="hsl(var(--muted-foreground))" opacity={0.5} radius={[3, 3, 0, 0]} />
          <Bar dataKey="answered" name="Answered" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ReportCard>

    {/* Email Metrics */}
    <ReportCard title="Email Campaign Report" subtitle="Open, click, and reply rates by campaign">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Campaign</TableHead>
              <TableHead className="text-xs text-right">Sent</TableHead>
              <TableHead className="text-xs text-right">Open %</TableHead>
              <TableHead className="text-xs text-right">Click %</TableHead>
              <TableHead className="text-xs text-right">Reply %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {emailMetrics.map(e => (
              <TableRow key={e.campaign}>
                <TableCell className="text-xs font-medium">{e.campaign}</TableCell>
                <TableCell className="text-xs text-right">{e.sent}</TableCell>
                <TableCell className="text-xs text-right text-primary">{Math.round((e.opened/e.sent)*100)}%</TableCell>
                <TableCell className="text-xs text-right">{Math.round((e.clicked/e.sent)*100)}%</TableCell>
                <TableCell className="text-xs text-right">
                  <Badge variant="secondary" className="text-[10px]">{Math.round((e.replied/e.sent)*100)}%</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Channel Comparison */}
      <ReportCard title="Channel Response Rate Comparison" subtitle="Best communication channels">
        <div className="space-y-3">
          {channelComparison.map(c => (
            <div key={c.channel}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">{c.channel}</span>
                <span className="text-muted-foreground">{c.responseRate}% · avg {c.avgTime}</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${c.responseRate}%` }} />
              </div>
            </div>
          ))}
        </div>
      </ReportCard>

      {/* Communication Gap */}
      <ReportCard title="Communication Gap Report" subtitle="Leads/clients with no contact in 14+ days">
        {[
          { name: 'Acme Corp Lead', lastContact: '22 days ago', type: 'Lead', channel: 'Email' },
          { name: 'TechStartup Inc', lastContact: '18 days ago', type: 'Deal', channel: 'Phone' },
          { name: 'EduTech Prospect', lastContact: '15 days ago', type: 'Lead', channel: 'WhatsApp' },
          { name: 'LogisticsCRM', lastContact: '14 days ago', type: 'Deal', channel: 'Email' },
        ].map((g, i) => (
          <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
            <div>
              <div className="text-xs font-medium">{g.name}</div>
              <div className="text-[10px] text-muted-foreground">{g.type} · Last via {g.channel}</div>
            </div>
            <Badge variant="destructive" className="text-[10px]">{g.lastContact}</Badge>
          </div>
        ))}
      </ReportCard>
    </div>

    {/* First Response Time */}
    <ReportCard title="First Response Time" subtitle="Average time to first contact after lead creation">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: '< 1 hour', count: 312, pct: 45 },
          { label: '1–4 hours', count: 198, pct: 28 },
          { label: '4–24 hours', count: 124, pct: 18 },
          { label: '> 24 hours', count: 62, pct: 9 },
        ].map(t => (
          <div key={t.label} className="text-center p-3 rounded-lg border bg-muted/30">
            <div className="text-lg font-bold">{t.count}</div>
            <div className="text-[10px] text-muted-foreground">{t.label}</div>
            <div className="text-[10px] text-primary font-medium">{t.pct}%</div>
          </div>
        ))}
      </div>
    </ReportCard>
  </div>
);

export default CommunicationReports;
