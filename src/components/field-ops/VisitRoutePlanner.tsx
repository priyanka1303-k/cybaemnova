import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  MapPin, Route, Navigation, Clock, Fuel, ArrowDown, Users, Compass, Zap, Gauge,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { format, isToday, isTomorrow, addDays, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

// Haversine distance in km
function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Nearest-neighbor TSP from an origin
function optimizeRoute(
  origin: { lat: number; lng: number },
  stops: Array<FieldServiceVisit & { lat: number; lng: number }>,
) {
  const remaining = [...stops];
  const ordered: typeof stops = [];
  let cursor = origin;
  let totalKm = 0;
  while (remaining.length) {
    let bestIdx = 0;
    let bestDist = Infinity;
    remaining.forEach((s, i) => {
      const d = haversine(cursor, { lat: s.lat, lng: s.lng });
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    });
    const next = remaining.splice(bestIdx, 1)[0];
    totalKm += bestDist;
    cursor = { lat: next.lat, lng: next.lng };
    ordered.push(next);
  }
  return { ordered, totalKm };
}

type DayFilter = 'today' | 'tomorrow' | 'd2' | 'd3';

const VisitRoutePlanner: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [dayFilter, setDayFilter] = useState<DayFilter>('today');
  const [selectedEngineer, setSelectedEngineer] = useState<string>('all');

  const targetDate = useMemo(() => {
    const today = new Date();
    if (dayFilter === 'today') return today;
    if (dayFilter === 'tomorrow') return addDays(today, 1);
    if (dayFilter === 'd2') return addDays(today, 2);
    return addDays(today, 3);
  }, [dayFilter]);

  // Group geocoded visits by engineer for selected day
  const routes = useMemo(() => {
    const dayVisits = visits.filter(v =>
      v.visit_date && isSameDay(new Date(v.visit_date), targetDate)
    );

    const byEngineer = new Map<string, FieldServiceVisit[]>();
    dayVisits.forEach(v => {
      const id = v.assigned_user_id || 'unassigned';
      if (!byEngineer.has(id)) byEngineer.set(id, []);
      byEngineer.get(id)!.push(v);
    });

    const result: Array<{
      engineerId: string;
      engineerName: string;
      visits: FieldServiceVisit[];
      ordered: Array<FieldServiceVisit & { lat: number; lng: number; legKm: number }>;
      totalKm: number;
      geocoded: number;
      ungeocoded: FieldServiceVisit[];
    }> = [];

    byEngineer.forEach((vs, id) => {
      const geocoded = vs
        .filter(v => v.check_in_lat != null && v.check_in_lng != null)
        .map(v => ({ ...v, lat: v.check_in_lat as number, lng: v.check_in_lng as number }));
      const ungeocoded = vs.filter(v => v.check_in_lat == null || v.check_in_lng == null);

      // Use first geocoded as origin
      const origin = geocoded[0] ? { lat: geocoded[0].lat, lng: geocoded[0].lng } : null;
      let ordered: Array<FieldServiceVisit & { lat: number; lng: number; legKm: number }> = [];
      let totalKm = 0;
      if (origin && geocoded.length > 1) {
        const r = optimizeRoute(origin, geocoded.slice(1));
        let cursor = origin;
        ordered = [{ ...geocoded[0], legKm: 0 }];
        r.ordered.forEach(s => {
          const leg = haversine(cursor, { lat: s.lat, lng: s.lng });
          ordered.push({ ...s, legKm: leg });
          cursor = { lat: s.lat, lng: s.lng };
        });
        totalKm = r.totalKm;
      } else if (origin) {
        ordered = [{ ...geocoded[0], legKm: 0 }];
      }

      result.push({
        engineerId: id,
        engineerName: vs[0].engineer_name || 'Unassigned',
        visits: vs,
        ordered,
        totalKm,
        geocoded: geocoded.length,
        ungeocoded,
      });
    });

    return result.sort((a, b) => b.visits.length - a.visits.length);
  }, [visits, targetDate]);

  const filteredRoutes = useMemo(() => {
    if (selectedEngineer === 'all') return routes;
    return routes.filter(r => r.engineerId === selectedEngineer);
  }, [routes, selectedEngineer]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalStops = routes.reduce((s, r) => s + r.visits.length, 0);
    const totalKm = routes.reduce((s, r) => s + r.totalKm, 0);
    const totalEngineers = routes.length;
    const avgStops = totalEngineers ? totalStops / totalEngineers : 0;
    // Estimated fuel @ 6 km/L * Rs 100 = Rs 16.7/km, rounded
    const estFuel = Math.round(totalKm * 16.7);
    // Estimated drive time @ 30 km/h avg urban
    const driveMinutes = Math.round((totalKm / 30) * 60);
    return { totalStops, totalKm, totalEngineers, avgStops, estFuel, driveMinutes };
  }, [routes]);

  const dayLabel = useMemo(() => {
    if (isToday(targetDate)) return 'Today';
    if (isTomorrow(targetDate)) return 'Tomorrow';
    return format(targetDate, 'EEE, MMM d');
  }, [targetDate]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Select value={dayFilter} onValueChange={(v) => setDayFilter(v as DayFilter)}>
            <SelectTrigger className="h-8 w-[140px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="tomorrow">Tomorrow</SelectItem>
              <SelectItem value="d2">+2 days</SelectItem>
              <SelectItem value="d3">+3 days</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedEngineer} onValueChange={setSelectedEngineer}>
            <SelectTrigger className="h-8 w-[200px] text-xs">
              <SelectValue placeholder="All engineers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All engineers</SelectItem>
              {routes.map(r => (
                <SelectItem key={r.engineerId} value={r.engineerId}>
                  {r.engineerName} ({r.visits.length})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Badge variant="outline" className="gap-1 text-[10px]">
          <Compass className="h-3 w-3" /> Nearest-neighbor optimization
        </Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <Card>
          <CardContent className="p-3">
            <Users className="h-3.5 w-3.5 text-primary" />
            <div className="mt-1 text-xl font-bold">{stats.totalEngineers}</div>
            <div className="text-[10px] text-muted-foreground">Engineers</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            <div className="mt-1 text-xl font-bold">{stats.totalStops}</div>
            <div className="text-[10px] text-muted-foreground">Stops {dayLabel.toLowerCase()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <Route className="h-3.5 w-3.5 text-violet-600" />
            <div className="mt-1 text-xl font-bold">{stats.totalKm.toFixed(1)}</div>
            <div className="text-[10px] text-muted-foreground">km optimized</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <Gauge className="h-3.5 w-3.5 text-emerald-600" />
            <div className="mt-1 text-xl font-bold">{stats.avgStops.toFixed(1)}</div>
            <div className="text-[10px] text-muted-foreground">Avg stops/eng</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            <div className="mt-1 text-xl font-bold">{(stats.driveMinutes / 60).toFixed(1)}h</div>
            <div className="text-[10px] text-muted-foreground">Est. drive time</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <Fuel className="h-3.5 w-3.5 text-orange-600" />
            <div className="mt-1 text-xl font-bold">₹{stats.estFuel.toLocaleString()}</div>
            <div className="text-[10px] text-muted-foreground">Est. fuel cost</div>
          </CardContent>
        </Card>
      </div>

      {/* Routes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredRoutes.length === 0 && (
          <Card className="lg:col-span-2">
            <CardContent className="p-12 text-center text-sm text-muted-foreground">
              No visits scheduled for {dayLabel.toLowerCase()}.
            </CardContent>
          </Card>
        )}
        {filteredRoutes.map(r => (
          <Card key={r.engineerId} className="overflow-hidden">
            <CardHeader className="pb-2 bg-gradient-to-r from-primary/5 to-transparent">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-primary/15 flex items-center justify-center text-[11px] font-bold text-primary">
                    {r.engineerName.slice(0, 2).toUpperCase()}
                  </div>
                  {r.engineerName}
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px]">
                    {r.visits.length} stops
                  </Badge>
                  {r.totalKm > 0 && (
                    <Badge variant="secondary" className="text-[10px]">
                      {r.totalKm.toFixed(1)} km
                    </Badge>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[340px]">
                <div className="p-3 space-y-2">
                  {r.ordered.length === 0 && r.ungeocoded.length === r.visits.length && (
                    <div className="text-xs text-muted-foreground text-center py-6">
                      No GPS data available for route optimization.
                    </div>
                  )}
                  {r.ordered.map((stop, idx) => (
                    <React.Fragment key={stop.id}>
                      {idx > 0 && (
                        <div className="flex items-center gap-2 pl-3 text-[10px] text-muted-foreground">
                          <ArrowDown className="h-3 w-3" />
                          <span>{stop.legKm.toFixed(1)} km · ~{Math.round((stop.legKm / 30) * 60)} min</span>
                        </div>
                      )}
                      <button
                        onClick={() => onOpenVisit?.(stop)}
                        className="w-full text-left rounded-lg border border-border/60 p-2.5 hover:bg-muted/40 transition-colors flex items-start gap-2"
                      >
                        <div className={cn(
                          "h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0",
                          idx === 0
                            ? "bg-emerald-500/15 text-emerald-700"
                            : "bg-primary/15 text-primary"
                        )}>
                          {idx === 0 ? <Navigation className="h-3 w-3" /> : idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium truncate">
                              {stop.visit_title || stop.client_name || 'Untitled'}
                            </span>
                            <Badge variant="outline" className="text-[9px] capitalize shrink-0">
                              {stop.priority}
                            </Badge>
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {stop.location || `${stop.lat.toFixed(3)}, ${stop.lng.toFixed(3)}`}
                          </div>
                          {stop.scheduled_time && (
                            <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Clock className="h-2.5 w-2.5" /> {stop.scheduled_time}
                            </div>
                          )}
                        </div>
                      </button>
                    </React.Fragment>
                  ))}

                  {r.ungeocoded.length > 0 && (
                    <>
                      <div className="pt-2 mt-2 border-t border-dashed border-border/60 text-[10px] text-muted-foreground flex items-center gap-1.5">
                        <Zap className="h-3 w-3 text-amber-500" />
                        {r.ungeocoded.length} stop{r.ungeocoded.length > 1 ? 's' : ''} without GPS
                      </div>
                      {r.ungeocoded.map(v => (
                        <button
                          key={v.id}
                          onClick={() => onOpenVisit?.(v)}
                          className="w-full text-left rounded-lg border border-dashed border-border/60 p-2 hover:bg-muted/40 transition-colors"
                        >
                          <div className="text-xs font-medium truncate">
                            {v.visit_title || v.client_name || 'Untitled'}
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {v.location || 'No location'}
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default VisitRoutePlanner;
