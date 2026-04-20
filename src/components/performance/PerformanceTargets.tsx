import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search } from 'lucide-react';
import { useTargets, type TargetWithAchievement } from '@/hooks/useTargets';
import TargetCard from '@/components/targets/TargetCard';
import TargetTable from '@/components/targets/TargetTable';
import TargetHistoryChart from '@/components/targets/TargetHistoryChart';
import TargetFormDialog from '@/components/targets/TargetFormDialog';
import AdjustAchievementDialog from '@/components/targets/AdjustAchievementDialog';

const PerformanceTargets: React.FC = () => {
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search targets…" className="pl-8 h-9 w-56" />
        </div>
        {canManageOthers && (
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4 mr-1.5" /> Assign Target
          </Button>
        )}
      </div>

      <Tabs defaultValue="table" className="w-full">
        <TabsList>
          <TabsTrigger value="table">Table</TabsTrigger>
          <TabsTrigger value="cards">Cards</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="table" className="mt-3">
          <TargetTable
            targets={filtered}
            showActions={canManageOthers}
            onEdit={canManageOthers ? (t) => { setEditing(t); setFormOpen(true); } : undefined}
            onAdjust={canManageOthers ? (t) => { setAdjusting(t); setAdjustOpen(true); } : undefined}
          />
        </TabsContent>

        <TabsContent value="cards" className="mt-3">
          {isLoading ? (
            <div className="text-center py-12 text-sm text-muted-foreground">Loading…</div>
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

        <TabsContent value="history" className="mt-3">
          <TargetHistoryChart history={history} />
        </TabsContent>
      </Tabs>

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
    </div>
  );
};

export default PerformanceTargets;
