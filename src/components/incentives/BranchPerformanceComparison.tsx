import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useClosures } from '@/hooks/useClosures';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { formatCurrency } from '@/lib/formatters';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Building2, Trophy, Loader2 } from 'lucide-react';
import { startOfMonth, endOfMonth } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const BranchPerformanceComparison: React.FC = () => {
  const { tenantId } = useAuth();
  const { closures = [], isLoading: closuresLoading } = useClosures();
  const { targets } = useIncentiveEngine();

  // Fetch branches
  const { data: branches = [] } = useQuery({
    queryKey: ['branches-list', tenantId],
    queryFn: async () => {
      const { data } = await supabase
        .from('branches')
        .select('id, name, city')
        .order('name');
      return data || [];
    },
    enabled: !!tenantId,
  });

  const branchPerformance = useMemo(() => {
    const now = new Date();
    const mStart = startOfMonth(now);
    const mEnd = endOfMonth(now);

    return branches.map(branch => {
      // Closures have branch_id directly
      const branchClosures = closures.filter(c =>
        (c as any).branch_id === branch.id &&
        new Date(c.created_at) >= mStart && new Date(c.created_at) <= mEnd
      );

      const revenue = branchClosures.reduce((sum, c) => sum + (c.amount || 0), 0);
      const deals = branchClosures.length;

      // Get unique sales exec IDs from branch closures
      const branchUserIds = [...new Set(branchClosures.map(c => c.sales_executive_id))];

      const branchTargets = targets.filter(t =>
        branchUserIds.includes(t.user_id) &&
        new Date(t.target_start_date) >= mStart && new Date(t.target_start_date) <= mEnd &&
        t.target_type === 'revenue'
      );
      const totalTarget = branchTargets.reduce((sum, t) => sum + t.target_amount, 0);
      const achievementPct = totalTarget > 0 ? (revenue / totalTarget) * 100 : 0;

      return {
        id: branch.id,
        name: branch.name,
        city: branch.city,
        revenue,
        deals,
        totalTarget,
        achievementPct,
        memberCount: branchUserIds.length,
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [branches, closures, targets]);

  if (closuresLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          Branch Performance Comparison
        </h2>
        <p className="text-sm text-muted-foreground">Compare targets vs achievements across branches</p>
      </div>

      {/* Chart */}
      {branchPerformance.length > 0 && branchPerformance.some(b => b.revenue > 0) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue by Branch (Current Month)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={branchPerformance.filter(b => b.revenue > 0 || b.totalTarget > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => formatCurrency(v)} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Legend />
                <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalTarget" name="Target" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} opacity={0.4} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Branch Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {branchPerformance.map((bp, idx) => (
          <Card key={bp.id} className={idx === 0 && bp.revenue > 0 ? 'border-primary/30' : ''}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {idx === 0 && bp.revenue > 0 && <Trophy className="h-4 w-4 text-yellow-500" />}
                  <span className="font-semibold">{bp.name}</span>
                </div>
                {bp.city && <Badge variant="outline" className="text-[10px]">{bp.city}</Badge>}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Revenue</span>
                  <span className="font-bold">{formatCurrency(bp.revenue)}</span>
                </div>
                {bp.totalTarget > 0 && (
                  <>
                    <Progress value={Math.min(bp.achievementPct, 100)} className="h-2" />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{bp.achievementPct.toFixed(0)}% of target</span>
                      <span>{formatCurrency(bp.totalTarget)}</span>
                    </div>
                  </>
                )}
                <div className="grid grid-cols-2 gap-2 text-center mt-2">
                  <div className="p-1.5 bg-muted/50 rounded">
                    <p className="text-sm font-bold">{bp.deals}</p>
                    <p className="text-[9px] text-muted-foreground">Deals</p>
                  </div>
                  <div className="p-1.5 bg-muted/50 rounded">
                    <p className="text-sm font-bold">{bp.memberCount}</p>
                    <p className="text-[9px] text-muted-foreground">Active Reps</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {branchPerformance.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="py-8 text-center text-muted-foreground">
              <Building2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>No branches configured yet</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BranchPerformanceComparison;
