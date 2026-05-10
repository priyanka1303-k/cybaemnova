import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { useMyTickets, useMyVisits, usePendingApprovals } from '@/m/hooks/useTechnicianData';
import { AlertTriangle, Clock, CheckCircle2, MapPin, Inbox } from 'lucide-react';

export default function MDashboard() {
  const nav = useNavigate();
  const { data: tickets = [] } = useMyTickets();
  const { data: visits = [] } = useMyVisits();
  const { data: approvals = [] } = usePendingApprovals();

  const open = tickets.filter((t: any) => !['resolved', 'closed'].includes(t.status)).length;
  const breached = tickets.filter((t: any) => t.sla_breached).length;
  const critical = tickets.filter((t: any) => t.priority === 'critical').length;

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-bold">My Day</h1>

      <div className="grid grid-cols-2 gap-3">
        <Stat icon={Inbox} label="Open" value={open} color="indigo" onClick={() => nav('/m/tickets')}/>
        <Stat icon={AlertTriangle} label="SLA breach" value={breached} color="red" onClick={() => nav('/m/tickets?filter=breach')}/>
        <Stat icon={Clock} label="Critical" value={critical} color="amber" onClick={() => nav('/m/tickets?filter=critical')}/>
        <Stat icon={MapPin} label="Today's visits" value={visits.length} color="emerald" onClick={() => nav('/m/visits')}/>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Pending approvals</h2>
          <button className="text-xs text-primary" onClick={() => nav('/m/approvals')}>View all</button>
        </div>
        {approvals.length === 0 ? (
          <div className="text-sm text-muted-foreground flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-500"/> All clear
          </div>
        ) : (
          <ul className="space-y-2">
            {approvals.slice(0, 3).map((a: any) => (
              <li key={a.id} onClick={() => nav('/m/approvals')} className="border border-border rounded-lg p-3 active:bg-muted">
                <div className="text-sm font-medium">{a.title}</div>
                <div className="text-xs text-muted-foreground">{a.request_type} · {new Date(a.created_at).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Latest assigned</h2>
          <button className="text-xs text-primary" onClick={() => nav('/m/tickets')}>All tickets</button>
        </div>
        {tickets.length === 0 ? (
          <div className="text-sm text-muted-foreground">No tickets assigned</div>
        ) : (
          <ul className="space-y-2">
            {tickets.slice(0, 5).map((t: any) => (
              <li key={t.id} onClick={() => nav(`/m/tickets/${t.id}`)} className="border border-border rounded-lg p-3 active:bg-muted">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">{t.ticket_number}</span>
                  <PriorityDot p={t.priority}/>
                  <span className="text-sm font-medium line-clamp-1 flex-1">{t.subject}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-1 capitalize">{t.status?.replace('_', ' ')}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

const colorMap: Record<string, string> = {
  indigo: 'bg-indigo-50 text-indigo-700',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
};

const Stat = ({ icon: Icon, label, value, color, onClick }: any) => (
  <button onClick={onClick} className={`text-left rounded-xl p-3 ${colorMap[color]} active:opacity-80`}>
    <Icon className="size-5 mb-1"/>
    <div className="text-2xl font-bold leading-tight">{value}</div>
    <div className="text-[11px] opacity-80">{label}</div>
  </button>
);

const PriorityDot = ({ p }: { p: string }) => {
  const c = p === 'critical' ? 'bg-red-500' : p === 'high' ? 'bg-amber-500' : p === 'medium' ? 'bg-blue-500' : 'bg-slate-400';
  return <span className={`inline-block size-2 rounded-full ${c}`}/>;
};
