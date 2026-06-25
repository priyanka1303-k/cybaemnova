import React, { useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAppraisalCycles, useAppraisals } from '@/hooks/useAppraisals';
import { finalRatingLabel } from '@/lib/appraisal/sections';
import { BarChart3, Users, Trophy, AlertTriangle } from 'lucide-react';

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', self_submitted: 'Self Submitted', manager_reviewed: 'Manager Reviewed',
  dept_head_reviewed: 'Dept Head Reviewed', hr_reviewed: 'HR Reviewed',
  final_approved: 'Final Approved', acknowledged: 'Acknowledged',
  revision_required: 'Revision', rejected: 'Rejected',
};

const AppraisalAnalytics: React.FC = () => {
  const { data: cycles = [] } = useAppraisalCycles();
  const activeCycle = cycles.find(c => c.status === 'active') || cycles[0];
  const { data: appraisals = [] } = useAppraisals(activeCycle ? { cycleId: activeCycle.id } : undefined);

  const stats = useMemo(() => {
    const total = appraisals.length;
    const completed = appraisals.filter(a => ['final_approved', 'acknowledged'].includes(a.status)).length;
    const scored = appraisals.filter(a => a.final_score != null);
    const avg = scored.length ? scored.reduce((acc, a) => acc + Number(a.final_score), 0) / scored.length : 0;
    const promotions = appraisals.filter(a => a.promotion_recommended).length;
    const lowPerf = appraisals.filter(a => a.final_score != null && a.final_score < 60).length;
    const byStatus: Record<string, number> = {};
    appraisals.forEach(a => { byStatus[a.status] = (byStatus[a.status] || 0) + 1; });
    const distribution: Record<string, number> = {};
    scored.forEach(a => { const k = finalRatingLabel(a.final_score); distribution[k] = (distribution[k] || 0) + 1; });
    return { total, completed, avg, promotions, lowPerf, byStatus, distribution };
  }, [appraisals]);

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2"><BarChart3 className="h-5 w-5" /> Performance Analytics</h1>
            <p className="text-xs text-muted-foreground">Cycle: {activeCycle?.name || '—'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Employees', value: stats.total, icon: Users },
            { label: 'Completed', value: stats.completed, icon: Trophy },
            { label: 'Avg Score', value: stats.avg.toFixed(1), icon: BarChart3 },
            { label: 'Promotions', value: stats.promotions, icon: Trophy },
            { label: 'Low Performers (<60)', value: stats.lowPerf, icon: AlertTriangle },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-3">
                <div className="text-[10px] uppercase text-muted-foreground">{s.label}</div>
                <div className="text-2xl font-semibold">{s.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Completion by Status</CardTitle></CardHeader>
            <CardContent className="space-y-1.5">
              {Object.entries(stats.byStatus).map(([k, v]) => {
                const pct = stats.total ? Math.round((v / stats.total) * 100) : 0;
                return (
                  <div key={k}>
                    <div className="flex justify-between text-xs"><span>{STATUS_LABEL[k] || k}</span><span className="text-muted-foreground">{v} ({pct}%)</span></div>
                    <div className="h-1.5 bg-muted rounded"><div className="h-full bg-primary rounded" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
              {stats.total === 0 && <p className="text-xs text-muted-foreground">No appraisals in this cycle.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Rating Distribution</CardTitle></CardHeader>
            <CardContent className="space-y-1.5">
              {Object.entries(stats.distribution).map(([k, v]) => {
                const total = Object.values(stats.distribution).reduce((a, b) => a + b, 0);
                const pct = total ? Math.round((v / total) * 100) : 0;
                return (
                  <div key={k}>
                    <div className="flex justify-between text-xs"><span>{k}</span><span className="text-muted-foreground">{v}</span></div>
                    <div className="h-1.5 bg-muted rounded"><div className="h-full bg-emerald-500 rounded" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
              {Object.keys(stats.distribution).length === 0 && <p className="text-xs text-muted-foreground">No scored appraisals.</p>}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Top Performers</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {[...appraisals].filter(a => a.final_score != null).sort((a, b) => Number(b.final_score) - Number(a.final_score)).slice(0, 10).map(a => (
                <div key={a.id} className="flex items-center justify-between border-b last:border-0 py-1.5 text-xs">
                  <span className="font-medium">{a.designation || a.employee_user_id.slice(0, 8)}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{finalRatingLabel(a.final_score)}</Badge>
                    <span className="font-semibold w-12 text-right">{Number(a.final_score).toFixed(1)}</span>
                  </div>
                </div>
              ))}
              {appraisals.filter(a => a.final_score != null).length === 0 && <p className="text-xs text-muted-foreground">No scored appraisals yet.</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default AppraisalAnalytics;
