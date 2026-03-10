import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Brain, Sparkles, ArrowRight, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface AIConversationSummaryProps {
  entityType: 'lead' | 'prospect' | 'deal';
  entityId: string;
  entityName: string;
  comments?: Array<{ content: string; created_at: string; user_name?: string }>;
  notes?: string;
  status?: string;
}

interface AISummary {
  summary: string;
  nextActions: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  keyTopics: string[];
}

export const AIConversationSummary: React.FC<AIConversationSummaryProps> = ({
  entityType,
  entityId,
  entityName,
  comments = [],
  notes,
  status,
}) => {
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSummary = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('ai-conversation-summary', {
        body: {
          entityType,
          entityId,
          entityName,
          comments: comments.map(c => ({
            content: c.content,
            date: c.created_at,
            author: c.user_name || 'User',
          })),
          notes,
          status,
        },
      });

      if (fnError) throw fnError;
      if (data?.error) {
        if (data.error.includes('Rate limit') || data.error.includes('429')) {
          setError('AI is busy right now. Please try again in a moment.');
        } else if (data.error.includes('Payment') || data.error.includes('402')) {
          setError('AI credits exhausted. Please add credits to continue.');
        } else {
          setError(data.error);
        }
        return;
      }
      
      setSummary(data);
    } catch (e: any) {
      console.error('AI summary error:', e);
      setError(e.message || 'Failed to generate summary');
    } finally {
      setIsLoading(false);
    }
  };

  const sentimentColor = summary?.sentiment === 'positive' 
    ? 'bg-green-500/10 text-green-700 border-green-200'
    : summary?.sentiment === 'negative'
    ? 'bg-destructive/10 text-destructive border-destructive/20'
    : 'bg-muted text-muted-foreground';

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Brain className="w-4 h-4 text-primary" />
            AI Conversation Summary
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={generateSummary}
            disabled={isLoading}
            className="h-7 text-xs"
          >
            {isLoading ? (
              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            ) : summary ? (
              <RefreshCw className="w-3 h-3 mr-1" />
            ) : (
              <Sparkles className="w-3 h-3 mr-1" />
            )}
            {summary ? 'Refresh' : 'Generate'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            Analyzing conversations...
          </div>
        )}

        {!summary && !isLoading && !error && (
          <p className="text-sm text-muted-foreground py-2">
            Click Generate to get an AI-powered summary of all conversations and suggested next actions.
          </p>
        )}

        {summary && !isLoading && (
          <div className="space-y-3">
            {/* Sentiment & Topics */}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={`text-xs ${sentimentColor}`}>
                {summary.sentiment === 'positive' ? '😊' : summary.sentiment === 'negative' ? '😟' : '😐'}{' '}
                {summary.sentiment}
              </Badge>
              {summary.keyTopics.map((topic, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {topic}
                </Badge>
              ))}
            </div>

            {/* Summary */}
            <p className="text-sm text-foreground leading-relaxed">
              {summary.summary}
            </p>

            {/* Next Actions */}
            {summary.nextActions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Suggested Next Actions
                </p>
                {summary.nextActions.map((action, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <ArrowRight className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                    <span>{action}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
