import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, DollarSign, TrendingUp, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useCommissions } from '@/hooks/useCommissions';
import { useClientFeedback } from '@/hooks/useClientFeedback';
import { Progress } from '@/components/ui/progress';

interface CommissionSummaryProps {
  userId: string;
}

export const CommissionSummaryCard: React.FC<CommissionSummaryProps> = ({ userId }) => {
  const { getCommissionSummary, isLoading } = useCommissions();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const summary = getCommissionSummary(userId, currentMonth);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <DollarSign className="h-5 w-5 text-green-500" />
            Commission Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-green-200 dark:border-green-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <DollarSign className="h-5 w-5 text-green-500" />
          Commission Summary
          <Badge variant="outline" className="ml-auto">{currentMonth}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20">
              <div className="text-sm text-muted-foreground">Total Estimated</div>
              <div className="text-2xl font-bold text-green-600">₹{summary.totalCommission.toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-lg bg-muted">
              <div className="text-sm text-muted-foreground">Deals This Month</div>
              <div className="text-2xl font-bold">{summary.dealsCount}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Approved</span>
              <span className="font-medium text-green-600">₹{summary.approvedCommission.toLocaleString()}</span>
            </div>
            <Progress value={summary.totalCommission > 0 ? (summary.approvedCommission / summary.totalCommission) * 100 : 0} className="h-2" />
          </div>

          <div className="flex items-center justify-between pt-2 border-t text-sm">
            <span className="text-muted-foreground">Pending Approval</span>
            <span className="font-medium text-yellow-600">₹{summary.pendingCommission.toLocaleString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const CSATNPSSummaryCard: React.FC = () => {
  const { analytics, isLoading } = useClientFeedback();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            Customer Satisfaction
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const getNPSColor = (score: number) => {
    if (score >= 50) return 'text-green-600';
    if (score >= 0) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getCSATColor = (score: number) => {
    if (score >= 4) return 'text-green-600';
    if (score >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Card className="border-blue-200 dark:border-blue-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5 text-blue-500" />
          Customer Satisfaction
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-muted text-center">
              <div className="text-sm text-muted-foreground mb-1">CSAT Score</div>
              <div className={`text-3xl font-bold ${getCSATColor(analytics.avgCsat)}`}>
                {analytics.avgCsat.toFixed(1)}
              </div>
              <div className="text-xs text-muted-foreground">out of 5</div>
            </div>
            <div className="p-3 rounded-lg bg-muted text-center">
              <div className="text-sm text-muted-foreground mb-1">NPS Score</div>
              <div className={`text-3xl font-bold ${getNPSColor(analytics.npsScore)}`}>
                {analytics.npsScore > 0 ? '+' : ''}{analytics.npsScore}
              </div>
              <div className="text-xs text-muted-foreground">-100 to +100</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded bg-green-50 dark:bg-green-950/20">
              <ThumbsUp className="h-4 w-4 mx-auto text-green-600 mb-1" />
              <div className="text-lg font-bold text-green-600">{analytics.promoters}</div>
              <div className="text-xs text-muted-foreground">Promoters</div>
            </div>
            <div className="p-2 rounded bg-yellow-50 dark:bg-yellow-950/20">
              <div className="text-lg font-bold text-yellow-600">{analytics.totalFeedback - analytics.promoters - analytics.detractors}</div>
              <div className="text-xs text-muted-foreground">Passives</div>
            </div>
            <div className="p-2 rounded bg-red-50 dark:bg-red-950/20">
              <ThumbsDown className="h-4 w-4 mx-auto text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{analytics.detractors}</div>
              <div className="text-xs text-muted-foreground">Detractors</div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t text-sm">
            <span className="text-muted-foreground">Total Feedback</span>
            <span className="font-medium">{analytics.totalFeedback} responses</span>
          </div>
          {analytics.lowRatedCount > 0 && (
            <div className="text-xs text-red-600">
              ⚠️ {analytics.lowRatedCount} low-rated projects need attention
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
