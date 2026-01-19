import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAIConfiguration } from '@/hooks/useAIConfiguration';
import { AIDisclaimer } from '@/components/common/AIDisclaimer';
import { toast } from 'sonner';
import { 
  Brain, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  Lightbulb
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface AIInsight {
  id: string;
  insight_type: string;
  title: string;
  summary: string;
  details: Record<string, any> | null;
  recommendations: Record<string, any>[] | null;
  confidence_score: number | null;
  priority: string | null;
  status: string | null;
  created_at: string;
}

const useInsights = () => {
  const queryClient = useQueryClient();

  const { data: insights = [], isLoading } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_insights')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as AIInsight[];
    },
  });

  const generateInsight = useMutation({
    mutationFn: async (insightType: string) => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('ai-business-insights', {
        body: { insightType },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
      toast.success('AI insight generated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to generate insight: ${error.message}`);
    },
  });

  const updateInsightStatus = useMutation({
    mutationFn: async ({ insightId, status, actionTaken }: { 
      insightId: string; 
      status: string; 
      actionTaken?: string;
    }) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;

      const { error } = await supabase
        .from('ai_insights')
        .update({
          status: status as 'dismissed' | 'actioned' | 'viewed',
          action_taken: actionTaken,
          actioned_at: new Date().toISOString(),
          actioned_by: userId,
        })
        .eq('id', insightId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
    },
  });

  const activeInsights = insights.filter(i => i.status === 'active' || i.status === 'pending');

  return { activeInsights, isLoading, generateInsight, updateInsightStatus };
};

const getInsightIcon = (type: string) => {
  switch (type) {
    case 'sales_performance':
      return <TrendingUp className="h-4 w-4" />;
    case 'service_profitability':
      return <DollarSign className="h-4 w-4" />;
    case 'weekly_summary':
      return <Calendar className="h-4 w-4" />;
    case 'pipeline_risk':
    case 'exit_risk':
      return <AlertTriangle className="h-4 w-4" />;
    default:
      return <Lightbulb className="h-4 w-4" />;
  }
};

const getPriorityColor = (priority: string | null): "destructive" | "secondary" | "outline" => {
  switch (priority) {
    case 'high':
      return 'destructive';
    case 'medium':
    case 'low':
      return 'secondary';
    default:
      return 'outline';
  }
};

const getConfidenceBadge = (score: number | null) => {
  if (!score) return null;
  const percentage = Math.round(score * 100);
  const isLowConfidence = score < 0.6;
  
  return (
    <Badge 
      variant={isLowConfidence ? 'destructive' : 'outline'} 
      className="text-xs"
    >
      {isLowConfidence && '⚠️ '}
      {percentage}% confidence
    </Badge>
  );
};

export const AIInsightsCard: React.FC = () => {
  const { activeInsights, isLoading, generateInsight, updateInsightStatus } = useInsights();
  const { configurations } = useAIConfiguration();

  const enabledFeatures = configurations.filter(c => c.is_enabled);
  const insightTypes = [
    { key: 'sales_performance', label: 'Sales Performance' },
    { key: 'service_profitability', label: 'Service Profitability' },
    { key: 'weekly_summary', label: 'Weekly Summary' },
    { key: 'pipeline_risk', label: 'Pipeline Risk' },
    { key: 'exit_risk', label: 'Exit Risk' },
  ].filter(t => enabledFeatures.some(f => f.feature_key === t.key));

  const handleGenerateInsight = async (type: string) => {
    await generateInsight.mutateAsync(type);
  };

  const handleDismiss = async (insightId: string) => {
    await updateInsightStatus.mutateAsync({ 
      insightId, 
      status: 'dismissed',
      actionTaken: 'User dismissed'
    });
  };

  const handleAcknowledge = async (insightId: string) => {
    await updateInsightStatus.mutateAsync({ 
      insightId, 
      status: 'actioned',
      actionTaken: 'User acknowledged'
    });
  };

  if (enabledFeatures.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">AI Insights</CardTitle>
        </div>
        <div className="flex gap-1">
          {insightTypes.slice(0, 2).map((type) => (
            <Button
              key={type.key}
              variant="ghost"
              size="sm"
              onClick={() => handleGenerateInsight(type.key)}
              disabled={generateInsight.isPending}
              className="text-xs"
            >
              {generateInsight.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <AIDisclaimer />
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : activeInsights.length === 0 ? (
          <div className="text-center py-6">
            <Brain className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">No active insights</p>
            <div className="flex flex-wrap gap-2 justify-center mt-3">
              {insightTypes.map((type) => (
                <Button
                  key={type.key}
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateInsight(type.key)}
                  disabled={generateInsight.isPending}
                >
                  Generate {type.label}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <ScrollArea className="h-[300px] mt-3">
            <div className="space-y-3">
              {activeInsights.map((insight) => (
                <div 
                  key={insight.id}
                  className="p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {getInsightIcon(insight.insight_type)}
                      <span className="font-medium text-sm">{insight.title}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {insight.priority && (
                        <Badge variant={getPriorityColor(insight.priority)}>
                          {insight.priority}
                        </Badge>
                      )}
                      {getConfidenceBadge(insight.confidence_score)}
                    </div>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-2">
                    {insight.summary}
                  </p>
                  
                  {insight.recommendations && insight.recommendations.length > 0 && (
                    <div className="mt-2 mb-2">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Recommendations:</p>
                      <ul className="text-xs space-y-1">
                        {(insight.recommendations as any[]).slice(0, 2).map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-1">
                            <ArrowRight className="h-3 w-3 mt-0.5 text-primary" />
                            <span>{typeof rec === 'string' ? rec : rec.action || rec.recommendation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mt-2 pt-2 border-t">
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(insight.created_at), { addSuffix: true })}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDismiss(insight.id)}
                        className="h-7 px-2"
                      >
                        <XCircle className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleAcknowledge(insight.id)}
                        className="h-7 px-2"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};
