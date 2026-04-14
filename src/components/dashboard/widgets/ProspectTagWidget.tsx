import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tag } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { Skeleton } from '@/components/ui/skeleton';
import { TAG_CATEGORIES, PROSPECT_PRESET_TAGS, ProspectTagBadge } from '@/components/prospects/ProspectTagSystem';

const CATEGORY_COLORS: Record<string, string> = {
  communication: 'bg-blue-500/60',
  qualification: 'bg-emerald-500/60',
  followup: 'bg-amber-500/60',
  rejection: 'bg-red-500/60',
  conversion: 'bg-purple-500/60',
};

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

  const total = Object.values(tagCounts || {}).reduce((s, v) => s + v, 0);

  // Group by category
  const categoryData = TAG_CATEGORIES.map(cat => {
    const catTags = PROSPECT_PRESET_TAGS.filter(t => t.category === cat.key);
    const catCount = catTags.reduce((sum, t) => sum + ((tagCounts || {})[t.label] || 0), 0);
    const tagEntries = catTags
      .map(t => ({ tag: t.label, count: (tagCounts || {})[t.label] || 0 }))
      .filter(e => e.count > 0)
      .sort((a, b) => b.count - a.count);
    return { ...cat, count: catCount, tags: tagEntries };
  }).filter(c => c.count > 0);

  return (
    <Card className="border-border/60">
      <CardHeader className="py-3 px-4 pb-1">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Tag className="h-4 w-4 text-muted-foreground" />
          Tag Distribution
          {total > 0 && <span className="text-xs font-normal text-muted-foreground ml-auto">{total} total</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {categoryData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Tag className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No tags assigned yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Category summary bar */}
            {total > 0 && (
              <div className="flex h-2.5 rounded-full overflow-hidden bg-muted/30">
                {categoryData.map(cat => (
                  <div
                    key={cat.key}
                    className={`${CATEGORY_COLORS[cat.key] || 'bg-primary/60'} transition-all`}
                    style={{ width: `${(cat.count / total) * 100}%` }}
                    title={`${cat.label}: ${cat.count}`}
                  />
                ))}
              </div>
            )}

            {/* Category breakdown */}
            {categoryData.map(cat => (
              <div key={cat.key}>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                  <span>{cat.icon}</span> {cat.label}
                  <span className="ml-auto font-bold text-foreground">{cat.count}</span>
                </p>
                <div className="space-y-1">
                  {cat.tags.map(({ tag, count }) => {
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={tag} className="flex items-center gap-2">
                        <ProspectTagBadge tag={tag} size="sm" />
                        <div className="flex-1 h-1.5 rounded-full bg-muted/30 overflow-hidden">
                          <div className="h-full rounded-full bg-primary/50 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] font-bold tabular-nums w-6 text-right">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProspectTagWidget;
