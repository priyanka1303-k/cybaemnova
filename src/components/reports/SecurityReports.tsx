import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Shield, AlertTriangle, Eye, Lock, Download, UserCheck } from 'lucide-react';

interface Props { filters: Record<string, string>; }

const loginHistory = [
  { user: 'arjun@techcorp.com', ip: '103.12.45.22', device: 'Chrome / Windows', time: '2h ago', status: 'Success' },
  { user: 'priya@globalit.com', ip: '45.87.12.9', device: 'Safari / Mac', time: '4h ago', status: 'Success' },
  { user: 'unknown@hacker.net', ip: '194.23.87.1', device: 'Unknown', time: '6h ago', status: 'Failed' },
  { user: 'rahul@fintech.com', ip: '10.0.1.45', device: 'Firefox / Linux', time: '8h ago', status: 'Success' },
  { user: 'admin@acme.com', ip: '78.102.34.56', device: 'Chrome / Windows', time: '12h ago', status: 'Failed' },
];

const dataModifications = [
  { user: 'Admin', action: 'Updated deal value', entity: 'Deal #D-2024-089', time: '1h ago', oldVal: '₹2.4L', newVal: '₹3.1L' },
  { user: 'Branch Mgr', action: 'Bulk status change', entity: '18 leads → Qualified', time: '3h ago', oldVal: 'New', newVal: 'Qualified' },
  { user: 'Admin', action: 'Deleted record', entity: 'Lead #L-2024-412', time: '6h ago', oldVal: '-', newVal: 'DELETED' },
  { user: 'Admin', action: 'Role change', entity: 'User: Rahul Singh', time: '1d ago', oldVal: 'Sales Exec', newVal: 'Branch Mgr' },
];

const exportHistory = [
  { user: 'Arjun Mehta', file: 'Leads Export (1,240 records)', format: 'Excel', time: '2h ago' },
  { user: 'Admin', file: 'Client Database Full Export', format: 'CSV', time: '1d ago' },
  { user: 'Priya Sharma', file: 'Deal Report Q4', format: 'PDF', time: '2d ago' },
];

const SecurityReports: React.FC<Props> = ({ filters }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KPICard label="Failed Logins" value="47" change="Last 7 days" positive={false} icon={Lock} />
      <KPICard label="Active Sessions" value="38" change="Right now" positive icon={UserCheck} />
      <KPICard label="Data Exports" value="12" change="Last 30 days" positive icon={Download} />
      <KPICard label="Permission Changes" value="6" change="2 flagged" positive={false} icon={Shield} />
    </div>

    {/* Login History */}
    <ReportCard title="User Login History" subtitle="Recent authentication events">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">User</TableHead>
              <TableHead className="text-xs">IP Address</TableHead>
              <TableHead className="text-xs hidden md:table-cell">Device</TableHead>
              <TableHead className="text-xs">Time</TableHead>
              <TableHead className="text-xs">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loginHistory.map((l, i) => (
              <TableRow key={i}>
                <TableCell className="text-xs font-medium">{l.user}</TableCell>
                <TableCell className="text-xs text-muted-foreground font-mono">{l.ip}</TableCell>
                <TableCell className="text-xs text-muted-foreground hidden md:table-cell">{l.device}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{l.time}</TableCell>
                <TableCell>
                  <Badge variant={l.status === 'Success' ? 'default' : 'destructive'} className="text-[10px]">{l.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>

    {/* Data Modification Log */}
    <ReportCard title="Data Modification Log" subtitle="Critical data change trail">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">User</TableHead>
              <TableHead className="text-xs">Action</TableHead>
              <TableHead className="text-xs hidden md:table-cell">Entity</TableHead>
              <TableHead className="text-xs hidden md:table-cell">Before</TableHead>
              <TableHead className="text-xs hidden md:table-cell">After</TableHead>
              <TableHead className="text-xs">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dataModifications.map((m, i) => (
              <TableRow key={i}>
                <TableCell className="text-xs font-medium">{m.user}</TableCell>
                <TableCell className="text-xs">{m.action}</TableCell>
                <TableCell className="text-xs text-muted-foreground hidden md:table-cell">{m.entity}</TableCell>
                <TableCell className="text-xs text-muted-foreground hidden md:table-cell">{m.oldVal}</TableCell>
                <TableCell className="text-xs font-medium hidden md:table-cell">{m.newVal}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{m.time}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ReportCard>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Export History */}
      <ReportCard title="Data Export History" subtitle="All data exports performed">
        <div className="space-y-2.5">
          {exportHistory.map((e, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b last:border-0">
              <Download className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate">{e.file}</div>
                <div className="text-[10px] text-muted-foreground">by {e.user} · {e.time}</div>
              </div>
              <Badge variant="outline" className="text-[10px]">{e.format}</Badge>
            </div>
          ))}
        </div>
      </ReportCard>

      {/* Security Alerts */}
      <ReportCard title="Security Alerts" subtitle="Flagged activities requiring review">
        {[
          { icon: '🔴', title: '47 Failed Login Attempts', desc: 'Multiple IPs detected — possible brute force', time: 'Last 7 days' },
          { icon: '🟡', title: 'Unusual Export Volume', desc: '1 export >10K records flagged for review', time: '1 day ago' },
          { icon: '🟡', title: 'Off-hours Permission Change', desc: '2 role changes at 2:30 AM', time: '3 days ago' },
          { icon: '🟢', title: 'Impersonation Session', desc: 'Super Admin impersonated Tenant Admin for 12 min (audited)', time: '5 days ago' },
        ].map((a, i) => (
          <div key={i} className="flex items-start gap-2.5 py-2 border-b last:border-0">
            <span className="text-base">{a.icon}</span>
            <div>
              <div className="text-xs font-semibold">{a.title}</div>
              <div className="text-[10px] text-muted-foreground">{a.desc}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">{a.time}</div>
            </div>
          </div>
        ))}
      </ReportCard>
    </div>
  </div>
);

export default SecurityReports;
