import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useUnifiedLeadFunnel, UnifiedFunnelLead } from '@/hooks/useUnifiedLeadFunnel';
import { Search, Filter, TrendingUp, Users, Target, ArrowRight, Zap } from 'lucide-react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, FunnelChart, Funnel, LabelList, Cell } from 'recharts';

const STAGE_COLORS: Record<string, string> = {
  new: 'bg-muted text-muted-foreground',
  engaged: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  mql: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  sql: 'bg-green-500/15 text-green-700 dark:text-green-400',
  interested: 'bg-green-500/15 text-green-700 dark:text-green-400',
  converted: 'bg-primary/15 text-primary',
  won: 'bg-green-600/15 text-green-700',
  lost: 'bg-destructive/15 text-destructive',
};

const STAGE_LABELS: Record<string, string> = {
  new: 'New',
  engaged: 'Engaged',
  mql: 'MQL',
  sql: 'SQL',
  interested: 'Interested',
  requirement_discussion: 'Discussion',
  proposal_sent: 'Proposal',
  negotiation: 'Negotiation',
  converted: 'Converted',
  won: 'Won',
  lost: 'Lost',
};

const FUNNEL_COLORS = ['hsl(var(--primary))', 'hsl(210, 70%, 55%)', 'hsl(45, 80%, 50%)', 'hsl(145, 60%, 45%)', 'hsl(120, 50%, 40%)', 'hsl(160, 60%, 35%)'];

const UnifiedLeadFunnel: React.FC = () => {
  const { unifiedLeads, funnelMetrics, conversionRates, isLoading } = useUnifiedLeadFunnel();
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    let list = unifiedLeads;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(l => l.name.toLowerCase().includes(q) || l.email?.toLowerCase().includes(q) || l.company?.toLowerCase().includes(q));
    }
    if (stageFilter !== 'all') list = list.filter(l => l.stage === stageFilter);
    if (sourceFilter !== 'all') list = list.filter(l => l.source === sourceFilter);
    return list;
  }, [unifiedLeads, search, stageFilter, sourceFilter]);

  const funnelData = useMemo(() => [
    { name: 'New', value: funnelMetrics.new + funnelMetrics.engaged + funnelMetrics.mql + funnelMetrics.sql + funnelMetrics.converted + funnelMetrics.won },
    { name: 'Engaged', value: funnelMetrics.engaged + funnelMetrics.mql + funnelMetrics.sql + funnelMetrics.converted + funnelMetrics.won },
    { name: 'MQL', value: funnelMetrics.mql + funnelMetrics.sql + funnelMetrics.converted + funnelMetrics.won },
    { name: 'SQL', value: (funnelMetrics.sql || 0) + (funnelMetrics.interested || 0) + funnelMetrics.converted + funnelMetrics.won },
    { name: 'Converted', value: funnelMetrics.converted + funnelMetrics.won },
    { name: 'Won', value: funnelMetrics.won },
  ].filter(d => d.value > 0), [funnelMetrics]);

  const sourceData = useMemo(() =>
    Object.entries(funnelMetrics.bySource).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    [funnelMetrics.bySource]
  );

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading funnel data...</div>;
  }

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Total Leads</p>
            <p className="text-xl font-bold">{funnelMetrics.total}</p>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">MQL</p>
            <p className="text-xl font-bold text-amber-600">{funnelMetrics.mql}</p>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">SQL</p>
            <p className="text-xl font-bold text-green-600">{funnelMetrics.sql + (funnelMetrics.interested || 0)}</p>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Converted</p>
            <p className="text-xl font-bold text-primary">{funnelMetrics.converted}</p>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Avg Score</p>
            <p className="text-xl font-bold">{funnelMetrics.avgScore}</p>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">MQL→SQL</p>
            <p className="text-xl font-bold">{conversionRates.mqlToSql}%</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="funnel" className="space-y-3">
        <TabsList>
          <TabsTrigger value="funnel" className="text-xs"><TrendingUp className="h-3 w-3 mr-1" />Funnel</TabsTrigger>
          <TabsTrigger value="list" className="text-xs"><Users className="h-3 w-3 mr-1" />All Leads</TabsTrigger>
          <TabsTrigger value="sources" className="text-xs"><Target className="h-3 w-3 mr-1" />Sources</TabsTrigger>
        </TabsList>

        <TabsContent value="funnel">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Funnel visualization */}
            <Card className="border-border/60">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Lead Conversion Funnel</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {funnelData.map((stage, i) => {
                    const maxVal = funnelData[0]?.value || 1;
                    const pct = Math.max((stage.value / maxVal) * 100, 8);
                    return (
                      <div key={stage.name} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-20 text-right">{stage.name}</span>
                        <div className="flex-1 h-8 bg-muted/30 rounded overflow-hidden">
                          <div
                            className="h-full rounded flex items-center px-2 transition-all"
                            style={{ width: `${pct}%`, backgroundColor: FUNNEL_COLORS[i % FUNNEL_COLORS.length] }}
                          >
                            <span className="text-xs font-medium text-white">{stage.value}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Conversion rates */}
            <Card className="border-border/60">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Stage Conversion Rates</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {[
                  { label: 'New → Engaged', rate: conversionRates.newToEngaged },
                  { label: 'Engaged → MQL', rate: conversionRates.engagedToMql },
                  { label: 'MQL → SQL', rate: conversionRates.mqlToSql },
                  { label: 'SQL → Converted', rate: conversionRates.sqlToConverted },
                ].map(({ label, rate }) => (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ArrowRight className="h-3 w-3" />{label}
                      </div>
                      <span className="text-sm font-semibold">{rate}%</span>
                    </div>
                    <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
                      <div className="h-full bg-primary/70 rounded-full transition-all" style={{ width: `${rate}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="list">
          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-xs" />
            </div>
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="Stage" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                {Object.entries(STAGE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="marketing">Marketing</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card className="border-border/60">
            <div className="overflow-auto max-h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Name</TableHead>
                    <TableHead className="text-xs">Company</TableHead>
                    <TableHead className="text-xs">Stage</TableHead>
                    <TableHead className="text-xs">Score</TableHead>
                    <TableHead className="text-xs">Source</TableHead>
                    <TableHead className="text-xs">Origin</TableHead>
                    <TableHead className="text-xs">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-8">No leads found</TableCell></TableRow>
                  ) : filtered.slice(0, 100).map(lead => (
                    <TableRow key={lead.id}>
                      <TableCell className="text-xs font-medium">{lead.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{lead.company || '—'}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${STAGE_COLORS[lead.stage] || ''}`}>
                          {STAGE_LABELS[lead.stage] || lead.stage}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-medium ${lead.score >= 60 ? 'text-green-600' : lead.score >= 30 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                          {lead.score}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground capitalize">{lead.lead_source.replace(/_/g, ' ')}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">
                          {lead.source === 'marketing' ? <Zap className="h-2.5 w-2.5 mr-1" /> : <Users className="h-2.5 w-2.5 mr-1" />}
                          {lead.source}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{format(new Date(lead.updated_at), 'dd MMM yyyy')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {filtered.length > 100 && (
              <div className="p-2 text-center text-xs text-muted-foreground border-t">
                Showing 100 of {filtered.length} leads
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="sources">
          <Card className="border-border/60">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Leads by Source</CardTitle></CardHeader>
            <CardContent>
              {sourceData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={sourceData} layout="vertical">
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">No source data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default UnifiedLeadFunnel;
