import React, { useState, useMemo } from 'react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Search, Loader2, ArrowRight, Zap, Eye, Pencil, Trash2, ArrowUpDown, RefreshCw, Link2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useMarketingLeads, MarketingLead, LEAD_STATUS_OPTIONS, LEAD_SOURCE_OPTIONS } from '@/hooks/useMarketingLeads';
import { useMarketingCampaigns } from '@/hooks/useMarketingCampaigns';
import { format } from 'date-fns';
import MarketingLeadFormDialog from './MarketingLeadFormDialog';
import MarketingLeadEditDialog from './MarketingLeadEditDialog';
import MarketingLeadDetailDialog from './MarketingLeadDetailDialog';
import MarketingLeadTrashDialog from './MarketingLeadTrashDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

type SortKey = 'latest' | 'oldest' | 'score_high' | 'score_low' | 'name_az' | 'name_za';

const MarketingLeadsList: React.FC = () => {
  const { leads, isLoading, stats, convertToSalesLead, softDeleteLead, canEditLead, canDeleteLead, trashedLeads, retryProspectSync } = useMarketingLeads();
  const { campaigns } = useMarketingCampaigns();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [campaignFilter, setCampaignFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<string>('all');
  const [assignedUserFilter, setAssignedUserFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>('latest');
  const [showClosed, setShowClosed] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editLead, setEditLead] = useState<MarketingLead | null>(null);
  const [viewLead, setViewLead] = useState<string | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);

  // Fetch profiles for assigned user filter
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-minimal-marketing'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name');
      if (error) throw error;
      return data || [];
    },
  });

  const userOptions = useMemo(() => 
    profiles.map((p: any) => ({ value: p.id, label: p.full_name || p.id })),
    [profiles]
  );

  const filtered = useMemo(() => {
    const closedStatuses = ['converted', 'won', 'lost', 'closed'];
    let result = leads.filter(l => {
      // Default view: hide closed/won/lost unless toggle is on or status explicitly filtered
      if (!showClosed && statusFilter === 'all' && closedStatuses.includes(l.status)) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!l.lead_name.toLowerCase().includes(q) &&
            !l.email?.toLowerCase().includes(q) &&
            !l.phone?.toLowerCase().includes(q) &&
            !l.company_name?.toLowerCase().includes(q)) return false;
      }
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && l.lead_source !== sourceFilter) return false;
      if (campaignFilter !== 'all' && l.campaign_id !== campaignFilter) return false;
      if (scoreFilter === 'high' && l.lead_score < 70) return false;
      if (scoreFilter === 'medium' && (l.lead_score < 40 || l.lead_score >= 70)) return false;
      if (scoreFilter === 'low' && l.lead_score >= 40) return false;
      // Assigned user filter: check if lead's assigned_to is in the selected users
      if (assignedUserFilter.length > 0) {
        if (!l.assigned_to || !assignedUserFilter.includes(l.assigned_to)) return false;
      }
      return true;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'oldest': return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'score_high': return b.lead_score - a.lead_score;
        case 'score_low': return a.lead_score - b.lead_score;
        case 'name_az': return a.lead_name.localeCompare(b.lead_name);
        case 'name_za': return b.lead_name.localeCompare(a.lead_name);
        default: return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

    return result;
  }, [leads, search, statusFilter, sourceFilter, campaignFilter, scoreFilter, assignedUserFilter, sortBy, showClosed]);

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
        <div className="flex gap-2 items-center flex-wrap flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search name, email, phone..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Active Leads</SelectItem>
              {LEAD_STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="Source" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {LEAD_SOURCE_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={campaignFilter} onValueChange={setCampaignFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Campaign" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Campaigns</SelectItem>
              {campaigns.map(c => <SelectItem key={c.id} value={c.id}>{c.campaign_name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={scoreFilter} onValueChange={setScoreFilter}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="Score" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Scores</SelectItem>
              <SelectItem value="high">High (70+)</SelectItem>
              <SelectItem value="medium">Medium (40-69)</SelectItem>
              <SelectItem value="low">Low (&lt;40)</SelectItem>
            </SelectContent>
          </Select>
          <div className="min-w-[160px] max-w-[200px]">
            <MultiSelect
              options={userOptions}
              selected={assignedUserFilter}
              onChange={setAssignedUserFilter}
              placeholder="Assigned User"
            />
          </div>
          <Select value={sortBy} onValueChange={v => setSortBy(v as SortKey)}>
            <SelectTrigger className="w-[140px]">
              <ArrowUpDown className="w-3 h-3 mr-1" /><SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latest">Latest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="score_high">Score: High→Low</SelectItem>
              <SelectItem value="score_low">Score: Low→High</SelectItem>
              <SelectItem value="name_az">Name: A→Z</SelectItem>
              <SelectItem value="name_za">Name: Z→A</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch id="show-closed" checked={showClosed} onCheckedChange={setShowClosed} />
            <Label htmlFor="show-closed" className="text-xs text-muted-foreground whitespace-nowrap cursor-pointer">Show Closed</Label>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setTrashOpen(true)}>
            <Trash2 className="w-4 h-4 mr-1" /> Trash {trashedLeads.length > 0 && `(${trashedLeads.length})`}
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Lead
          </Button>
        </div>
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
                <TableHead className="text-center">Prospect Sync</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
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
                      <TableCell className="text-center" onClick={e => e.stopPropagation()}>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              {lead.prospect_sync_status === 'synced' ? (
                                <Badge className="text-xs bg-green-500/15 text-green-700 dark:text-green-400">
                                  <Link2 className="w-3 h-3 mr-1" /> Synced
                                </Badge>
                              ) : lead.prospect_sync_status === 'failed' ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-xs text-destructive"
                                  onClick={() => retryProspectSync.mutate(lead.id)}
                                  disabled={retryProspectSync.isPending}
                                >
                                  <RefreshCw className={`w-3 h-3 mr-1 ${retryProspectSync.isPending ? 'animate-spin' : ''}`} /> Retry
                                </Button>
                              ) : (
                                <Badge variant="outline" className="text-xs text-muted-foreground">Not Synced</Badge>
                              )}
                            </TooltipTrigger>
                            <TooltipContent>
                              {lead.prospect_sync_status === 'synced'
                                ? 'Linked to Sales Prospect'
                                : lead.prospect_sync_status === 'failed'
                                ? `Sync failed: ${lead.prospect_sync_error || 'Unknown error'}. Click to retry.`
                                : 'Not yet synced to Prospects'}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(lead.created_at), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" onClick={() => setViewLead(lead.id)} title="View">
                            <Eye className="w-4 h-4" />
                          </Button>
                          {canEditLead(lead) && (
                            <Button variant="ghost" size="icon" onClick={() => setEditLead(lead)} title="Edit">
                              <Pencil className="w-4 h-4" />
                            </Button>
                          )}
                          {canDeleteLead(lead) && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" title="Delete">
                                  <Trash2 className="w-4 h-4 text-destructive" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Move to trash?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    "{lead.lead_name}" will be moved to trash. You can restore it later.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => softDeleteLead.mutate(lead.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Move to Trash
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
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
      {editLead && (
        <MarketingLeadEditDialog
          open={!!editLead}
          onOpenChange={() => setEditLead(null)}
          lead={editLead}
          campaigns={campaigns}
        />
      )}
      {viewLead && (
        <MarketingLeadDetailDialog
          open={!!viewLead}
          onOpenChange={() => setViewLead(null)}
          leadId={viewLead}
        />
      )}
      <MarketingLeadTrashDialog open={trashOpen} onOpenChange={setTrashOpen} />
    </div>
  );
};

export default MarketingLeadsList;
