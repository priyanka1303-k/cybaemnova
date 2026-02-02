import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Flame, 
  ThermometerSun, 
  Snowflake, 
  RefreshCw,
  Linkedin,
  Briefcase,
  Globe,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useUnifiedIntent } from '@/hooks/useUnifiedIntent';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface UnifiedIntentScoreCardProps {
  prospectId: string;
}

const UnifiedIntentScoreCard: React.FC<UnifiedIntentScoreCardProps> = ({ prospectId }) => {
  const { intentScore, isLoadingScore, calculateScore, isCalculating, scoringConfig } = useUnifiedIntent(prospectId);

  const getIntentIcon = (level: string) => {
    switch (level) {
      case 'hot': return <Flame className="w-5 h-5 text-red-500" />;
      case 'warm': return <ThermometerSun className="w-5 h-5 text-amber-500" />;
      default: return <Snowflake className="w-5 h-5 text-blue-400" />;
    }
  };

  const getIntentColor = (level: string) => {
    switch (level) {
      case 'hot': return 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-400';
      case 'warm': return 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400';
      default: return 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-red-600 dark:text-red-400';
    if (score >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-blue-600 dark:text-blue-400';
  };

  if (isLoadingScore) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Unified Buying Intent
          </CardTitle>
          <Button 
            size="sm" 
            variant="ghost"
            onClick={() => calculateScore(prospectId)}
            disabled={isCalculating}
          >
            <RefreshCw className={`w-3 h-3 ${isCalculating ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {intentScore ? (
          <>
            {/* Main Score Display */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <div className="flex items-center gap-3">
                {getIntentIcon(intentScore.intent_level)}
                <div>
                  <p className={`text-3xl font-bold ${getScoreColor(intentScore.unified_score)}`}>
                    {intentScore.unified_score}
                  </p>
                  <p className="text-xs text-muted-foreground">Intent Score</p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className={getIntentColor(intentScore.intent_level)}>
                  {intentScore.intent_level.toUpperCase()} {intentScore.intent_level === 'hot' && '🔥'}
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  {intentScore.confidence_percent}% confidence
                </p>
              </div>
            </div>

            {/* Component Scores */}
            <div className="space-y-3">
              <p className="text-xs font-medium text-muted-foreground uppercase">Signal Breakdown</p>
              
              <TooltipProvider>
                {/* LinkedIn Score */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <Linkedin className="w-3.5 h-3.5 text-blue-600" />
                      <span>LinkedIn Signals</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <span className="text-muted-foreground">({scoringConfig?.linkedin_weight || 40}%)</span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Hiring activity, employee growth, role changes</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <span className="font-medium">{intentScore.linkedin_score}/100</span>
                  </div>
                  <Progress value={intentScore.linkedin_score} className="h-1.5" />
                </div>

                {/* Job Portal Score */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-purple-600" />
                      <span>Job Portal Signals</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <span className="text-muted-foreground">({scoringConfig?.job_portal_weight || 35}%)</span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>IT/DevOps/Cloud/Security job postings</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <span className="font-medium">{intentScore.job_portal_score}/100</span>
                  </div>
                  <Progress value={intentScore.job_portal_score} className="h-1.5" />
                </div>

                {/* Website Score */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-green-600" />
                      <span>Website Signals</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <span className="text-muted-foreground">({scoringConfig?.website_weight || 25}%)</span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Page visits, pricing views, form activity</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <span className="font-medium">{intentScore.website_score}/100</span>
                  </div>
                  <Progress value={intentScore.website_score} className="h-1.5" />
                </div>
              </TooltipProvider>
            </div>

            <Separator />

            {/* Top Contributing Signals */}
            {intentScore.top_signals && intentScore.top_signals.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Top Signals</p>
                <div className="space-y-1.5">
                  {intentScore.top_signals.slice(0, 4).map((rawSignal, i) => {
                    const signal = rawSignal as { type?: string; title?: string; weight?: number };
                    return (
                      <div key={i} className="flex items-center justify-between text-xs p-2 rounded bg-muted/30">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-3 h-3 text-green-500" />
                          <span className="truncate max-w-[200px]">{signal.title || 'Signal'}</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">
                          +{signal.weight || 0}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Last Signal Info */}
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>{intentScore.signals_count} total signals detected</span>
              {intentScore.last_signal_detected_at && (
                <span>
                  Last: {new Date(intentScore.last_signal_detected_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <AlertCircle className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">No intent data available</p>
            <Button 
              size="sm" 
              variant="outline" 
              className="mt-3"
              onClick={() => calculateScore(prospectId)}
              disabled={isCalculating}
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${isCalculating ? 'animate-spin' : ''}`} />
              Calculate Score
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default UnifiedIntentScoreCard;
