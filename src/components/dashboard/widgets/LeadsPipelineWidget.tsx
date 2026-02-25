import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { GitBranch } from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';

const STAGE_COLORS: Record<string, string> = {
  new: 'hsl(var(--primary))',
  contacted: 'hsl(var(--warning))',
  interested: 'hsl(var(--success))',
  qualified: 'hsl(210, 80%, 55%)',
  proposal_sent: 'hsl(280, 60%, 55%)',
  negotiation: 'hsl(30, 80%, 55%)',
  won: 'hsl(142, 70%, 45%)',
  lost: 'hsl(var(--destructive))',
};

const LeadsPipelineWidget: React.FC = () => {
  const { leads } = useLeads();

  const stageCounts = leads.filter(l => l.call_status !== 'non_relevant' && !l.is_scoring_excluded).reduce((acc, l) => {
    const stage = l.call_status || 'new';
    acc[stage] = (acc[stage] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const data = Object.entries(stageCounts)
    .map(([stage, count]) => ({
      stage: stage.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      count,
      key: stage,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <GitBranch className="h-3.5 w-3.5" />
          Pipeline by Stage
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <GitBranch className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No leads yet</p>
            <p className="text-[10px] text-muted-foreground/70">Start by adding a lead</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8, top: 4, bottom: 4 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="stage" width={80} tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{ fontSize: 11, borderRadius: 8 }}
                formatter={(value: number) => [value, 'Leads']}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={14}>
                {data.map((entry) => (
                  <Cell key={entry.key} fill={STAGE_COLORS[entry.key] || 'hsl(var(--muted-foreground))'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default LeadsPipelineWidget;
