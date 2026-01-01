import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, Brain, RefreshCw, TrendingUp, Target, AlertTriangle, Info } from 'lucide-react';
import { useAIInsights } from '@/hooks/useAIInsights';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { AIDisclaimer, ConfidenceBadge, ExplainabilityPanel } from '@/components/common/AIDisclaimer';
import { useGovernance } from '@/hooks/useGovernance';
import { useToast } from '@/hooks/use-toast';

interface AIPredictionCardProps {
  userId: string;
  userName?: string;
}

export const AIPredictionCard: React.FC<AIPredictionCardProps> = ({ userId, userName }) => {
  const { prediction, isLoading, isGenerating, generatePrediction } = useAIInsights(userId);
  const { checkRateLimit, logAIOverride } = useGovernance();
  const { toast } = useToast();
  const [showExplainability, setShowExplainability] = React.useState(false);

  const handleGeneratePrediction = async () => {
    // Check rate limit before generating
    const canProceed = await checkRateLimit('ai_prediction', 5, 300); // 5 requests per 5 minutes
    if (!canProceed) {
      toast({
        title: 'Rate limit exceeded',
        description: 'Please wait a few minutes before generating another prediction.',
        variant: 'destructive',
      });
      return;
    }
    generatePrediction();
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'High':
        return <Badge variant="destructive">High Risk</Badge>;
      case 'Medium':
        return <Badge className="bg-yellow-500">Medium Risk</Badge>;
      case 'Low':
        return <Badge className="bg-green-500">Low Risk</Badge>;
      default:
        return <Badge variant="secondary">{risk}</Badge>;
    }
  };

  const isLowConfidence = prediction && prediction.confidencePercent < 60;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-purple-500" />
            AI Performance Forecast
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <Card className="border-purple-200 dark:border-purple-800">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-purple-500" />
            AI Performance Forecast
            {userName && <span className="text-sm font-normal text-muted-foreground">for {userName}</span>}
          </CardTitle>
          <div className="flex items-center gap-2">
            {prediction && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowExplainability(!showExplainability)}
              >
                <Info className="h-4 w-4" />
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleGeneratePrediction}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span className="ml-2">{prediction ? 'Refresh' : 'Generate'}</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* AI Disclaimer */}
          <AIDisclaimer variant="inline" />

          {prediction ? (
            <div className="space-y-4 mt-4">
              {/* Low Confidence Warning */}
              {isLowConfidence && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800">
                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                  <span className="text-sm text-orange-700 dark:text-orange-300">
                    Low confidence prediction. Use with caution.
                  </span>
                </div>
              )}

              {/* Explainability Panel */}
              {showExplainability && (
                <ExplainabilityPanel
                  factors={[
                    { name: 'Historical Conversion Rate', weight: 35, value: 'Primary' },
                    { name: 'Recent 30-Day Performance', weight: 30, value: 'Active' },
                    { name: 'Closure Speed', weight: 20, value: 'Analyzed' },
                    { name: 'Market Trends', weight: 15, value: 'Factored' },
                  ]}
                  lastUpdated={new Date().toISOString()}
                />
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-muted">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                    Next 7 Days
                  </div>
                  <div className="text-2xl font-bold">{prediction.next7DaysDeals} deals</div>
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                    Next 30 Days
                  </div>
                  <div className="text-2xl font-bold">{prediction.next30DaysDeals} deals</div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-muted">
                <div className="text-sm text-muted-foreground mb-1">Expected Revenue Range</div>
                <div className="text-xl font-semibold">
                  ₹{prediction.expectedRevenueMin.toLocaleString()} - ₹{prediction.expectedRevenueMax.toLocaleString()}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Daily Target Probability</span>
                  <span className="text-sm font-medium">{prediction.dailyTargetProbability}%</span>
                </div>
                <Progress value={prediction.dailyTargetProbability} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Monthly Target Probability</span>
                  <span className="text-sm font-medium">{prediction.monthlyTargetProbability}%</span>
                </div>
                <Progress value={prediction.monthlyTargetProbability} />
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <ConfidenceBadge confidence={prediction.confidencePercent} />
                {getRiskBadge(prediction.riskLevel)}
              </div>

              {prediction.insights && prediction.insights.length > 0 && (
                <div className="pt-2 border-t">
                  <div className="text-sm font-medium mb-2">AI Insights</div>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {prediction.insights.map((insight, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-purple-500">•</span>
                        {insight}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground mt-4">
              <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Click "Generate" to create an AI-powered performance forecast</p>
              <p className="text-xs mt-2">Uses your historical sales data</p>
            </div>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  );
};
