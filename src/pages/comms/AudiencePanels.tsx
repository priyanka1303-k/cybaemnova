import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Layers, ArrowRight, Sparkles } from 'lucide-react';

/**
 * ListsPanel / SegmentsPanel — group marketing_leads by lead_source (list) or status (segment).
 * These are read-only computed groupings. Clicking a group takes the user to the Marketing module
 * with a source/status filter applied.
 */

export function ListsPanel() {
  const { tenant } = useTenant();
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['comms.lists.groups', tenant?.id],
    enabled: !!tenant?.id,
    queryFn: async () => {
      const { data } = await supabase.from('marketing_leads')
        .select('lead_source,status')
        .eq('tenant_id', tenant!.id).eq('is_deleted', false).limit(5000);
      const map = new Map<string, number>();
      (data || []).forEach((r: any) => {
        const k = r.lead_source || 'unknown';
        map.set(k, (map.get(k) || 0) + 1);
      });
      return Array.from(map.entries()).map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count);
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audience Lists"
        subtitle="Lead groupings by source — click a list to view members in Marketing"
        actions={
          <Button size="sm" variant="outline" onClick={() => navigate('/marketing/leads')}>
            Manage in Marketing <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {q.isLoading && <div className="col-span-full text-center text-muted-foreground text-sm py-10">Loading…</div>}
        {!q.isLoading && (q.data?.length || 0) === 0 && (
          <div className="col-span-full text-center text-muted-foreground text-sm py-10">
            No leads yet. Import a list or capture leads from a form to populate your audience.
          </div>
        )}
        {(q.data || []).map((g) => (
          <Card key={g.source} className="cursor-pointer hover:border-primary/50 transition" onClick={() => navigate(`/marketing/leads?source=${encodeURIComponent(g.source)}`)}>
            <CardContent className="p-4 flex items-start justify-between">
              <div>
                <div className="text-[11px] uppercase font-semibold text-muted-foreground">{g.source}</div>
                <div className="text-2xl font-semibold mt-1">{g.count.toLocaleString()}</div>
                <div className="text-[11px] text-muted-foreground mt-1">leads in this list</div>
              </div>
              <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SegmentsPanel() {
  const { tenant } = useTenant();
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['comms.segments.groups', tenant?.id],
    enabled: !!tenant?.id,
    queryFn: async () => {
      const { data } = await supabase.from('marketing_leads')
        .select('status,lead_score')
        .eq('tenant_id', tenant!.id).eq('is_deleted', false).limit(5000);
      const buckets: Record<string, number> = {};
      const scoreBuckets = { hot: 0, warm: 0, cold: 0 };
      (data || []).forEach((r: any) => {
        buckets[r.status || 'unknown'] = (buckets[r.status || 'unknown'] || 0) + 1;
        const s = r.lead_score || 0;
        if (s >= 70) scoreBuckets.hot++;
        else if (s >= 40) scoreBuckets.warm++;
        else scoreBuckets.cold++;
      });
      return { status: buckets, score: scoreBuckets };
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Segments"
        subtitle="Dynamic groups by lifecycle stage and AI lead score"
        actions={
          <Button size="sm" variant="outline" onClick={() => navigate('/marketing/lead-scoring')}>
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />Manage Scoring
          </Button>
        }
      />

      <div>
        <div className="text-xs font-semibold uppercase text-muted-foreground mb-2">By Lifecycle Stage</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(q.data?.status || {}).map(([k, v]) => (
            <Card key={k} className="cursor-pointer hover:border-primary/50 transition" onClick={() => navigate(`/marketing/leads?status=${encodeURIComponent(k)}`)}>
              <CardContent className="p-4">
                <div className="text-[11px] uppercase font-semibold text-muted-foreground capitalize">{k}</div>
                <div className="text-2xl font-semibold mt-1">{Number(v).toLocaleString()}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase text-muted-foreground mb-2">By AI Score</div>
        <div className="grid grid-cols-3 gap-3">
          {(['hot', 'warm', 'cold'] as const).map((k) => (
            <Card key={k}>
              <CardContent className="p-4 flex items-start justify-between">
                <div>
                  <div className="text-[11px] uppercase font-semibold text-muted-foreground">{k}</div>
                  <div className="text-2xl font-semibold mt-1">{(q.data?.score[k] || 0).toLocaleString()}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {k === 'hot' ? 'score ≥ 70' : k === 'warm' ? 'score 40–69' : 'score < 40'}
                  </div>
                </div>
                <Badge variant={k === 'hot' ? 'default' : 'outline'} className="text-[10px] capitalize">{k}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
