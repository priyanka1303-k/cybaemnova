import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, Award, TrendingUp } from 'lucide-react';
import { useEfficiencyScores } from '@/hooks/useEfficiencyScores';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';

export const EfficiencyScoresCard: React.FC = () => {
  const { salesEfficiencyScores, deliveryEfficiencyScores, isLoading } = useEfficiencyScores();

  if (isLoading) {
    return (
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Efficiency Scores
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const getRankBadge = (rank: string) => {
    switch (rank) {
      case 'Top Performer':
        return <Badge className="bg-success text-success-foreground">Top Performer</Badge>;
      case 'Needs Improvement':
        return <Badge variant="destructive">Needs Improvement</Badge>;
      default:
        return <Badge variant="secondary">Average</Badge>;
    }
  };

  return (
    <TooltipProvider>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Efficiency */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              Sales Efficiency Scores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sales Executive</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead className="text-center">Conversion</TableHead>
                  <TableHead className="text-center">Rank</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salesEfficiencyScores.map((score) => (
                  <TableRow key={score.userId}>
                    <TableCell className="font-medium">{score.userName}</TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center gap-2">
                            <Progress value={score.efficiencyScore} className="w-16" />
                            <span className="text-sm font-semibold">{score.efficiencyScore}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Avg Closure: {score.avgClosureTimeHours}h</p>
                          <p>Revenue: ₹{score.revenueGenerated.toLocaleString()}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell className="text-center">{score.conversionRate}%</TableCell>
                    <TableCell className="text-center">{getRankBadge(score.rank)}</TableCell>
                  </TableRow>
                ))}
                {salesEfficiencyScores.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No sales data available
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Delivery Efficiency */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="h-5 w-5 text-primary" />
              Delivery Efficiency Scores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Delivery User</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead className="text-center">SLA Compliance</TableHead>
                  <TableHead className="text-center">Rank</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deliveryEfficiencyScores.map((score) => (
                  <TableRow key={score.userId}>
                    <TableCell className="font-medium">{score.userName}</TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center gap-2">
                            <Progress value={score.efficiencyScore} className="w-16" />
                            <span className="text-sm font-semibold">{score.efficiencyScore}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Avg Delivery: {score.avgDeliveryTimeHours}h</p>
                          <p>Delayed: {score.delayedCount}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={score.slaCompliancePercent >= 80 ? 'default' : 'secondary'}>
                        {score.slaCompliancePercent}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">{getRankBadge(score.rank)}</TableCell>
                  </TableRow>
                ))}
                {deliveryEfficiencyScores.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No delivery data available
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
};
