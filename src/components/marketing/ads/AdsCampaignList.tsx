import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Plus, Search, Filter, Download, Upload, MoreVertical, Copy, Pause, Play,
  Archive, Trash2, Eye, Columns3, ArrowUpDown, Loader2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAdCampaigns } from './useAdsData';
import { AdPlatform, platformLabel } from './types';
import { cn } from '@/lib/utils';

const STATUS_TONES: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300',
  paused: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  archived: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900/30 dark:text-zinc-300',
  ended: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900/30 dark:text-zinc-300',
  pending_review: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const fmtMoney = (n: number | null) =>
  n == null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(n));

const AdsCampaignList: React.FC<{ platform: AdPlatform }> = ({ platform }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: campaigns = [], isLoading } = useAdCampaigns(platform);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const filtered = useMemo(() => {
    return (campaigns as any[]).filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [campaigns, search, statusFilter]);

  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const updateStatus = useMutation({
    mutationFn: async ({ ids, status }: { ids: string[]; status: string }) => {
      const { error } = await supabase.from('ad_campaigns').update({ status: status as any }).in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ad_campaigns'] });
      toast.success('Campaigns updated');
      setSelected(new Set());
    },
    onError: (e: any) => toast.error(e.message),
  });

  const archiveCampaigns = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('ad_campaigns').update({ archived_at: new Date().toISOString(), status: 'archived' }).in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ad_campaigns'] });
      toast.success('Archived');
      setSelected(new Set());
    },
    onError: (e: any) => toast.error(e.message),
  });

  const duplicate = useMutation({
    mutationFn: async (id: string) => {
      const original = (campaigns as any[]).find((c) => c.id === id);
      if (!original) throw new Error('Not found');
      const { id: _id, created_at, updated_at, external_campaign_id, ...rest } = original;
      const { error } = await supabase.from('ad_campaigns').insert({ ...rest, name: `${rest.name} (Copy)`, status: 'draft' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ad_campaigns'] });
      toast.success('Campaign duplicated');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const exportCsv = () => {
    const rows = [['Name', 'Type', 'Status', 'Daily Budget', 'Monthly Budget', 'Start', 'End', 'Created']];
    filtered.forEach((c: any) => {
      rows.push([
        c.name, c.campaign_type, c.status, c.daily_budget || '', c.monthly_budget || '',
        c.start_date || '', c.end_date || '', c.created_at,
      ]);
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${platform}-campaigns.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggle = (id: string) => {
    setSelected((prev) => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const toggleAll = () => {
    if (selected.size === paged.length) setSelected(new Set());
    else setSelected(new Set(paged.map((r) => r.id)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{platformLabel(platform)} Campaigns</h1>
          <p className="text-sm text-muted-foreground">Search, filter, bulk-edit, and manage every campaign.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}><Download className="w-4 h-4 mr-2" /> Export</Button>
          <Button variant="outline" size="sm" disabled><Upload className="w-4 h-4 mr-2" /> Import</Button>
          <Button size="sm" onClick={() => navigate(`/marketing/ads/${platform}/campaigns/new`)}>
            <Plus className="w-4 h-4 mr-2" /> New
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <Card className="p-3 rounded-xl border border-border/60">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search campaigns..." className="pl-9 h-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
              <SelectItem value="ended">Ended</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" disabled><Filter className="w-4 h-4 mr-2" /> Advanced</Button>
          <Button variant="outline" size="sm" disabled><Columns3 className="w-4 h-4 mr-2" /> Columns</Button>
          {selected.size > 0 && (
            <>
              <div className="w-px h-6 bg-border mx-1" />
              <span className="text-xs text-muted-foreground">{selected.size} selected</span>
              <Button variant="outline" size="sm" onClick={() => updateStatus.mutate({ ids: Array.from(selected), status: 'paused' })}>
                <Pause className="w-4 h-4 mr-1" /> Pause
              </Button>
              <Button variant="outline" size="sm" onClick={() => updateStatus.mutate({ ids: Array.from(selected), status: 'active' })}>
                <Play className="w-4 h-4 mr-1" /> Resume
              </Button>
              <Button variant="outline" size="sm" onClick={() => archiveCampaigns.mutate(Array.from(selected))}>
                <Archive className="w-4 h-4 mr-1" /> Archive
              </Button>
            </>
          )}
        </div>
      </Card>

      {/* Table */}
      <Card className="rounded-xl border border-border/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border/60">
              <tr className="text-left text-xs uppercase text-muted-foreground">
                <th className="p-3 w-8">
                  <Checkbox checked={selected.size > 0 && selected.size === paged.length} onCheckedChange={toggleAll} />
                </th>
                <th className="p-3 font-semibold">Campaign</th>
                <th className="p-3 font-semibold">Type</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold text-right">Budget</th>
                <th className="p-3 font-semibold text-right">Spend</th>
                <th className="p-3 font-semibold text-right">Clicks</th>
                <th className="p-3 font-semibold text-right">Impr.</th>
                <th className="p-3 font-semibold text-right">CTR</th>
                <th className="p-3 font-semibold text-right">Conv.</th>
                <th className="p-3 font-semibold text-right">Revenue</th>
                <th className="p-3 font-semibold text-right">ROAS</th>
                <th className="p-3 font-semibold">Created</th>
                <th className="p-3 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={14} className="p-8 text-center">
                  <Loader2 className="w-5 h-5 mx-auto animate-spin text-muted-foreground" />
                </td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan={14} className="p-10 text-center text-muted-foreground">
                  No campaigns match your filters.
                </td></tr>
              ) : (
                paged.map((c: any) => (
                  <tr
                    key={c.id}
                    className={cn('border-b border-border/60 hover:bg-muted/30 cursor-pointer transition-colors', selected.has(c.id) && 'bg-muted/40')}
                    onClick={() => navigate(`/marketing/ads/${platform}/campaigns/${c.id}`)}
                  >
                    <td className="p-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.has(c.id)} onCheckedChange={() => toggle(c.id)} />
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-foreground truncate max-w-[220px]">{c.name}</div>
                      {c.objective && <div className="text-[11px] text-muted-foreground truncate">{c.objective}</div>}
                    </td>
                    <td className="p-3 text-muted-foreground capitalize">{c.campaign_type?.replace(/_/g, ' ')}</td>
                    <td className="p-3">
                      <Badge className={cn('font-normal capitalize', STATUS_TONES[c.status] || 'bg-slate-100 text-slate-700')} variant="outline">
                        {c.status?.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="p-3 text-right tabular-nums">{fmtMoney(c.daily_budget)}</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-3" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/marketing/ads/${platform}/campaigns/${c.id}`)}>
                            <Eye className="w-4 h-4 mr-2" /> Open
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => duplicate.mutate(c.id)}>
                            <Copy className="w-4 h-4 mr-2" /> Duplicate
                          </DropdownMenuItem>
                          {c.status === 'active' ? (
                            <DropdownMenuItem onClick={() => updateStatus.mutate({ ids: [c.id], status: 'paused' })}>
                              <Pause className="w-4 h-4 mr-2" /> Pause
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => updateStatus.mutate({ ids: [c.id], status: 'active' })}>
                              <Play className="w-4 h-4 mr-2" /> Activate
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => archiveCampaigns.mutate([c.id])}>
                            <Archive className="w-4 h-4 mr-2" /> Archive
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between p-3 border-t border-border/60 text-xs text-muted-foreground">
          <span>Showing {paged.length} of {filtered.length} campaigns</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Prev</Button>
            <span>Page {page + 1} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdsCampaignList;
