import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useTickets, useUpdateTicket, TICKET_STATUSES, TICKET_PRIORITIES,
  STATUS_LABEL, PRIORITY_LABEL, STATUS_COLORS, PRIORITY_COLORS,
  TicketStatus, TicketPriority, Ticket,
} from '@/hooks/useItsmTickets';
import CreateTicketDialog from '@/components/itsm/CreateTicketDialog';
import { Plus, Search, Ticket as TicketIcon, AlertTriangle, Clock, Filter } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const Tickets: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'all'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [view, setView] = useState<'list' | 'kanban'>('list');

  const { data: tickets = [], isLoading } = useTickets({
    status: statusFilter === 'all' ? undefined : [statusFilter],
    priority: priorityFilter === 'all' ? undefined : [priorityFilter],
    search: search || undefined,
  });

  const update = useUpdateTicket();

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => ['open', 'assigned', 'in_progress'].includes(t.status)).length,
    breached: tickets.filter(t => t.sla_breached || t.response_breached).length,
    critical: tickets.filter(t => t.priority === 'critical' && t.status !== 'closed' && t.status !== 'resolved').length,
  }), [tickets]);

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
          <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4 mr-2" />New Ticket</Button>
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
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              {TICKET_PRIORITIES.map(p => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}
            </SelectContent>
          </Select>
        </Card>

        {/* View toggle */}
        <Tabs value={view} onValueChange={(v) => setView(v as any)}>
          <TabsList>
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="kanban">Kanban</TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="mt-4">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket #</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>SLA</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading…</TableCell></TableRow>
                  ) : tickets.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">No tickets found</TableCell></TableRow>
                  ) : tickets.map((t) => (
                    <TableRow key={t.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}>
                      <TableCell className="font-mono text-xs">{t.ticket_number}</TableCell>
                      <TableCell className="font-medium">{t.subject}</TableCell>
                      <TableCell className="text-sm">{t.client?.business_name || '—'}</TableCell>
                      <TableCell><Badge variant="outline" className={PRIORITY_COLORS[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={STATUS_COLORS[t.status]}>{STATUS_LABEL[t.status]}</Badge></TableCell>
                      <TableCell>
                        {t.sla_breached || t.response_breached ? (
                          <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />Breached</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">{t.sla_hours}h</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(t.created_at), { addSuffix: true })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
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
