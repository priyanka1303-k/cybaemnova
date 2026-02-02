import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Brain, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  Clock,
  Building,
  Briefcase,
  Newspaper,
  Target,
  MessageSquare,
  Zap,
} from 'lucide-react';
import { useResearchAgent, ResearchJob } from '@/hooks/useResearchAgent';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface ResearchAgentCardProps {
  prospectId: string;
  companyName?: string;
  className?: string;
}

const ResearchAgentCard: React.FC<ResearchAgentCardProps> = ({
  prospectId,
  companyName,
  className,
}) => {
  const {
    latestResearch,
    hasRunningJob,
    isLoading,
    startResearch,
    isStarting,
  } = useResearchAgent(prospectId);

  const renderJobStatus = (job: ResearchJob) => {
    switch (job.status) {
      case 'queued':
        return (
          <Badge variant="secondary" className="gap-1">
            <Clock className="w-3 h-3" />
            Queued
          </Badge>
        );
      case 'processing':
        return (
          <Badge className="gap-1 bg-blue-500">
            <Loader2 className="w-3 h-3 animate-spin" />
            Processing
          </Badge>
        );
      case 'completed':
        return (
          <Badge className="gap-1 bg-green-500">
            <CheckCircle className="w-3 h-3" />
            Complete
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive" className="gap-1">
            <AlertCircle className="w-3 h-3" />
            Failed
          </Badge>
        );
    }
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-24" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn('border-purple-200 bg-gradient-to-br from-purple-50/50 to-blue-50/50 dark:from-purple-950/20 dark:to-blue-950/20', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="w-4 h-4 text-purple-500" />
            AI Research Agent
          </CardTitle>
          {!hasRunningJob && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => startResearch({ prospectId, depth: 'quick' })}
                disabled={isStarting}
              >
                {isStarting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Zap className="w-4 h-4 mr-1" />
                )}
                Quick
              </Button>
              <Button
                size="sm"
                onClick={() => startResearch({ prospectId, depth: 'deep' })}
                disabled={isStarting}
              >
                {isStarting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Brain className="w-4 h-4 mr-1" />
                )}
                Deep Research
              </Button>
            </div>
          )}
        </div>
        <CardDescription>
          {companyName ? `Research insights for ${companyName}` : 'AI-powered company research'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasRunningJob && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Research in progress...</span>
              <Badge variant="secondary">
                <Loader2 className="w-3 h-3 animate-spin mr-1" />
                Analyzing
              </Badge>
            </div>
            <Progress value={50} className="h-2" />
          </div>
        )}

        {latestResearch && (
          <div className="space-y-4">
            {/* Status Header */}
            <div className="flex items-center justify-between">
              {renderJobStatus(latestResearch)}
              <span className="text-xs text-muted-foreground">
                {latestResearch.completed_at 
                  ? formatDistanceToNow(new Date(latestResearch.completed_at), { addSuffix: true })
                  : 'In progress'
                }
              </span>
            </div>

            {latestResearch.status === 'completed' && (
              <>
                {/* Pain Points */}
                {latestResearch.pain_points_detected?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      Detected Pain Points
                    </h4>
                    <ul className="space-y-1">
                      {latestResearch.pain_points_detected.slice(0, 3).map((point, i) => (
                        <li key={i} className="text-sm text-muted-foreground pl-4 border-l-2 border-amber-200">
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Service Recommendations */}
                {latestResearch.service_recommendations?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <Target className="w-4 h-4 text-green-500" />
                      Recommended Services
                    </h4>
                    <div className="space-y-2">
                      {latestResearch.service_recommendations.slice(0, 3).map((rec, i) => (
                        <div key={i} className="flex items-start justify-between text-sm">
                          <div>
                            <span className="font-medium">{rec.service}</span>
                            <p className="text-xs text-muted-foreground">{rec.reason}</p>
                          </div>
                          <Badge variant="outline" className="ml-2">
                            {rec.confidence}% fit
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Outreach Pitch */}
                {latestResearch.outreach_pitch && (
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <MessageSquare className="w-4 h-4 text-blue-500" />
                      AI-Generated Pitch
                    </h4>
                    <p className="text-sm text-muted-foreground bg-background/50 p-3 rounded-md border">
                      {latestResearch.outreach_pitch}
                    </p>
                  </div>
                )}

                {/* Analysis Sections */}
                <div className="grid grid-cols-3 gap-2">
                  {latestResearch.website_analysis && Object.keys(latestResearch.website_analysis).length > 0 && (
                    <div className="p-2 rounded bg-background/50 border text-center">
                      <Building className="w-4 h-4 mx-auto text-muted-foreground" />
                      <p className="text-xs mt-1">Website</p>
                    </div>
                  )}
                  {latestResearch.job_analysis && Object.keys(latestResearch.job_analysis).length > 0 && (
                    <div className="p-2 rounded bg-background/50 border text-center">
                      <Briefcase className="w-4 h-4 mx-auto text-muted-foreground" />
                      <p className="text-xs mt-1">Jobs</p>
                    </div>
                  )}
                  {latestResearch.news_analysis && Object.keys(latestResearch.news_analysis).length > 0 && (
                    <div className="p-2 rounded bg-background/50 border text-center">
                      <Newspaper className="w-4 h-4 mx-auto text-muted-foreground" />
                      <p className="text-xs mt-1">News</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {latestResearch.status === 'failed' && latestResearch.error_message && (
              <p className="text-sm text-destructive">
                {latestResearch.error_message}
              </p>
            )}
          </div>
        )}

        {!latestResearch && !hasRunningJob && (
          <div className="text-center py-4 text-muted-foreground">
            <Brain className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No research conducted yet</p>
            <p className="text-xs">Click Quick or Deep Research to start</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ResearchAgentCard;
