import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tag } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { Skeleton } from '@/components/ui/skeleton';
import { PROSPECT_PRESET_TAGS, ProspectTagBadge } from '@/components/prospects/ProspectTagSystem';

const ProspectTagWidget: React.FC = () => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  const { data: tagCounts, isLoading } = useQuery({
    queryKey: ['prospect-tag-distribution', tenantId],
    queryFn: async () => {
      const { data: prospects = [] } = await supabase
        .from('prospects')
        .select('tags')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null);

      const counts: Record<string, number> = {};
      prospects.forEach(p => {
        ((p.tags as string[]) || []).forEach(tag => {
          counts[tag] = (counts[tag] || 0) + 1;
        });
      });
      return counts;
    },
    enabled: !!user && !!tenantId,
  });

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;

  const entries = Object.entries(tagCounts || {}).sort((a, b) => b[1] - a[1]);

  return (
    <Card className="border-border/60">
      <CardHeader className="py-3 px-4 pb-1">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Tag className="h-4 w-4 text-muted-foreground" />
          Tag Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Tag className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No tags assigned yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map(([tag, count]) => {
              const total = Object.values(tagCounts || {}).reduce((s, v) => s + v, 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={tag} className="flex items-center gap-2">
                  <ProspectTagBadge tag={tag} size="md" />
                  <div className="flex-1 h-2 rounded-full bg-muted/30 overflow-hidden">
                    <div className="h-full rounded-full bg-primary/60 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-bold tabular-nums w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProspectTagWidget;
