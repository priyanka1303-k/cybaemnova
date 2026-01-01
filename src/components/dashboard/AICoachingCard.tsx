import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Lightbulb, RefreshCw, Zap, Clock, Target, BarChart3, AlertTriangle } from 'lucide-react';
import { useAIInsights, CoachingSuggestion } from '@/hooks/useAIInsights';
import { AIDisclaimer } from '@/components/common/AIDisclaimer';
import { useGovernance } from '@/hooks/useGovernance';
import { useToast } from '@/hooks/use-toast';

interface AICoachingCardProps {
  userId: string;
}

export const AICoachingCard: React.FC<AICoachingCardProps> = ({ userId }) => {
  const { coaching, isLoading, isGenerating, generateCoaching } = useAIInsights(userId);
  const { checkRateLimit } = useGovernance();
  const { toast } = useToast();

  const handleGenerateCoaching = async () => {
    // Check rate limit before generating
    const canProceed = await checkRateLimit('ai_coaching', 3, 600); // 3 requests per 10 minutes
    if (!canProceed) {
      toast({
        title: 'Rate limit exceeded',
        description: 'Please wait a few minutes before generating new coaching suggestions.',
        variant: 'destructive',
      });
      return;
    }
    generateCoaching();
  };

  const getCategoryIcon = (category: CoachingSuggestion['category']) => {
    switch (category) {
      case 'conversion':
        return <Target className="h-4 w-4" />;
      case 'speed':
        return <Zap className="h-4 w-4" />;
      case 'follow-up':
        return <Clock className="h-4 w-4" />;
      case 'service-focus':
        return <BarChart3 className="h-4 w-4" />;
      default:
        return <Lightbulb className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: CoachingSuggestion['priority']) => {
    switch (priority) {
      case 'high':
        return 'border-l-red-500 bg-red-50 dark:bg-red-950/20';
      case 'medium':
        return 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-950/20';
      case 'low':
        return 'border-l-green-500 bg-green-50 dark:bg-green-950/20';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            AI Coaching Suggestions
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-yellow-200 dark:border-yellow-800">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Lightbulb className="h-5 w-5 text-yellow-500" />
          AI Coaching Suggestions
        </CardTitle>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleGenerateCoaching}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span className="ml-2">{coaching ? 'Refresh' : 'Generate'}</span>
        </Button>
      </CardHeader>
      <CardContent>
        {/* AI Disclaimer */}
        <AIDisclaimer variant="inline" />

        {coaching ? (
          <div className="space-y-4 mt-4">
            {/* Strengths & Focus */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                <div className="text-xs text-green-600 dark:text-green-400 font-medium mb-1">Top Strength</div>
                <div className="text-sm font-medium">{coaching.topStrength}</div>
              </div>
              <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800">
                <div className="text-xs text-orange-600 dark:text-orange-400 font-medium mb-1">Focus Area</div>
                <div className="text-sm font-medium">{coaching.focusArea}</div>
              </div>
            </div>

            {/* Suggestions */}
            <div className="space-y-3">
              {coaching.suggestions.map((suggestion, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg border-l-4 ${getPriorityColor(suggestion.priority)}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(suggestion.category)}
                      <span className="font-medium text-sm">{suggestion.title}</span>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={
                        suggestion.priority === 'high' 
                          ? 'text-red-600 border-red-300' 
                          : suggestion.priority === 'medium'
                          ? 'text-yellow-600 border-yellow-300'
                          : 'text-green-600 border-green-300'
                      }
                    >
                      {suggestion.priority}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{suggestion.description}</p>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground text-center pt-2 border-t">
              Suggestions refresh weekly based on your performance
            </p>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground mt-4">
            <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Click "Generate" to get personalized coaching tips</p>
            <p className="text-xs mt-2">AI analyzes your performance patterns</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
