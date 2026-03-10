import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIncentiveEngine, calculateSlabIncentive } from '@/hooks/useIncentiveEngine';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { Calculator, TrendingUp, DollarSign, Target, Sparkles } from 'lucide-react';

const IncentiveSimulator: React.FC = () => {
  const { user } = useAuth();
  const { plans, slabs, targets, getTargetAchievement } = useIncentiveEngine();

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [projectedRevenue, setProjectedRevenue] = useState<string>('');
  const [projectedDeals, setProjectedDeals] = useState<string>('');

  const selectedPlan = plans.find(p => p.id === selectedPlanId);
  const planSlabs = selectedPlan ? slabs.filter(s => s.plan_id === selectedPlan.id) : [];

  // Get user's active target
  const userTargets = targets.filter(t => t.user_id === user?.id && t.is_active);
  const activeTarget = userTargets[0];
  const currentAchievement = activeTarget ? getTargetAchievement(activeTarget) : null;

  const simulation = useMemo(() => {
    if (!selectedPlan || !projectedRevenue) return null;

    const revenue = Number(projectedRevenue);
    const targetAmount = activeTarget?.target_amount || 0;
    const totalRevenue = (currentAchievement?.achieved || 0) + revenue;

    const result = calculateSlabIncentive(totalRevenue, targetAmount, planSlabs, selectedPlan);

    // Scenario analysis
    const scenarios = [0.8, 1.0, 1.2, 1.5].map(multiplier => {
      const scenarioRevenue = revenue * multiplier;
      const scenarioTotal = (currentAchievement?.achieved || 0) + scenarioRevenue;
      const scenarioResult = calculateSlabIncentive(scenarioTotal, targetAmount, planSlabs, selectedPlan);
      return {
        label: `${(multiplier * 100).toFixed(0)}%`,
        revenue: scenarioTotal,
        incentive: scenarioResult.amount,
        slab: scenarioResult.slabLabel,
        pct: scenarioResult.achievementPct,
      };
    });

    return {
      totalRevenue,
      incentive: result.amount,
      slab: result.slabLabel,
      achievementPct: result.achievementPct,
      targetAmount,
      scenarios,
    };
  }, [selectedPlan, projectedRevenue, planSlabs, activeTarget, currentAchievement]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          Incentive Simulator
        </h2>
        <p className="text-sm text-muted-foreground">Estimate incentives based on projected performance</p>
      </div>

      {/* Current Status */}
      {activeTarget && currentAchievement && (
        <Card className="border-muted">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Current Progress</span>
              <Badge variant="outline">{currentAchievement.percentage.toFixed(0)}% achieved</Badge>
            </div>
            <Progress value={Math.min(currentAchievement.percentage, 100)} className="h-2 mb-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Achieved: {activeTarget.target_type === 'deal_count' ? currentAchievement.achieved : formatCurrency(currentAchievement.achieved)}</span>
              <span>Target: {activeTarget.target_type === 'deal_count' ? activeTarget.target_amount : formatCurrency(activeTarget.target_amount)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Simulator Inputs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Simulate Your Earnings
          </CardTitle>
          <CardDescription>Enter projected additional revenue to see estimated incentives</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Incentive Plan</Label>
            <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a plan..." />
              </SelectTrigger>
              <SelectContent>
                {plans.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.plan_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Additional Revenue (₹)</Label>
              <Input
                type="number"
                placeholder="e.g. 500000"
                value={projectedRevenue}
                onChange={e => setProjectedRevenue(e.target.value)}
              />
            </div>
            <div>
              <Label>Additional Deals</Label>
              <Input
                type="number"
                placeholder="e.g. 5"
                value={projectedDeals}
                onChange={e => setProjectedDeals(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {simulation && (
        <>
          <Card className="border-success/30 bg-success/5">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Estimated Incentive</p>
                  <p className="text-xs text-muted-foreground">
                    Slab: {simulation.slab} • Achievement: {simulation.achievementPct.toFixed(0)}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-success">{formatCurrency(simulation.incentive)}</p>
                  <p className="text-xs text-muted-foreground">
                    on {formatCurrency(simulation.totalRevenue)} total revenue
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Scenario Analysis */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Scenario Analysis</CardTitle>
              <CardDescription>What-if analysis at different performance levels</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {simulation.scenarios.map(s => (
                  <div key={s.label} className="p-3 bg-muted/50 rounded-lg text-center">
                    <p className="text-xs text-muted-foreground mb-1">{s.label} of projected</p>
                    <p className="text-sm font-medium">{formatCurrency(s.revenue)}</p>
                    <p className="text-lg font-bold text-primary mt-1">{formatCurrency(s.incentive)}</p>
                    <Badge variant="outline" className="text-[9px] mt-1">{s.pct.toFixed(0)}%</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Slab Breakdown */}
          {planSlabs.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Plan Slab Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {planSlabs.sort((a, b) => a.min_percentage_achievement - b.min_percentage_achievement).map(slab => {
                    const isActive = simulation.achievementPct >= slab.min_percentage_achievement &&
                      (!slab.max_percentage_achievement || simulation.achievementPct <= slab.max_percentage_achievement);
                    return (
                      <div
                        key={slab.id}
                        className={`flex items-center justify-between p-2 rounded-md text-sm ${isActive ? 'bg-primary/10 border border-primary/20' : 'bg-muted/30'}`}
                      >
                        <div className="flex items-center gap-2">
                          {isActive && <Target className="h-3.5 w-3.5 text-primary" />}
                          <span className={isActive ? 'font-medium' : 'text-muted-foreground'}>
                            {slab.label || `${slab.min_percentage_achievement}%${slab.max_percentage_achievement ? ` - ${slab.max_percentage_achievement}%` : '+'}`}
                          </span>
                        </div>
                        <span className={isActive ? 'font-bold text-primary' : 'text-muted-foreground'}>
                          {slab.incentive_percentage > 0 ? `${slab.incentive_percentage}%` : formatCurrency(slab.fixed_bonus)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default IncentiveSimulator;
