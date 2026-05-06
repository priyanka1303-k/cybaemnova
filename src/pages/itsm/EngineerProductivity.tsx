import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Trophy, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';

interface EngineerStat {
  user_id: string;
  name: string;
  avatar?: string;
  total: number;
  open: number;
  resolved: number;
  breached: number;
  avgResolutionH: number;
  score: number;
}

const EngineerProductivity: React.FC = () => {
  const { tenantId } = useTenantFilter();

  const { data, isLoading } = useQuery({
    queryKey: ['engineer-productivity', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [tickets, profiles] = await Promise.all([
        supabase.from('support_tickets').select('id,assigned_to,status,sla_breached,created_at,resolved_at').eq('is_archived', false).not('assigned_to', 'is', null).limit(2000),
        supabase.from('profiles').select('id,full_name,email').limit(500),
      ]);
      const map = new Map<string, EngineerStat>();
      const profById = new Map((profiles.data ?? []).map((p: any) => [p.id, p]));

      (tickets.data ?? []).forEach((t: any) => {
        const uid = t.assigned_to;
        if (!uid) return;
        if (!map.has(uid)) {
          const p: any = profById.get(uid);
          map.set(uid, {
            user_id: uid,
            name: p?.full_name || p?.email || 'Unknown',
            total: 0, open: 0, resolved: 0, breached: 0, avgResolutionH: 0, score: 0,
          });
        }
        const s = map.get(uid)!;
        s.total++;
        if (['resolved', 'closed'].includes(t.status)) {
          s.resolved++;
          if (t.resolved_at && t.created_at) {
            const h = (new Date(t.resolved_at).getTime() - new Date(t.created_at).getTime()) / 3600000;
            s.avgResolutionH = ((s.avgResolutionH * (s.resolved - 1)) + h) / s.resolved;
          }
        } else s.open++;
        if (t.sla_breached) s.breached++;
      });

      const arr = Array.from(map.values()).map(s => {
        const resolveRate = s.total ? s.resolved / s.total : 0;
        const breachPenalty = s.total ? s.breached / s.total : 0;
        s.score = Math.round(Math.max(0, Math.min(100, resolveRate * 100 - breachPenalty * 30)));
        return s;
      }).sort((a, b) => b.score - a.score);
      return arr;
    },
  });

  const stats = data ?? [];
  const top = stats[0];
  const totalResolved = stats.reduce((s, e) => s + e.resolved, 0);
  const totalBreached = stats.reduce((s, e) => s + e.breached, 0);
  const avgScore = stats.length ? Math.round(stats.reduce((s, e) => s + e.score, 0) / stats.length) : 0;

  const scoreBadge = (score: number) => {
    if (score >= 80) return <Badge className="bg-green-500/10 text-green-600 border-green-500/20" variant="outline">{score}</Badge>;
    if (score >= 60) return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20" variant="outline">{score}</Badge>;
    if (score >= 40) return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20" variant="outline">{score}</Badge>;
    return <Badge className="bg-red-500/10 text-red-600 border-red-500/20" variant="outline">{score}</Badge>;
  };

  return (
    <ItsmPageShell title="Engineer Productivity" description="Workload, SLA performance and productivity scores" icon={<Users className="h-6 w-6 text-primary" />}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-sm text-muted-foreground flex items-center gap-1"><Trophy className="h-3 w-3" />Top Performer</div>
          <div className="text-lg font-semibold mt-1 truncate">{top?.name ?? '—'}</div>
          <div className="text-xs text-muted-foreground">Score: {top?.score ?? 0}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-muted-foreground flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Total Resolved</div>
          <div className="text-2xl font-bold mt-1">{totalResolved}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-muted-foreground flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Total Breached</div>
          <div className="text-2xl font-bold mt-1">{totalBreached}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Avg Score</div>
          <div className="text-2xl font-bold mt-1">{avgScore}</div>
        </Card>
      </div>

      <Card className="p-4">
        <h3 className="font-semibold mb-3">Engineer Leaderboard</h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead><TableHead>Engineer</TableHead>
              <TableHead className="text-right">Open</TableHead><TableHead className="text-right">Resolved</TableHead>
              <TableHead className="text-right">Breached</TableHead><TableHead className="text-right">Avg Resolve (h)</TableHead>
              <TableHead className="text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">Loading…</TableCell></TableRow>
              : stats.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No assigned tickets yet</TableCell></TableRow>
              : stats.map((e, i) => (
                <TableRow key={e.user_id}>
                  <TableCell className="font-mono">{i + 1}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7"><AvatarFallback className="text-xs">{e.name.split(' ').map(n => n[0]).slice(0, 2).join('')}</AvatarFallback></Avatar>
                      <span className="font-medium">{e.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{e.open}</TableCell>
                  <TableCell className="text-right">{e.resolved}</TableCell>
                  <TableCell className="text-right">{e.breached > 0 ? <span className="text-red-600 font-medium">{e.breached}</span> : 0}</TableCell>
                  <TableCell className="text-right">{e.avgResolutionH ? e.avgResolutionH.toFixed(1) : '—'}</TableCell>
                  <TableCell className="text-right">{scoreBadge(e.score)}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>
    </ItsmPageShell>
  );
};

export default EngineerProductivity;
