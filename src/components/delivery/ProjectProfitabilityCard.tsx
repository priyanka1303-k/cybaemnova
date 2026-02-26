import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useProjectProfitability } from '@/hooks/useProjectProfitability';
import { DollarSign, TrendingUp, TrendingDown, Clock, Target } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface ProjectProfitabilityCardProps {
  projectId?: string;
}

const ProjectProfitabilityCard: React.FC<ProjectProfitabilityCardProps> = ({ projectId }) => {
  const { single: data, isLoading } = useProjectProfitability(projectId);

  if (isLoading || !data) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-sm text-muted-foreground">
          {isLoading ? 'Loading profitability...' : 'No profitability data available.'}
        </CardContent>
      </Card>
    );
  }

  const totalHours = Math.round(data.total_minutes / 60 * 10) / 10;
  const billableHours = Math.round(data.billable_minutes / 60 * 10) / 10;
  const isProfitable = data.profit >= 0;
  const budgetUsedPercent = data.estimated_budget > 0
    ? Math.min(Math.round((data.total_cost / data.estimated_budget) * 100), 100)
    : 0;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">Project Profitability</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-lg font-bold">${data.total_revenue.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">Revenue</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-destructive" />
              <div>
                <p className="text-lg font-bold">${data.total_cost.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">Cost</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              {isProfitable ? <TrendingUp className="h-4 w-4 text-green-500" /> : <TrendingDown className="h-4 w-4 text-destructive" />}
              <div>
                <p className={`text-lg font-bold ${isProfitable ? 'text-green-600' : 'text-destructive'}`}>
                  ${Math.abs(data.profit).toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-foreground">{isProfitable ? 'Profit' : 'Loss'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <div>
                <p className={`text-lg font-bold ${data.profit_margin_percent >= 20 ? 'text-green-600' : data.profit_margin_percent >= 0 ? 'text-yellow-600' : 'text-destructive'}`}>
                  {data.profit_margin_percent}%
                </p>
                <p className="text-[10px] text-muted-foreground">Margin</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-lg font-bold">{data.billable_ratio}%</p>
                <p className="text-[10px] text-muted-foreground">Billable Ratio</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {data.estimated_budget > 0 && (
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium">Budget Usage</span>
              <span className="text-xs text-muted-foreground">${data.total_cost.toLocaleString()} / ${data.estimated_budget.toLocaleString()}</span>
            </div>
            <Progress value={budgetUsedPercent} className="h-2" />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground mb-1">Hours Breakdown</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold">{totalHours}h</span>
              <span className="text-xs text-muted-foreground">total</span>
            </div>
            <div className="flex gap-2 mt-1">
              <Badge variant="default" className="text-[10px]">{billableHours}h billable</Badge>
              <Badge variant="secondary" className="text-[10px]">{Math.round((data.total_minutes - data.billable_minutes) / 60 * 10) / 10}h non-billable</Badge>
            </div>
          </CardContent>
        </Card>
        {data.estimated_hours > 0 && (
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground mb-1">Hours vs Estimate</p>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold">{totalHours}h</span>
                <span className="text-xs text-muted-foreground">/ {data.estimated_hours}h estimated</span>
              </div>
              <Progress value={Math.min(Math.round((totalHours / data.estimated_hours) * 100), 100)} className="h-2 mt-2" />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ProjectProfitabilityCard;
