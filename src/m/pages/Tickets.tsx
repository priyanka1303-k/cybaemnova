import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMyTickets } from '@/m/hooks/useTechnicianData';
import { Input } from '@/components/ui/input';
import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MTickets() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const filter = params.get('filter');
  const { data = [], isLoading } = useMyTickets();
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    let rows = data as any[];
    if (filter === 'breach') rows = rows.filter((t) => t.sla_breached);
    if (filter === 'critical') rows = rows.filter((t) => t.priority === 'critical');
    if (q) rows = rows.filter((t) => `${t.ticket_number} ${t.subject}`.toLowerCase().includes(q.toLowerCase()));
    return rows;
  }, [data, filter, q]);

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Tickets</h1>
        <Button size="sm" onClick={() => nav('/m/tickets/new')}><Plus className="size-4 mr-1"/>New</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"/>
        <Input className="pl-9" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)}/>
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
      {!isLoading && filtered.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No tickets</div>}

      <ul className="space-y-2">
        {filtered.map((t: any) => (
          <li key={t.id} onClick={() => nav(`/m/tickets/${t.id}`)}
              className="bg-background border border-border rounded-xl p-3 active:bg-muted">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">{t.ticket_number}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium capitalize ${badge(t.priority)}`}>{t.priority}</span>
              {t.sla_breached && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700">SLA</span>}
            </div>
            <div className="text-sm font-medium mt-1 line-clamp-2">{t.subject}</div>
            <div className="text-[11px] text-muted-foreground mt-1 capitalize">{t.status?.replace('_', ' ')} · {new Date(t.updated_at).toLocaleDateString()}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const badge = (p: string) => p === 'critical' ? 'bg-red-100 text-red-700' : p === 'high' ? 'bg-amber-100 text-amber-700' : p === 'medium' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700';
