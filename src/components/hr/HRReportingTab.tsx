import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  useJobOpenings, useHRCandidates, useHRInterviews,
  HR_STATUS_LABELS, CANDIDATE_SOURCES, HRCandidate,
} from '@/hooks/useHRModule';
import {
  BarChart3, TrendingUp, Clock, Users, Target, PieChart,
} from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const HRReportingTab: React.FC = () => {
  const { data: openings = [] } = useJobOpenings();
  const { data: candidates = [] } = useHRCandidates();
  const { data: interviews = [] } = useHRInterviews();

  // Candidates per stage
  const stageStats = useMemo(() => {
    const stages = [
      { key: 'applied', label: 'Applied', statuses: ['application_received'], color: 'bg-blue-500' },
      { key: 'screening', label: 'Screening', statuses: ['resume_screening', 'candidate_sourcing'], color: 'bg-purple-500' },
      { key: 'interview', label: 'Interview', statuses: ['interview_scheduled', 'interview_completed', 'technical_round', 'hr_round'], color: 'bg-amber-500' },
      { key: 'offer', label: 'Offer', statuses: ['candidate_selected', 'offer_sent'], color: 'bg-indigo-500' },
      { key: 'hired', label: 'Hired', statuses: ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'], color: 'bg-green-500' },
      { key: 'rejected', label: 'Rejected', statuses: ['rejected'], color: 'bg-red-500' },
    ];
    return stages.map(s => ({
      ...s,
      count: candidates.filter(c => s.statuses.includes(c.recruitment_status)).length,
    }));
  }, [candidates]);

  // Source performance
  const sourceStats = useMemo(() => {
    const map: Record<string, { total: number; hired: number; rejected: number }> = {};
    candidates.forEach(c => {
      const src = c.source || 'unknown';
      if (!map[src]) map[src] = { total: 0, hired: 0, rejected: 0 };
      map[src].total++;
      if (['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)) map[src].hired++;
      if (c.recruitment_status === 'rejected') map[src].rejected++;
    });
    return Object.entries(map)
      .map(([src, stats]) => ({
        source: src,
        label: CANDIDATE_SOURCES.find(s => s.value === src)?.label || src,
        ...stats,
        conversionRate: stats.total > 0 ? Math.round((stats.hired / stats.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [candidates]);

  // Time to hire
  const timeToHire = useMemo(() => {
    const hired = candidates.filter(c =>
      ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status) && c.joining_date
    );
    if (hired.length === 0) return { avg: 0, min: 0, max: 0, count: 0 };
    const days = hired.map(c => differenceInDays(parseISO(c.joining_date!), parseISO(c.created_at)));
    const valid = days.filter(d => d > 0);
    if (valid.length === 0) return { avg: 0, min: 0, max: 0, count: 0 };
    return {
      avg: Math.round(valid.reduce((a, b) => a + b, 0) / valid.length),
      min: Math.min(...valid),
      max: Math.max(...valid),
      count: valid.length,
    };
  }, [candidates]);

  // Conversion funnel
  const funnel = useMemo(() => {
    const total = candidates.length;
    if (total === 0) return [];
    const stages = [
      { label: 'Applied', count: total },
      { label: 'Screened', count: candidates.filter(c => !['application_received'].includes(c.recruitment_status)).length },
      { label: 'Interviewed', count: candidates.filter(c => ['interview_completed', 'technical_round', 'hr_round', 'candidate_selected', 'offer_sent', 'offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)).length },
      { label: 'Offered', count: candidates.filter(c => ['candidate_selected', 'offer_sent', 'offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)).length },
      { label: 'Hired', count: candidates.filter(c => ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)).length },
    ];
    return stages.map(s => ({ ...s, pct: total > 0 ? Math.round((s.count / total) * 100) : 0 }));
  }, [candidates]);

  // Job-level stats
  const jobStats = useMemo(() => {
    return openings.map(o => {
      const jobCands = candidates.filter(c => c.job_opening_id === o.id);
      const hired = jobCands.filter(c => ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)).length;
      const rejected = jobCands.filter(c => c.recruitment_status === 'rejected').length;
      return {
        id: o.id,
        title: o.title,
        department: o.department,
        positions: o.positions_count,
        total: jobCands.length,
        hired,
        rejected,
        inPipeline: jobCands.length - hired - rejected,
        fillRate: o.positions_count > 0 ? Math.round((hired / o.positions_count) * 100) : 0,
      };
    }).sort((a, b) => b.total - a.total);
  }, [openings, candidates]);

  const totalCandidates = candidates.length;
  const totalHired = candidates.filter(c => ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)).length;
  const overallConversion = totalCandidates > 0 ? Math.round((totalHired / totalCandidates) * 100) : 0;

  return (
    <div className="space-y-5 mt-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Candidates', value: totalCandidates, icon: Users, color: 'text-blue-600' },
          { label: 'Total Hired', value: totalHired, icon: Target, color: 'text-green-600' },
          { label: 'Conversion Rate', value: `${overallConversion}%`, icon: TrendingUp, color: 'text-purple-600' },
          { label: 'Avg Time to Hire', value: timeToHire.avg > 0 ? `${timeToHire.avg}d` : '—', icon: Clock, color: 'text-amber-600' },
        ].map(c => (
          <Card key={c.label} className="border border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={cn('p-2 rounded-lg bg-muted', c.color)}><c.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-xl font-bold text-foreground">{c.value}</p>
                <p className="text-[10px] text-muted-foreground">{c.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Pipeline Breakdown */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" />Candidates per Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stageStats.map(s => (
              <div key={s.key} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn('w-2.5 h-2.5 rounded-full shrink-0', s.color)} />
                  <span className="text-xs text-foreground">{s.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={totalCandidates > 0 ? (s.count / totalCandidates) * 100 : 0} className="w-20 h-1.5" />
                  <span className="text-xs font-semibold text-foreground w-8 text-right">{s.count}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Conversion Funnel */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4" />Conversion Funnel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {funnel.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No data yet</p>
            ) : funnel.map((s, i) => (
              <div key={s.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-foreground">{s.label}</span>
                  <span className="text-xs text-muted-foreground">{s.count} ({s.pct}%)</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary rounded-full h-2 transition-all" style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Source Performance */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><PieChart className="w-4 h-4" />Source Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {sourceStats.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No data yet</p>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-4 text-[10px] text-muted-foreground font-medium border-b pb-1">
                  <span>Source</span><span className="text-right">Total</span><span className="text-right">Hired</span><span className="text-right">Conv %</span>
                </div>
                {sourceStats.map(s => (
                  <div key={s.source} className="grid grid-cols-4 text-xs items-center">
                    <span className="text-foreground capitalize truncate">{s.label}</span>
                    <span className="text-right text-muted-foreground">{s.total}</span>
                    <span className="text-right text-green-600 font-medium">{s.hired}</span>
                    <span className="text-right">
                      <Badge variant={s.conversionRate >= 20 ? 'default' : 'secondary'} className="text-[9px]">
                        {s.conversionRate}%
                      </Badge>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Time to Hire */}
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Clock className="w-4 h-4" />Time to Hire</CardTitle>
          </CardHeader>
          <CardContent>
            {timeToHire.count === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No completed hires yet</p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Average', value: `${timeToHire.avg} days` },
                    { label: 'Fastest', value: `${timeToHire.min} days` },
                    { label: 'Slowest', value: `${timeToHire.max} days` },
                  ].map(t => (
                    <div key={t.label} className="text-center p-2 bg-muted/40 rounded-md">
                      <p className="text-lg font-bold text-foreground">{t.value}</p>
                      <p className="text-[10px] text-muted-foreground">{t.label}</p>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground text-center">Based on {timeToHire.count} completed hire(s)</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Job-level Stats */}
      <Card className="border border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" />Job Opening Performance</CardTitle>
        </CardHeader>
        <CardContent>
          {jobStats.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">No job openings yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[10px] text-muted-foreground border-b">
                    <th className="text-left py-2 font-medium">Job Title</th>
                    <th className="text-left py-2 font-medium">Dept</th>
                    <th className="text-right py-2 font-medium">Positions</th>
                    <th className="text-right py-2 font-medium">Candidates</th>
                    <th className="text-right py-2 font-medium">In Pipeline</th>
                    <th className="text-right py-2 font-medium">Hired</th>
                    <th className="text-right py-2 font-medium">Rejected</th>
                    <th className="text-right py-2 font-medium">Fill Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {jobStats.slice(0, 20).map(j => (
                    <tr key={j.id} className="border-b border-border/30 hover:bg-muted/20">
                      <td className="py-2 font-medium text-foreground max-w-[200px] truncate">{j.title}</td>
                      <td className="py-2 text-muted-foreground">{j.department || '—'}</td>
                      <td className="py-2 text-right">{j.positions}</td>
                      <td className="py-2 text-right">{j.total}</td>
                      <td className="py-2 text-right text-amber-600">{j.inPipeline}</td>
                      <td className="py-2 text-right text-green-600 font-medium">{j.hired}</td>
                      <td className="py-2 text-right text-red-500">{j.rejected}</td>
                      <td className="py-2 text-right">
                        <Badge variant={j.fillRate >= 100 ? 'default' : 'secondary'} className="text-[9px]">
                          {j.fillRate}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default HRReportingTab;
