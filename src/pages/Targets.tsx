import React, { useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Plus, Target as TargetIcon, TrendingUp, Wallet, Users, Search } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { useTargets, type TargetWithAchievement } from '@/hooks/useTargets';
import TargetCard from '@/components/targets/TargetCard';
import TargetTable from '@/components/targets/TargetTable';
import TargetHistoryChart from '@/components/targets/TargetHistoryChart';
import TargetFormDialog from '@/components/targets/TargetFormDialog';
import AdjustAchievementDialog from '@/components/targets/AdjustAchievementDialog';

const Targets: React.FC = () => {
  const { targets, history, isLoading, canManageOthers } = useTargets({ activeOnly: false });
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TargetWithAchievement | null>(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjusting, setAdjusting] = useState<TargetWithAchievement | null>(null);

  const filtered = useMemo(() => {
    if (!search) return targets;
    const s = search.toLowerCase();
    return targets.filter(t =>
      (t.user_name || '').toLowerCase().includes(s)
      || t.target_type.includes(s)
      || t.target_period.includes(s)
    );
  }, [targets, search]);

  const active = filtered.filter(t => t.is_active);
  const summary = useMemo(() => {
    const totalTarget = active.reduce((s, t) => s + (t.achievement?.effective_target || t.target_amount), 0);
    const totalAchieved = active.reduce((s, t) => s + (t.achievement?.achieved_revenue || 0), 0);
    const exceeded = active.filter(t => (t.achievement?.achievement_percent || 0) >= 100).length;
    const atRisk = active.filter(t => (t.achievement?.status === 'at_risk')).length;
    const pct = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;
    return { totalTarget, totalAchieved, exceeded, atRisk, pct, count: active.length };
  }, [active]);

  return (
    <MainLayout>
      <div className="space-y-5 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Target Management</h1>
            <p className="text-sm text-muted-foreground">
              {canManageOthers ? 'Assign and monitor user targets, aligned with deals & incentives.' : 'Your active targets and achievements.'}
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…" className="pl-8 h-9 w-56" />
            </div>
            {canManageOthers && (
              <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
                <Plus className="h-4 w-4 mr-1.5" /> Assign Target
              </Button>
            )}
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card><CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><TargetIcon className="h-3.5 w-3.5" />Active Targets</div>
            <p className="text-xl font-bold">{summary.count}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Wallet className="h-3.5 w-3.5" />Total Target</div>
            <p className="text-xl font-bold">{formatCurrency(summary.totalTarget)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><TrendingUp className="h-3.5 w-3.5" />Total Achieved</div>
            <p className="text-xl font-bold text-green-600">{formatCurrency(summary.totalAchieved)}</p>
            <p className="text-[11px] text-muted-foreground">{summary.pct}% of target</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Users className="h-3.5 w-3.5" />Status Mix</div>
            <p className="text-sm">
              <span className="text-green-600 font-semibold">{summary.exceeded}</span> exceeded ·{' '}
              <span className="text-red-600 font-semibold">{summary.atRisk}</span> at risk
            </p>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="cards" className="w-full">
          <TabsList>
            <TabsTrigger value="cards">Cards</TabsTrigger>
            <TabsTrigger value="table">Table</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="cards" className="mt-4">
            {isLoading ? (
              <div className="text-center py-12 text-sm text-muted-foreground">Loading targets…</div>
            ) : active.length === 0 ? (
              <Card><CardContent className="p-12 text-center text-sm text-muted-foreground">
                No active targets. {canManageOthers && 'Click "Assign Target" to create one.'}
              </CardContent></Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {active.map(t => (
                  <TargetCard
                    key={t.id}
                    target={t}
                    showUser={canManageOthers}
                    onClick={canManageOthers ? () => { setEditing(t); setFormOpen(true); } : undefined}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="table" className="mt-4">
            <TargetTable
              targets={filtered}
              showActions={canManageOthers}
              onEdit={canManageOthers ? (t) => { setEditing(t); setFormOpen(true); } : undefined}
              onAdjust={canManageOthers ? (t) => { setAdjusting(t); setAdjustOpen(true); } : undefined}
            />
          </TabsContent>

          <TabsContent value="history" className="mt-4">
            <TargetHistoryChart history={history} />
          </TabsContent>
        </Tabs>
      </div>

      <TargetFormDialog
        open={formOpen}
        onOpenChange={(v) => { setFormOpen(v); if (!v) setEditing(null); }}
        initial={editing}
      />
      <AdjustAchievementDialog
        open={adjustOpen}
        onOpenChange={(v) => { setAdjustOpen(v); if (!v) setAdjusting(null); }}
        target={adjusting}
      />
    </MainLayout>
  );
};

export default Targets;
