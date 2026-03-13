import React, { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileText, Search, Filter, ArrowUpDown, Users, Clock, Send, ThumbsUp,
  XCircle, Eye, MessageSquare, Archive, BarChart3, TrendingUp, Loader2
} from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';
import { useUsers } from '@/hooks/useUsers';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  not_started: { label: 'Not Started', icon: <FileText className="w-3.5 h-3.5" />, color: 'bg-muted text-muted-foreground' },
  draft: { label: 'Draft', icon: <FileText className="w-3.5 h-3.5" />, color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' },
  under_review: { label: 'Under Review', icon: <Eye className="w-3.5 h-3.5" />, color: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200' },
  sent_to_client: { label: 'Sent to Client', icon: <Send className="w-3.5 h-3.5" />, color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200' },
  negotiation: { label: 'Negotiation', icon: <MessageSquare className="w-3.5 h-3.5" />, color: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200' },
  approved: { label: 'Approved', icon: <ThumbsUp className="w-3.5 h-3.5" />, color: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200' },
  rejected: { label: 'Rejected', icon: <XCircle className="w-3.5 h-3.5" />, color: 'bg-destructive/10 text-destructive' },
  closed: { label: 'Closed', icon: <Archive className="w-3.5 h-3.5" />, color: 'bg-muted text-muted-foreground' },
};

type SortKey = 'updated' | 'value' | 'user' | 'status';

const QuotationWorkflowDashboard: React.FC = () => {
  const { leads, isLoading } = useLeads();
  const { users } = useUsers();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [sortAsc, setSortAsc] = useState(false);

  // Only leads with active quotation workflow
  const workflowLeads = useMemo(() => {
    return (leads || []).filter((l: any) =>
      l.quotation_workflow_status && l.quotation_workflow_status !== 'not_started'
    );
  }, [leads]);

  // All eligible leads for funnel
  const eligibleStatuses = ['interested', 'won', 'proposal_required', 'proposal_sent', 'negotiation', 'requirement_discussion'];
  const eligibleLeads = (leads || []).filter((l: any) => eligibleStatuses.includes(l.call_status));

  // Stats
  const stats = useMemo(() => {
    const counts: Record<string, number> = {};
    workflowLeads.forEach((l: any) => {
      const s = l.quotation_workflow_status || 'not_started';
      counts[s] = (counts[s] || 0) + 1;
    });
    const totalValue = workflowLeads.reduce((sum: number, l: any) => sum + (l.expected_amount || 0), 0);
    const approvedValue = workflowLeads
      .filter((l: any) => l.quotation_workflow_status === 'approved')
      .reduce((sum: number, l: any) => sum + (l.expected_amount || 0), 0);
    const conversionRate = workflowLeads.length > 0
      ? Math.round(((counts['approved'] || 0) / workflowLeads.length) * 100)
      : 0;
    return { counts, totalValue, approvedValue, conversionRate, total: workflowLeads.length };
  }, [workflowLeads]);

  // Filter & Sort
  const filtered = useMemo(() => {
    let result = [...workflowLeads];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter((l: any) =>
        l.business_name?.toLowerCase().includes(q) ||
        l.contact_person?.toLowerCase().includes(q) ||
        l.lead_number?.toString().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      result = result.filter((l: any) => l.quotation_workflow_status === statusFilter);
    }
    if (userFilter !== 'all') {
      result = result.filter((l: any) => l.quotation_owner_id === userFilter || l.sales_executive_id === userFilter);
    }

    result.sort((a: any, b: any) => {
      let cmp = 0;
      switch (sortBy) {
        case 'updated':
          cmp = new Date(b.quotation_workflow_updated_at || b.updated_at || 0).getTime() -
                new Date(a.quotation_workflow_updated_at || a.updated_at || 0).getTime();
          break;
        case 'value':
          cmp = (b.expected_amount || 0) - (a.expected_amount || 0);
          break;
        case 'user': {
          const uA = users.find(u => u.id === a.quotation_owner_id)?.full_name || '';
          const uB = users.find(u => u.id === b.quotation_owner_id)?.full_name || '';
          cmp = uA.localeCompare(uB);
          break;
        }
        case 'status': {
          const order: Record<string, number> = { draft: 0, under_review: 1, sent_to_client: 2, negotiation: 3, approved: 4, rejected: 5, closed: 6 };
          cmp = (order[a.quotation_workflow_status] ?? 99) - (order[b.quotation_workflow_status] ?? 99);
          break;
        }
      }
      return sortAsc ? -cmp : cmp;
    });

    return result;
  }, [workflowLeads, search, statusFilter, userFilter, sortBy, sortAsc, users]);

  // Users who own quotations
  const assignedUsers = useMemo(() => {
    const ids = new Set(workflowLeads.map((l: any) => l.quotation_owner_id).filter(Boolean));
    return users.filter(u => ids.has(u.id));
  }, [workflowLeads, users]);

  // Per-user breakdown
  const userBreakdown = useMemo(() => {
    const map: Record<string, Record<string, number>> = {};
    workflowLeads.forEach((l: any) => {
      const uid = l.quotation_owner_id || 'unassigned';
      if (!map[uid]) map[uid] = {};
      const s = l.quotation_workflow_status;
      map[uid][s] = (map[uid][s] || 0) + 1;
    });
    return map;
  }, [workflowLeads]);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) setSortAsc(!sortAsc);
    else { setSortBy(key); setSortAsc(false); }
  };

  const getUserName = (id?: string) => {
    if (!id) return 'Unassigned';
    return users.find(u => u.id === id)?.full_name || 'Unknown';
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Quotation Workflow Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor quotation progress across all leads with pipeline analytics and reporting.
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                  <p className="text-xs text-muted-foreground mt-1">In Progress</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-amber-600">{stats.counts['draft'] || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Draft</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{stats.counts['under_review'] || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Under Review</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-indigo-600">{stats.counts['sent_to_client'] || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Sent to Client</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-green-600">{stats.counts['approved'] || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Approved</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-destructive">{stats.counts['rejected'] || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Rejected</p>
                </CardContent>
              </Card>
            </div>

            {/* Value & Conversion */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{formatCurrency(stats.totalValue)}</p>
                    <p className="text-xs text-muted-foreground">Total Pipeline Value</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-950 flex items-center justify-center">
                    <ThumbsUp className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{formatCurrency(stats.approvedValue)}</p>
                    <p className="text-xs text-muted-foreground">Approved Value</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-950 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">{stats.conversionRate}%</p>
                    <p className="text-xs text-muted-foreground">Approval Rate</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="pipeline" className="space-y-4">
              <TabsList>
                <TabsTrigger value="pipeline">Pipeline View</TabsTrigger>
                <TabsTrigger value="reports">Reports</TabsTrigger>
              </TabsList>

              {/* Pipeline View */}
              <TabsContent value="pipeline" className="space-y-4">
                {/* Filters */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="Search leads..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[160px]">
                          <Filter className="w-3.5 h-3.5 mr-1.5" />
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          {Object.entries(STATUS_CONFIG).filter(([k]) => k !== 'not_started').map(([key, cfg]) => (
                            <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={userFilter} onValueChange={setUserFilter}>
                        <SelectTrigger className="w-[180px]">
                          <Users className="w-3.5 h-3.5 mr-1.5" />
                          <SelectValue placeholder="Assigned User" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Users</SelectItem>
                          {assignedUsers.map(u => (
                            <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Table */}
                <Card>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[30%]">Lead</TableHead>
                          <TableHead className="w-[18%]">
                            <Button variant="ghost" size="sm" className="h-auto p-0 font-medium text-xs" onClick={() => handleSort('user')}>
                              Assigned To <ArrowUpDown className="w-3 h-3 ml-1" />
                            </Button>
                          </TableHead>
                          <TableHead className="w-[18%]">
                            <Button variant="ghost" size="sm" className="h-auto p-0 font-medium text-xs" onClick={() => handleSort('status')}>
                              Status <ArrowUpDown className="w-3 h-3 ml-1" />
                            </Button>
                          </TableHead>
                          <TableHead className="w-[16%]">
                            <Button variant="ghost" size="sm" className="h-auto p-0 font-medium text-xs" onClick={() => handleSort('value')}>
                              Value <ArrowUpDown className="w-3 h-3 ml-1" />
                            </Button>
                          </TableHead>
                          <TableHead className="w-[18%]">
                            <Button variant="ghost" size="sm" className="h-auto p-0 font-medium text-xs" onClick={() => handleSort('updated')}>
                              Last Updated <ArrowUpDown className="w-3 h-3 ml-1" />
                            </Button>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                              <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                              <p className="font-medium">No quotation workflow data found</p>
                              <p className="text-xs mt-1">Update quotation status in Lead view to see data here.</p>
                            </TableCell>
                          </TableRow>
                        ) : (
                          filtered.map((lead: any) => {
                            const statusCfg = STATUS_CONFIG[lead.quotation_workflow_status] || STATUS_CONFIG.not_started;
                            return (
                              <TableRow key={lead.id}>
                                <TableCell>
                                  <div>
                                    <p className="font-medium text-sm text-foreground">{lead.business_name}</p>
                                    <p className="text-xs text-muted-foreground">{lead.contact_person} · #{lead.lead_number}</p>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <span className="text-sm text-foreground">{getUserName(lead.quotation_owner_id || lead.sales_executive_id)}</span>
                                </TableCell>
                                <TableCell>
                                  <Badge className={cn('text-xs gap-1', statusCfg.color)}>
                                    {statusCfg.icon}
                                    {statusCfg.label}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span className="text-sm font-medium text-foreground">
                                    {lead.expected_amount
                                      ? `${lead.expected_currency || 'AED'} ${lead.expected_amount.toLocaleString()}`
                                      : '—'}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDate(lead.quotation_workflow_updated_at || lead.updated_at)}
                                  </span>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Reports Tab */}
              <TabsContent value="reports" className="space-y-4">
                {/* Status Breakdown */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      Quotation Status Breakdown
                    </CardTitle>
                    <CardDescription>Distribution across all leads</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(STATUS_CONFIG).filter(([k]) => k !== 'not_started').map(([key, cfg]) => {
                        const count = stats.counts[key] || 0;
                        const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                        return (
                          <div key={key} className="flex items-center gap-3">
                            <Badge className={cn('text-xs gap-1 w-[130px] justify-center', cfg.color)}>
                              {cfg.icon} {cfg.label}
                            </Badge>
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-sm font-medium w-12 text-right text-foreground">{count}</span>
                            <span className="text-xs text-muted-foreground w-10 text-right">{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Per-User Report */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      Status by Assigned User
                    </CardTitle>
                    <CardDescription>Per-user quotation workflow breakdown</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead className="text-center">Draft</TableHead>
                          <TableHead className="text-center">Review</TableHead>
                          <TableHead className="text-center">Sent</TableHead>
                          <TableHead className="text-center">Negotiation</TableHead>
                          <TableHead className="text-center">Approved</TableHead>
                          <TableHead className="text-center">Rejected</TableHead>
                          <TableHead className="text-center">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Object.entries(userBreakdown).length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No data available</TableCell>
                          </TableRow>
                        ) : (
                          Object.entries(userBreakdown).map(([uid, counts]) => {
                            const total = Object.values(counts).reduce((s, c) => s + c, 0);
                            return (
                              <TableRow key={uid}>
                                <TableCell className="font-medium text-sm">{getUserName(uid === 'unassigned' ? undefined : uid)}</TableCell>
                                <TableCell className="text-center">{counts['draft'] || 0}</TableCell>
                                <TableCell className="text-center">{counts['under_review'] || 0}</TableCell>
                                <TableCell className="text-center">{counts['sent_to_client'] || 0}</TableCell>
                                <TableCell className="text-center">{counts['negotiation'] || 0}</TableCell>
                                <TableCell className="text-center">{counts['approved'] || 0}</TableCell>
                                <TableCell className="text-center">{counts['rejected'] || 0}</TableCell>
                                <TableCell className="text-center font-bold">{total}</TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                {/* Conversion Funnel */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Conversion Funnel
                    </CardTitle>
                    <CardDescription>From eligible leads to approved deals</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {[
                        { label: 'Eligible Leads', count: eligibleLeads.length, color: 'bg-muted' },
                        { label: 'Workflow Started', count: stats.total, color: 'bg-amber-200 dark:bg-amber-900' },
                        { label: 'Sent to Client', count: (stats.counts['sent_to_client'] || 0) + (stats.counts['negotiation'] || 0) + (stats.counts['approved'] || 0), color: 'bg-blue-200 dark:bg-blue-900' },
                        { label: 'Approved', count: stats.counts['approved'] || 0, color: 'bg-green-200 dark:bg-green-900' },
                      ].map((step, idx) => {
                        const maxCount = eligibleLeads.length || 1;
                        const pct = Math.round((step.count / maxCount) * 100);
                        return (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="text-sm w-[140px] text-muted-foreground">{step.label}</span>
                            <div className="flex-1 h-6 bg-muted/50 rounded overflow-hidden">
                              <div
                                className={cn('h-full rounded transition-all flex items-center px-2', step.color)}
                                style={{ width: `${Math.max(pct, 5)}%` }}
                              >
                                <span className="text-xs font-medium">{step.count}</span>
                              </div>
                            </div>
                            <span className="text-xs text-muted-foreground w-10 text-right">{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default QuotationWorkflowDashboard;
