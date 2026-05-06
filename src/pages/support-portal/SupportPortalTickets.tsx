import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const StatusColor: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700', assigned: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-700', resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600', on_hold: 'bg-purple-100 text-purple-700',
};

const SupportPortalTickets: React.FC = () => {
  const { invoke, slug } = usePortal();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['portal-tickets', slug],
    queryFn: () => invoke('dashboard'),
  });

  const tickets = useMemo(() => {
    let list = (data?.tickets || []) as any[];
    if (statusFilter !== 'all') list = list.filter(t => t.status === statusFilter);
    if (search) list = list.filter(t => t.subject.toLowerCase().includes(search.toLowerCase()) || t.ticket_number.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [data, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Tickets</h1>
          <p className="text-sm text-muted-foreground">Track and manage your support requests.</p>
        </div>
        <Button asChild><Link to={`/support/${slug}/tickets/new`}><Plus className="h-4 w-4 mr-1" />New Ticket</Link></Button>
      </div>

      <Card className="p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search by subject or ticket #" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="assigned">Assigned</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? <div className="p-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
        : tickets.length === 0 ? <div className="p-8 text-center text-sm text-muted-foreground">No tickets found.</div>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-2">Ticket</th>
                  <th className="px-4 py-2">Subject</th>
                  <th className="px-4 py-2">Priority</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">SLA</th>
                  <th className="px-4 py-2">Updated</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => (
                  <tr key={t.id} className="border-t hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono text-xs">
                      <Link to={`/support/${slug}/tickets/${t.id}`} className="text-primary underline">{t.ticket_number}</Link>
                    </td>
                    <td className="px-4 py-2">{t.subject}</td>
                    <td className="px-4 py-2 capitalize">{t.priority}</td>
                    <td className="px-4 py-2"><Badge className={StatusColor[t.status]}>{t.status.replace('_', ' ')}</Badge></td>
                    <td className="px-4 py-2">{t.sla_breached ? <Badge variant="destructive">Breached</Badge> : <span className="text-green-600 text-xs">On Track</span>}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{formatDistanceToNow(new Date(t.updated_at), { addSuffix: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default SupportPortalTickets;
