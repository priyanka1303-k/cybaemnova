import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Plus, Search, Pencil, Trash2, Eye, MoreHorizontal,
  Play, Pause, Copy, Archive, CalendarClock, CheckCircle2, Loader2,
} from 'lucide-react';
import { useMarketingCampaigns, CAMPAIGN_CHANNELS, CAMPAIGN_STATUS_OPTIONS, MarketingCampaign } from '@/hooks/useMarketingCampaigns';
import { format } from 'date-fns';
import CampaignFormDialog from './CampaignFormDialog';
import CampaignDetailDialog from './CampaignDetailDialog';
import ScheduleCampaignDialog from './ScheduleCampaignDialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';


const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-green-500/15 text-green-700 dark:text-green-400',
  paused: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  completed: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  cancelled: 'bg-red-500/15 text-red-700 dark:text-red-400',
};

const CampaignList: React.FC = () => {
  const {
    campaigns, isLoading, deleteCampaign,
    setCampaignStatus, duplicateCampaign,
  } = useMarketingCampaigns();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editCampaign, setEditCampaign] = useState<MarketingCampaign | null>(null);
  const [viewCampaign, setViewCampaign] = useState<MarketingCampaign | null>(null);
  const [scheduleCampaign, setScheduleCampaign] = useState<MarketingCampaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MarketingCampaign | null>(null);


  const filtered = campaigns.filter(c => {
    if (search && !c.campaign_name.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (channelFilter !== 'all' && c.channel !== channelFilter) return false;
    return true;
  });

  const getChannelLabel = (val: string) => CAMPAIGN_CHANNELS.find(c => c.value === val)?.label || val;

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 items-center flex-1 min-w-0">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search campaigns..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {CAMPAIGN_STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={channelFilter} onValueChange={setChannelFilter}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Channel" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Channels</SelectItem>
              {CAMPAIGN_CHANNELS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Campaign
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead className="text-right">Spent</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">CPL</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                    No campaigns found. Create your first campaign to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map(c => (
                  <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setViewCampaign(c)}>
                    <TableCell className="font-medium">{c.campaign_name}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{getChannelLabel(c.channel)}</Badge></TableCell>
                    <TableCell><Badge className={`text-xs ${statusColors[c.status]}`}>{c.status}</Badge></TableCell>
                    <TableCell className="text-right">₹{Number(c.budget).toLocaleString()}</TableCell>
                    <TableCell className="text-right">₹{Number(c.spent).toLocaleString()}</TableCell>
                    <TableCell className="text-right">{c.leads_generated}</TableCell>
                    <TableCell className="text-right">₹{Number(c.cost_per_lead).toLocaleString()}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.start_date ? format(new Date(c.start_date), 'dd MMM') : '—'}
                      {c.end_date ? ` - ${format(new Date(c.end_date), 'dd MMM')}` : ''}
                    </TableCell>
                    <TableCell className="text-sm">{(c as any).owner?.full_name || '—'}</TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex gap-1 justify-end items-center">
                        <Button variant="ghost" size="icon" onClick={() => setViewCampaign(c)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setEditCampaign(c)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {c.status !== 'active' && (
                              <DropdownMenuItem onClick={() => setCampaignStatus.mutate({ id: c.id, status: 'active' })}>
                                <Play className="w-4 h-4 mr-2" /> {c.status === 'paused' ? 'Resume' : 'Activate'}
                              </DropdownMenuItem>
                            )}
                            {c.status === 'active' && (
                              <DropdownMenuItem onClick={() => setCampaignStatus.mutate({ id: c.id, status: 'paused' })}>
                                <Pause className="w-4 h-4 mr-2" /> Pause
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => setScheduleCampaign(c)}>
                              <CalendarClock className="w-4 h-4 mr-2" /> Schedule
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => duplicateCampaign.mutate(c)}>
                              <Copy className="w-4 h-4 mr-2" /> Duplicate / Clone
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setCampaignStatus.mutate({ id: c.id, status: 'completed' })}>
                              <CheckCircle2 className="w-4 h-4 mr-2" /> Mark Completed
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setCampaignStatus.mutate({ id: c.id, status: 'cancelled' })}>
                              <Archive className="w-4 h-4 mr-2" /> Archive
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleteTarget(c)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>

                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <CampaignFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      {editCampaign && (
        <CampaignFormDialog open={!!editCampaign} onOpenChange={() => setEditCampaign(null)} campaign={editCampaign} />
      )}
      {viewCampaign && (
        <CampaignDetailDialog open={!!viewCampaign} onOpenChange={() => setViewCampaign(null)} campaign={viewCampaign} />
      )}
      {scheduleCampaign && (
        <ScheduleCampaignDialog
          open={!!scheduleCampaign}
          onOpenChange={() => setScheduleCampaign(null)}
          campaign={scheduleCampaign}
        />
      )}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete campaign?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deleteTarget?.campaign_name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTarget) deleteCampaign.mutate(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CampaignList;

