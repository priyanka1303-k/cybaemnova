import { useNavigate } from 'react-router-dom';
import { useMyVisits } from '@/m/hooks/useTechnicianData';
import { MapPin, Clock } from 'lucide-react';

export default function MVisits() {
  const nav = useNavigate();
  const { data = [], isLoading } = useMyVisits();

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-bold">Field visits</h1>
      {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
      {!isLoading && data.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No visits today</div>}
      <ul className="space-y-2">
        {data.map((v: any) => (
          <li key={v.id} onClick={() => nav(`/m/visits/${v.id}`)}
              className="bg-background border border-border rounded-xl p-3 active:bg-muted">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold line-clamp-1">{v.visit_title || 'Visit'}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded capitalize ${
                v.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                v.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}`}>
                {v.status?.replace('_', ' ') || 'scheduled'}
              </span>
            </div>
            {v.location && <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin className="size-3"/>{v.location}</div>}
            {v.scheduled_time && <div className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="size-3"/>{new Date(v.scheduled_time).toLocaleString()}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
