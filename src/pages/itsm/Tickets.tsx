import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTicketCategories } from '@/hooks/useTicketCategories';
import {
  useTickets, useUpdateTicket, useDeleteTickets, TICKET_STATUSES, TICKET_PRIORITIES,
  STATUS_LABEL, PRIORITY_LABEL, STATUS_COLORS, PRIORITY_COLORS,
  TicketStatus, TicketPriority, Ticket,
} from '@/hooks/useItsmTickets';
import { useItsmRole } from '@/hooks/useItsmRole';
import CreateTicketDialog from '@/components/itsm/CreateTicketDialog';
import { Plus, Search, Ticket as TicketIcon, AlertTriangle, Clock, Filter, CheckSquare, Loader2, Trash2, Building2, UserCheck, Layers } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useUsers } from '@/hooks/useUsers';
import ItsmViewToggle from '@/components/itsm/ItsmViewToggle';

const Tickets: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { users = [] } = useUsers();
  const userMap = useMemo(() => new Map(users.map(u => [u.id, u.full_name || u.email])), [users]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [assignedToFilter, setAssignedToFilter] = useState<string>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, priorityFilter, categoryFilter, assignedToFilter, companyFilter]);

  const { categories = [] } = useTicketCategories();

  const { data: clients = [] } = useQuery({
    queryKey: ['itsm-clients-filter'],
    queryFn: async () => {
      const { data } = await supabase
        .from('clients')
        .select('id, business_name')
        .order('business_name');
      return (data || []) as { id: string; business_name: string }[];
    },
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [view, setView] = useState<'list' | 'kanban'>('list');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [targetBulkStatus, setTargetBulkStatus] = useState<TicketStatus | ''>('');
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const { isSuperAdmin, isItManager, isTeamLead, isSystemAdmin } = useItsmRole();
  const isAdmin = isSuperAdmin || isItManager || isTeamLead || isSystemAdmin;

  const { data: tickets = [], isLoading } = useTickets({
    status: statusFilter === 'all' ? undefined : [statusFilter],
    priority: priorityFilter === 'all' ? undefined : [priorityFilter],
    categoryId: categoryFilter === 'all' ? undefined : categoryFilter,
    assignedTo: assignedToFilter === 'all' ? undefined : assignedToFilter,
    clientId: companyFilter === 'all' ? undefined : companyFilter,
    search: search || undefined,
  });

  const update = useUpdateTicket();
  const deleteTickets = useDeleteTickets();

  const handleBulkStatusApply = async () => {
    if (!targetBulkStatus || selectedIds.size === 0) return;
    setIsBulkUpdating(true);
    let successCount = 0;
    try {
      for (const ticketId of Array.from(selectedIds)) {
        await update.mutateAsync({ id: ticketId, status: targetBulkStatus });
        successCount++;
      }
      toast({
        title: 'Bulk Status Updated',
        description: `Successfully updated ${successCount} ticket(s) to "${STATUS_LABEL[targetBulkStatus]}".`,
      });
      setSelectedIds(new Set());
      setTargetBulkStatus('');
    } catch (err: any) {
      toast({
        title: 'Bulk Update Failed',
        description: err.message || 'Error updating some ticket statuses.',
        variant: 'destructive',
      });
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkDeleting(true);
    try {
      await deleteTickets.mutateAsync(Array.from(selectedIds));
      setSelectedIds(new Set());
    } finally {
      setIsBulkDeleting(false);
      setDeleteConfirmOpen(false);
    }
  };

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => ['open', 'assigned', 'in_progress'].includes(t.status)).length,
    breached: tickets.filter(t => t.sla_breached || t.response_breached).length,
    critical: tickets.filter(t => t.priority === 'critical' && t.status !== 'closed' && t.status !== 'resolved').length,
  }), [tickets]);

  const sortedTickets = useMemo(() => {
    const statusWeight: Record<TicketStatus, number> = {
      open: 1,
      assigned: 2,
      in_progress: 3,
      waiting_customer: 4,
      on_hold: 5,
      resolved: 6,
      closed: 7,
    };

    return [...tickets].sort((a, b) => {
      const isAClosed = a.status === 'resolved' || a.status === 'closed';
      const isBClosed = b.status === 'resolved' || b.status === 'closed';

      if (!isAClosed && isBClosed) return -1;
      if (isAClosed && !isBClosed) return 1;

      const weightDiff = (statusWeight[a.status] || 99) - (statusWeight[b.status] || 99);
      if (weightDiff !== 0) return weightDiff;

      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [tickets]);

  const totalPages = Math.ceil(sortedTickets.length / pageSize) || 1;

  const paginatedTickets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedTickets.slice(start, start + pageSize);
  }, [sortedTickets, currentPage, pageSize]);

  const grouped = useMemo(() => {
    const map: Record<TicketStatus, Ticket[]> = {
      open: [], assigned: [], in_progress: [], waiting_customer: [], on_hold: [], resolved: [], closed: [],
    };
    tickets.forEach((t) => { (map[t.status] ||= []).push(t); });
    return map;
  }, [tickets]);

  const onDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('ticketId', id);
  };
  const onDrop = (e: React.DragEvent, status: TicketStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('ticketId');
    if (id) update.mutate({ id, status });
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-4 border-b border-border pb-4 flex-wrap">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Tickets</h1>
            <p className="text-[13px] text-muted-foreground">ITSM ticket queue · list & kanban views</p>
          </div>
          <div className="flex items-center gap-3">
            <ItsmViewToggle />
            <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4 mr-2" />New Ticket</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total" value={stats.total} icon={<TicketIcon className="h-4 w-4" />} />
          <StatCard label="Open / Active" value={stats.open} icon={<Clock className="h-4 w-4 text-blue-500" />} />
          <StatCard label="SLA Breached" value={stats.breached} icon={<AlertTriangle className="h-4 w-4 text-destructive" />} className={stats.breached > 0 ? 'border-destructive' : ''} />
          <StatCard label="Critical" value={stats.critical} icon={<AlertTriangle className="h-4 w-4 text-red-500" />} className={stats.critical > 0 ? 'border-red-500' : ''} />
        </div>

        {/* Filters */}
        <Card className="p-3 flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search by subject or ticket #" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <SelectTrigger className="w-[180px]"><Filter className="h-3.5 w-3.5 mr-2" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {TICKET_STATUSES.map(s => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as any)}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Priorities" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              {TICKET_PRIORITIES.map(p => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px]">
              <Layers className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={assignedToFilter} onValueChange={setAssignedToFilter}>
            <SelectTrigger className="w-[160px]">
              <UserCheck className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Assigned to" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Assignees</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
              {users.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={companyFilter} onValueChange={setCompanyFilter}>
            <SelectTrigger className="w-[180px]">
              <Building2 className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Company Name" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Companies</SelectItem>
              {clients.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Card>

        {/* View toggle */}
        <Tabs value={view} onValueChange={(v) => setView(v as any)}>
          <TabsList>
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="kanban">Kanban</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="mt-4 space-y-3">
            {/* Bulk Selection Bar */}
            {selectedIds.size > 0 && (
              <Card className="p-3 bg-muted/60 border-primary/30 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <CheckSquare className="h-4 w-4 text-primary" />
                  <span>{selectedIds.size} ticket(s) selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={targetBulkStatus} onValueChange={(v) => setTargetBulkStatus(v as TicketStatus)}>
                    <SelectTrigger className="w-[180px] h-8 text-xs bg-background">
                      <SelectValue placeholder="Change Status to…" />
                    </SelectTrigger>
                    <SelectContent>
                      {TICKET_STATUSES.map(s => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    disabled={!targetBulkStatus || isBulkUpdating}
                    onClick={handleBulkStatusApply}
                  >
                    {isBulkUpdating ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : null}
                    Apply Status
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-8 text-xs"
                      disabled={isBulkDeleting}
                      onClick={() => setDeleteConfirmOpen(true)}
                    >
                      {isBulkDeleting ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Trash2 className="h-3.5 w-3.5 mr-1" />}
                      Delete ({selectedIds.size})
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Clear Selection
                  </Button>
                </div>
              </Card>
            )}

            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={paginatedTickets.length > 0 && paginatedTickets.every(t => selectedIds.has(t.id))}
                        onCheckedChange={(checked) => {
                          const next = new Set(selectedIds);
                          if (checked) {
                            paginatedTickets.forEach(t => next.add(t.id));
                          } else {
                            paginatedTickets.forEach(t => next.delete(t.id));
                          }
                          setSelectedIds(next);
                        }}
                      />
                    </TableHead>
                    <TableHead>Ticket #</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Engineer</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading…</TableCell></TableRow>
                  ) : sortedTickets.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground">No tickets found</TableCell></TableRow>
                  ) : paginatedTickets.map((t) => (
                    <TableRow key={t.id} className={`cursor-pointer hover:bg-muted/50 ${selectedIds.has(t.id) ? 'bg-muted/40' : ''}`} onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}>
                      <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedIds.has(t.id)}
                          onCheckedChange={(checked) => {
                            const next = new Set(selectedIds);
                            if (checked) next.add(t.id);
                            else next.delete(t.id);
                            setSelectedIds(next);
                          }}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs">{t.ticket_number}</TableCell>
                      <TableCell className="font-medium">{t.subject}</TableCell>
                      <TableCell className="text-sm">{t.client?.business_name || '—'}</TableCell>
                      <TableCell><Badge variant="outline" className={PRIORITY_COLORS[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={STATUS_COLORS[t.status]}>{STATUS_LABEL[t.status]}</Badge></TableCell>
                      <TableCell className="text-sm">
                        {t.assigned_to ? (
                          <span className="font-medium text-foreground">{userMap.get(t.assigned_to) || t.assignee?.full_name || 'Assigned'}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(t.created_at), { addSuffix: true })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            {/* Pagination Controls */}
            {!isLoading && sortedTickets.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground pt-1">
                <div className="flex items-center gap-2">
                  <span>
                    Showing {Math.min((currentPage - 1) * pageSize + 1, sortedTickets.length)}–
                    {Math.min(currentPage * pageSize, sortedTickets.length)} of {sortedTickets.length} tickets
                  </span>
                  <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}>
                    <SelectTrigger className="h-7 w-[70px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                  <span>per page</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  >
                    Previous
                  </Button>
                  <span className="px-2 font-medium text-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="kanban" className="mt-4">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 overflow-x-auto">
              {TICKET_STATUSES.map((status) => (
                <div
                  key={status}
                  className="bg-muted/30 rounded-lg p-2 min-h-[400px]"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => onDrop(e, status)}
                >
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-xs font-semibold">{STATUS_LABEL[status]}</span>
                    <Badge variant="secondary" className="h-5 text-[10px]">{grouped[status].length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {grouped[status].map((t) => (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => onDragStart(e, t.id)}
                        onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}
                        className="bg-background rounded-md border p-2 text-xs cursor-pointer hover:shadow-sm hover:border-primary/40 transition-all space-y-1.5"
                      >
                        <div className="font-mono text-[10px] text-muted-foreground">{t.ticket_number}</div>
                        <div className="font-medium line-clamp-2 text-[12px]">{t.subject}</div>
                        <div className="flex items-center justify-between gap-1">
                          <Badge variant="outline" className={`${PRIORITY_COLORS[t.priority]} text-[10px] h-5`}>{PRIORITY_LABEL[t.priority]}</Badge>
                          {(t.sla_breached || t.response_breached) && <AlertTriangle className="h-3 w-3 text-destructive" />}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <CreateTicketDialog open={createOpen} onOpenChange={setCreateOpen} />

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedIds.size} ticket(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              This action is permanent and cannot be undone. All comments, attachments, and assignee records associated with the selected ticket(s) will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isBulkDeleting}
              onClick={handleBulkDelete}
            >
              {isBulkDeleting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
};

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; className?: string }> = ({ label, value, icon, className = '' }) => (
  <Card className={`p-4 rounded-md ${className}`}>
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground uppercase tracking-wide">{label}</span>
      <span className="text-muted-foreground">{icon}</span>
    </div>
    <div className="text-xl font-semibold mt-1 tabular-nums">{value}</div>
  </Card>
);

export default Tickets;
