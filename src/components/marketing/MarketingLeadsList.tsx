import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Search, Loader2, ArrowRight, Zap, Eye } from 'lucide-react';
import { useMarketingLeads, LEAD_STATUS_OPTIONS, LEAD_SOURCE_OPTIONS } from '@/hooks/useMarketingLeads';
import { useMarketingCampaigns } from '@/hooks/useMarketingCampaigns';
import { format } from 'date-fns';
import MarketingLeadFormDialog from './MarketingLeadFormDialog';
import MarketingLeadDetailDialog from './MarketingLeadDetailDialog';

const MarketingLeadsList: React.FC = () => {
  const { leads, isLoading, stats, convertToSalesLead } = useMarketingLeads();
  const { campaigns } = useMarketingCampaigns();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewLead, setViewLead] = useState<string | null>(null);

  const filtered = leads.filter(l => {
    if (search && !l.lead_name.toLowerCase().includes(search.toLowerCase()) && 
        !l.email?.toLowerCase().includes(search.toLowerCase()) &&
        !l.company_name?.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    if (sourceFilter !== 'all' && l.lead_source !== sourceFilter) return false;
    return true;
  });

  const getStatusConfig = (status: string) => LEAD_STATUS_OPTIONS.find(s => s.value === status);
  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600 bg-green-500/10';
    if (score >= 40) return 'text-amber-600 bg-amber-500/10';
    return 'text-muted-foreground bg-muted';
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Total', value: stats.total, color: '' },
          { label: 'New', value: stats.new, color: '' },
          { label: 'Engaged', value: stats.engaged, color: 'text-blue-600' },
          { label: 'MQL', value: stats.mql, color: 'text-amber-600' },
          { label: 'SQL', value: stats.sql, color: 'text-green-600' },
          { label: 'Converted', value: stats.converted, color: 'text-primary' },
          { label: 'Avg Score', value: stats.avgScore, color: '' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 items-center flex-1 min-w-0">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {LEAD_STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Source" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {LEAD_SOURCE_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Lead
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Campaign</TableHead>
                <TableHead className="text-center">Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No marketing leads found. Add your first lead to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(lead => {
                  const statusCfg = getStatusConfig(lead.status);
                  return (
                    <TableRow key={lead.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setViewLead(lead.id)}>
                      <TableCell>
                        <div className="font-medium">{lead.lead_name}</div>
                        {lead.email && <p className="text-xs text-muted-foreground">{lead.email}</p>}
                      </TableCell>
                      <TableCell className="text-sm">{lead.company_name || '—'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs capitalize">{lead.lead_source.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {(lead as any).campaign?.campaign_name || '—'}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={`text-xs font-bold ${getScoreColor(lead.lead_score)}`}>
                          <Zap className="w-3 h-3 mr-0.5" />
                          {lead.lead_score}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-xs ${statusCfg?.color || ''}`}>{statusCfg?.label || lead.status}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(lead.created_at), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" onClick={() => setViewLead(lead.id)}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          {lead.status === 'sql' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs"
                              onClick={() => convertToSalesLead.mutate(lead.id)}
                              disabled={convertToSalesLead.isPending}
                            >
                              <ArrowRight className="w-3 h-3 mr-1" /> Convert
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <MarketingLeadFormDialog open={createOpen} onOpenChange={setCreateOpen} campaigns={campaigns} />
      {viewLead && (
        <MarketingLeadDetailDialog
          open={!!viewLead}
          onOpenChange={() => setViewLead(null)}
          leadId={viewLead}
        />
      )}
    </div>
  );
};

export default MarketingLeadsList;
