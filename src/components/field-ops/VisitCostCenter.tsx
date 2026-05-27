import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
  DollarSign, Clock, Wrench, Fuel, TrendingUp, TrendingDown, Receipt,
  ArrowUpRight, PieChart as PieIcon, BarChart3, Coins,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { differenceInMinutes, subDays, isAfter, format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

// Cost model (configurable in real life)
const HOURLY_RATE = 800; // ₹/hr engineer cost
const BILLABLE_RATE = 1500; // ₹/hr customer billing
const FUEL_RATE_PER_KM = 16.7; // ₹/km
const PER_DIEM = 200; // flat per visit

type WindowFilter = 7 | 30 | 90;

interface CostEntry {
  visit: FieldServiceVisit;
  durationHr: number;
  laborCost: number;
  fuelCost: number;
  perDiem: number;
  totalCost: number;
  billable: number;
  margin: number;
  marginPct: number;
}

const VisitCostCenter: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [windowDays, setWindowDays] = useState<WindowFilter>(30);
  const [sortBy, setSortBy] = useState<'margin' | 'cost' | 'billable'>('margin');

  const cutoff = useMemo(() => subDays(new Date(), windowDays), [windowDays]);
  const prevCutoff = useMemo(() => subDays(new Date(), windowDays * 2), [windowDays]);

  const computeEntry = (v: FieldServiceVisit): CostEntry | null => {
    if (!v.check_in_time || !v.check_out_time) return null;
    const durationHr = differenceInMinutes(
      new Date(v.check_out_time), new Date(v.check_in_time)
    ) / 60;
    if (durationHr <= 0) return null;
    const distanceKm = v.distance_km || 0;
    const laborCost = Math.round(durationHr * HOURLY_RATE);
    const fuelCost = Math.round(distanceKm * FUEL_RATE_PER_KM);
    const totalCost = laborCost + fuelCost + PER_DIEM;
    const billable = Math.round(durationHr * BILLABLE_RATE);
    const margin = billable - totalCost;
    const marginPct = billable > 0 ? (margin / billable) * 100 : 0;
    return {
      visit: v, durationHr, laborCost, fuelCost, perDiem: PER_DIEM,
      totalCost, billable, margin, marginPct,
    };
  };

  const entries = useMemo(() => {
    return visits
      .map(computeEntry)
      .filter((e): e is CostEntry => e !== null);
  }, [visits]);

  const current = useMemo(
    () => entries.filter(e => isAfter(new Date(e.visit.check_out_time!), cutoff)),
    [entries, cutoff],
  );
  const previous = useMemo(
    () => entries.filter(e => {
      const d = new Date(e.visit.check_out_time!);
      return isAfter(d, prevCutoff) && !isAfter(d, cutoff);
    }),
    [entries, cutoff, prevCutoff],
  );

  const totals = useMemo(() => {
    const labor = current.reduce((s, e) => s + e.laborCost, 0);
    const fuel = current.reduce((s, e) => s + e.fuelCost, 0);
    const diem = current.reduce((s, e) => s + e.perDiem, 0);
    const cost = current.reduce((s, e) => s + e.totalCost, 0);
    const billable = current.reduce((s, e) => s + e.billable, 0);
    const margin = billable - cost;
    const marginPct = billable > 0 ? (margin / billable) * 100 : 0;
    const hours = current.reduce((s, e) => s + e.durationHr, 0);
    const avgCostPerVisit = current.length ? cost / current.length : 0;

    const prevCost = previous.reduce((s, e) => s + e.totalCost, 0);
    const prevBillable = previous.reduce((s, e) => s + e.billable, 0);
    const prevMargin = prevBillable - prevCost;
    const prevMarginPct = prevBillable > 0 ? (prevMargin / prevBillable) * 100 : 0;
    const marginTrend = marginPct - prevMarginPct;

    return {
      labor, fuel, diem, cost, billable, margin, marginPct,
      hours, avgCostPerVisit, marginTrend, count: current.length,
    };
  }, [current, previous]);

  // By engineer
  const byEngineer = useMemo(() => {
    const map = new Map<string, { name: string; cost: number; billable: number; hours: number; count: number }>();
    current.forEach(e => {
      const id = e.visit.assigned_user_id || 'unknown';
      const name = e.visit.engineer_name || 'Unknown';
      const cur = map.get(id) || { name, cost: 0, billable: 0, hours: 0, count: 0 };
      cur.cost += e.totalCost;
      cur.billable += e.billable;
      cur.hours += e.durationHr;
      cur.count++;
      map.set(id, cur);
    });
    return Array.from(map.values())
      .map(e => ({
        ...e,
        margin: e.billable - e.cost,
        marginPct: e.billable > 0 ? ((e.billable - e.cost) / e.billable) * 100 : 0,
      }))
      .sort((a, b) => b.margin - a.margin);
  }, [current]);

  // By module
  const byModule = useMemo(() => {
    const map = new Map<string, { cost: number; billable: number; count: number }>();
    current.forEach(e => {
      const m = e.visit.module_type || 'general';
      const cur = map.get(m) || { cost: 0, billable: 0, count: 0 };
      cur.cost += e.totalCost;
      cur.billable += e.billable;
      cur.count++;
      map.set(m, cur);
    });
    return Array.from(map.entries())
      .map(([module, v]) => ({ module, ...v, margin: v.billable - v.cost }))
      .sort((a, b) => b.cost - a.cost);
  }, [current]);

  const sortedVisits = useMemo(() => {
    const arr = [...current];
    if (sortBy === 'margin') arr.sort((a, b) => a.marginPct - b.marginPct); // worst first
    else if (sortBy === 'cost') arr.sort((a, b) => b.totalCost - a.totalCost);
    else arr.sort((a, b) => b.billable - a.billable);
    return arr;
  }, [current, sortBy]);

  const costMix = useMemo(() => {
    const total = totals.cost || 1;
    return {
      labor: (totals.labor / total) * 100,
      fuel: (totals.fuel / total) * 100,
      diem: (totals.diem / total) * 100,
    };
  }, [totals]);

  const fmt = (n: number) => `₹${Math.round(n).toLocaleString()}`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {([7, 30, 90] as WindowFilter[]).map(d => (
            <Button
              key={d}
              size="sm"
              variant={windowDays === d ? 'default' : 'outline'}
              onClick={() => setWindowDays(d)}
              className="h-7 text-xs"
            >
              Last {d}d
            </Button>
          ))}
        </div>
        <Badge variant="outline" className="gap-1 text-[10px]">
          <Coins className="h-3 w-3" /> ₹{HOURLY_RATE}/hr labor · ₹{BILLABLE_RATE}/hr billable
        </Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="bg-gradient-to-br from-emerald-500/5 to-transparent border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <DollarSign className="h-4 w-4 text-emerald-600" />
              <Badge variant="outline" className="text-[10px]">Revenue</Badge>
            </div>
            <div className="mt-2 text-2xl font-bold">{fmt(totals.billable)}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {totals.count} visits · {totals.hours.toFixed(0)}h
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <Receipt className="h-4 w-4 text-amber-600" />
            <div className="mt-2 text-2xl font-bold">{fmt(totals.cost)}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Total cost · avg {fmt(totals.avgCostPerVisit)}/visit
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          totals.margin >= 0
            ? "bg-gradient-to-br from-primary/5 to-transparent border-primary/20"
            : "bg-gradient-to-br from-destructive/5 to-transparent border-destructive/30"
        )}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <TrendingUp className={cn(
                "h-4 w-4",
                totals.margin >= 0 ? "text-primary" : "text-destructive"
              )} />
              <Badge variant="outline" className="text-[10px]">Profit</Badge>
            </div>
            <div className={cn(
              "mt-2 text-2xl font-bold",
              totals.margin >= 0 ? "text-primary" : "text-destructive"
            )}>
              {fmt(totals.margin)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {totals.marginPct.toFixed(1)}% margin
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              {totals.marginTrend >= 0
                ? <TrendingUp className="h-4 w-4 text-emerald-600" />
                : <TrendingDown className="h-4 w-4 text-destructive" />}
              <Badge variant="outline" className="text-[10px]">vs prev</Badge>
            </div>
            <div className={cn(
              "mt-2 text-2xl font-bold",
              totals.marginTrend >= 0 ? "text-emerald-700" : "text-destructive"
            )}>
              {totals.marginTrend >= 0 ? '+' : ''}{totals.marginTrend.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Margin trend</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <Clock className="h-4 w-4 text-violet-600" />
            <div className="mt-2 text-2xl font-bold">
              {totals.count ? (totals.hours / totals.count).toFixed(1) : '0'}h
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Avg duration/visit
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: cost mix + module breakdown + visits */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-primary" /> Cost Composition
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex h-3 rounded-full overflow-hidden bg-muted">
                <div className="bg-violet-500" style={{ width: `${costMix.labor}%` }} />
                <div className="bg-orange-500" style={{ width: `${costMix.fuel}%` }} />
                <div className="bg-amber-500" style={{ width: `${costMix.diem}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-border/60 p-2.5">
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-violet-500" />
                    <span className="text-[10px] text-muted-foreground">Labor</span>
                  </div>
                  <div className="text-sm font-bold mt-0.5">{fmt(totals.labor)}</div>
                  <div className="text-[10px] text-muted-foreground">{costMix.labor.toFixed(0)}%</div>
                </div>
                <div className="rounded-lg border border-border/60 p-2.5">
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-orange-500" />
                    <span className="text-[10px] text-muted-foreground">Fuel</span>
                  </div>
                  <div className="text-sm font-bold mt-0.5">{fmt(totals.fuel)}</div>
                  <div className="text-[10px] text-muted-foreground">{costMix.fuel.toFixed(0)}%</div>
                </div>
                <div className="rounded-lg border border-border/60 p-2.5">
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-amber-500" />
                    <span className="text-[10px] text-muted-foreground">Per-diem</span>
                  </div>
                  <div className="text-sm font-bold mt-0.5">{fmt(totals.diem)}</div>
                  <div className="text-[10px] text-muted-foreground">{costMix.diem.toFixed(0)}%</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> Profit by Module
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {byModule.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  No completed visits in this window.
                </div>
              )}
              {byModule.map(m => {
                const max = Math.max(...byModule.map(x => x.billable), 1);
                return (
                  <div key={m.module}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium capitalize">{m.module} ({m.count})</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{fmt(m.cost)} cost</span>
                        <span className={cn(
                          "font-semibold",
                          m.margin >= 0 ? "text-emerald-700" : "text-destructive"
                        )}>
                          {fmt(m.margin)}
                        </span>
                      </div>
                    </div>
                    <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-emerald-500/30"
                        style={{ width: `${(m.billable / max) * 100}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-destructive/50"
                        style={{ width: `${(m.cost / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Visits list */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-primary" /> Visit Cost Breakdown
                </span>
                <div className="flex items-center gap-1">
                  {(['margin', 'cost', 'billable'] as const).map(s => (
                    <Button
                      key={s}
                      size="sm"
                      variant={sortBy === s ? 'default' : 'outline'}
                      onClick={() => setSortBy(s)}
                      className="h-6 text-[10px] px-2 capitalize"
                    >
                      {s === 'margin' ? 'Low margin' : s}
                    </Button>
                  ))}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[380px]">
                <div className="divide-y divide-border/60">
                  {sortedVisits.length === 0 && (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                      No completed visits with check-in/out data.
                    </div>
                  )}
                  {sortedVisits.slice(0, 60).map(e => (
                    <button
                      key={e.visit.id}
                      onClick={() => onOpenVisit?.(e.visit)}
                      className="w-full text-left p-3 hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium truncate">
                              {e.visit.visit_title || e.visit.client_name || 'Untitled'}
                            </span>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[9px] capitalize shrink-0",
                                e.marginPct < 0 && "border-destructive/40 text-destructive",
                                e.marginPct >= 0 && e.marginPct < 20 && "border-amber-500/40 text-amber-700",
                                e.marginPct >= 20 && "border-emerald-500/40 text-emerald-700"
                              )}
                            >
                              {e.marginPct.toFixed(0)}% margin
                            </Badge>
                          </div>
                          <div className="mt-1 text-[10px] text-muted-foreground flex items-center gap-2 flex-wrap">
                            <span>{e.visit.engineer_name || 'Unassigned'}</span>
                            <span>·</span>
                            <span>{e.durationHr.toFixed(1)}h</span>
                            <span>·</span>
                            <span className="flex items-center gap-0.5">
                              <Fuel className="h-2.5 w-2.5" />
                              {(e.visit.distance_km || 0).toFixed(1)}km
                            </span>
                            <span>·</span>
                            <span>{format(new Date(e.visit.check_out_time!), 'MMM d')}</span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-3 text-[10px]">
                            <span className="text-muted-foreground">
                              Cost: <span className="font-semibold text-foreground">{fmt(e.totalCost)}</span>
                            </span>
                            <span className="text-muted-foreground">
                              Bill: <span className="font-semibold text-emerald-700">{fmt(e.billable)}</span>
                            </span>
                            <span className={cn(
                              "font-semibold",
                              e.margin >= 0 ? "text-emerald-700" : "text-destructive"
                            )}>
                              = {fmt(e.margin)}
                            </span>
                          </div>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right: engineer profitability */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-600" /> Engineer Profitability
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {byEngineer.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  No data yet.
                </div>
              )}
              {byEngineer.slice(0, 10).map((e, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium truncate">{e.name}</span>
                    <span className={cn(
                      "font-semibold",
                      e.marginPct >= 30 ? "text-emerald-700"
                      : e.marginPct >= 0 ? "text-amber-700"
                      : "text-destructive"
                    )}>
                      {fmt(e.margin)}
                    </span>
                  </div>
                  <Progress
                    value={Math.max(0, Math.min(100, e.marginPct))}
                    className={cn(
                      "h-1.5",
                      e.marginPct >= 30 && "[&>div]:bg-emerald-500",
                      e.marginPct < 30 && e.marginPct >= 0 && "[&>div]:bg-amber-500",
                      e.marginPct < 0 && "[&>div]:bg-destructive",
                    )}
                  />
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {e.count} visits · {e.hours.toFixed(0)}h · {e.marginPct.toFixed(0)}% margin
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-500/5 to-orange-500/5 border-amber-500/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Receipt className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-semibold">Cost Model</div>
                  <div className="text-muted-foreground leading-relaxed">
                    Labor: hours × ₹{HOURLY_RATE}/hr<br />
                    Fuel: distance × ₹{FUEL_RATE_PER_KM}/km<br />
                    Per-diem: ₹{PER_DIEM} flat per visit<br />
                    Billable: hours × ₹{BILLABLE_RATE}/hr
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VisitCostCenter;
