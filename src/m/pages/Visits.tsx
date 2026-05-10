import { useNavigate } from 'react-router-dom';
import { useMyVisits } from '@/m/hooks/useTechnicianData';
import { MapPin, Clock, Route, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import { distanceMeters } from '@/m/lib/geofence';

export default function MVisits() {
  const nav = useNavigate();
  const { data = [], isLoading } = useMyVisits();

  const sorted = useMemo(() => {
    return [...data].sort((a: any, b: any) =>
      new Date(a.scheduled_time || a.visit_date).getTime() -
      new Date(b.scheduled_time || b.visit_date).getTime());
  }, [data]);

  const totalKm = useMemo(() => {
    let m = 0;
    for (let i = 0; i < sorted.length - 1; i++) {
      const a: any = sorted[i], b: any = sorted[i + 1];
      if (a.check_in_lat && b.check_in_lat) {
        m += distanceMeters(a.check_in_lat, a.check_in_lng, b.check_in_lat, b.check_in_lng);
      }
    }
    const directKm = sorted.reduce((s: number, v: any) => s + ((v.travel_distance_m || 0) / 1000), 0);
    return Math.max(directKm, m / 1000);
  }, [sorted]);

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Field visits</h1>
        {totalKm > 0 && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Route className="size-3.5"/>{totalKm.toFixed(1)} km route
          </span>
        )}
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
      {!isLoading && sorted.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No visits today</div>}

      <ul className="space-y-2">
        {sorted.map((v: any, i: number) => (
          <li key={v.id} onClick={() => nav(`/m/visits/${v.id}`)}
              className="bg-background border border-border rounded-xl p-3 active:bg-muted">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold line-clamp-1">
                <span className="text-muted-foreground mr-1">#{i + 1}</span>{v.visit_title || 'Visit'}
              </span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded capitalize ${
                v.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                v.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}`}>
                {v.status?.replace('_', ' ') || 'scheduled'}
              </span>
            </div>
            {v.location && <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin className="size-3"/>{v.location}</div>}
            {v.scheduled_time && <div className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="size-3"/>{new Date(v.scheduled_time).toLocaleString()}</div>}
            <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
              {v.travel_distance_m != null && <span className="flex items-center gap-1"><Route className="size-3"/>{(v.travel_distance_m / 1000).toFixed(1)} km</span>}
              {v.check_in_within_geofence === true && <span className="flex items-center gap-1 text-emerald-600"><ShieldCheck className="size-3"/>on-site</span>}
              {v.check_in_within_geofence === false && <span className="flex items-center gap-1 text-amber-600"><ShieldAlert className="size-3"/>off-site</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
