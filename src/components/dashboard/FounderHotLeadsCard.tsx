import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Flame, 
  Target, 
  TrendingUp, 
  Users,
  ArrowUpRight,
  Zap,
  CheckCircle,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfDay, subDays } from 'date-fns';

const FounderHotLeadsCard: React.FC = () => {
  // Fetch HOT lead metrics for founder visibility
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['founder-hot-lead-metrics'],
    queryFn: async () => {
      const today = startOfDay(new Date());
      const sevenDaysAgo = subDays(today, 7);

      // Get all HOT prospects
      const { data: hotProspects } = await supabase
        .from('ai_prospects')
        .select('id, lead_score, status, conversion_probability, created_at')
        .gte('lead_score', 80);

      // Get converted in last 7 days
      const { data: recentConversions } = await supabase
        .from('ai_prospects')
        .select('id, lead_score')
        .eq('status', 'converted')
        .gte('converted_at', sevenDaysAgo.toISOString());

      // Get outreach actions today
      const { data: todayActions } = await supabase
        .from('ai_prospect_outreach')
        .select('id, status, prospect_id')
        .gte('created_at', today.toISOString());

      // Get top signals
      const { data: topSignals } = await supabase
        .from('ai_prospect_it_signals')
        .select('signal_category')
        .eq('is_active', true)
        .order('points_awarded', { ascending: false })
        .limit(100);

      // Calculate signal distribution
      const signalCounts: Record<string, number> = {};
      (topSignals || []).forEach(s => {
        signalCounts[s.signal_category] = (signalCounts[s.signal_category] || 0) + 1;
      });

      const topSignalTypes = Object.entries(signalCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([type, count]) => ({ type, count }));

      // Calculate revenue potential (simple estimation: avg deal size * probability)
      const avgDealSize = 50000; // ₹50k average
      const totalPotential = (hotProspects || []).reduce((sum, p) => {
        return sum + (avgDealSize * ((p.conversion_probability || 50) / 100));
      }, 0);

      // Calculate conversion rate
      const totalHot = hotProspects?.length || 0;
      const converted = recentConversions?.length || 0;
      const conversionRate = totalHot > 0 ? ((converted / totalHot) * 100) : 0;

      // Calculate actioned today
      const uniqueProspectsActioned = new Set((todayActions || []).map(a => a.prospect_id)).size;

      return {
        totalHotLeads: totalHot,
        converted7Days: converted,
        conversionRate: conversionRate.toFixed(1),
        revenuePotential: totalPotential,
        actionedToday: uniqueProspectsActioned,
        pendingToday: Math.max(0, Math.min(20, totalHot) - uniqueProspectsActioned),
        topSignals: topSignalTypes,
      };
    },
    refetchInterval: 60000, // Refresh every minute
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded w-1/3" />
            <div className="h-20 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-orange-200 bg-gradient-to-br from-orange-50/50 to-red-50/50 dark:from-orange-950/20 dark:to-red-950/20">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-500" />
          HOT Lead Intelligence
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-background/50 border">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-2xl font-bold">{metrics?.totalHotLeads || 0}</span>
            </div>
            <p className="text-xs text-muted-foreground">Total HOT Leads</p>
          </div>
          <div className="p-3 rounded-lg bg-background/50 border">
            <div className="flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4 text-green-500" />
              <span className="text-2xl font-bold text-green-600">{metrics?.converted7Days || 0}</span>
            </div>
            <p className="text-xs text-muted-foreground">Converted (7 days)</p>
          </div>
          <div className="p-3 rounded-lg bg-background/50 border">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              <span className="text-2xl font-bold text-blue-600">{metrics?.conversionRate || 0}%</span>
            </div>
            <p className="text-xs text-muted-foreground">Conversion Rate</p>
          </div>
          <div className="p-3 rounded-lg bg-background/50 border">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              <span className="text-lg font-bold">₹{((metrics?.revenuePotential || 0) / 100000).toFixed(1)}L</span>
            </div>
            <p className="text-xs text-muted-foreground">Revenue Potential</p>
          </div>
        </div>

        {/* Today's Progress */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Today's HOT Lead Actions</span>
            <span className="text-sm text-muted-foreground">
              {metrics?.actionedToday || 0} / {(metrics?.actionedToday || 0) + (metrics?.pendingToday || 0)} actioned
            </span>
          </div>
          <Progress 
            value={
              ((metrics?.actionedToday || 0) / 
              Math.max(1, (metrics?.actionedToday || 0) + (metrics?.pendingToday || 0))) * 100
            } 
            className="h-2"
          />
          {(metrics?.pendingToday || 0) > 0 && (
            <p className="text-xs text-amber-600 mt-1">
              ⚠️ {metrics?.pendingToday} HOT leads pending action today
            </p>
          )}
        </div>

        {/* Top Performing Signals */}
        {metrics?.topSignals && metrics.topSignals.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">Best Converting Signals</p>
            <div className="flex flex-wrap gap-2">
              {metrics.topSignals.map((signal, i) => (
                <Badge 
                  key={i} 
                  variant="outline" 
                  className="text-xs"
                >
                  <Zap className="w-3 h-3 mr-1 text-amber-500" />
                  {signal.type.replace(/_/g, ' ')} ({signal.count})
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FounderHotLeadsCard;
