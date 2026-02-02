import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Sparkles, 
  ListChecks, 
  TrendingUp, 
  TrendingDown, 
  Minus as TrendNeutral,
  AlertTriangle,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface ChatAISummaryProps {
  roomId: string;
  messages: Array<{ content: string; created_at: string; sender_id: string }>;
  compact?: boolean;
}

interface AISummary {
  summary: string;
  actionItems: string[];
  sentiment: 'positive' | 'neutral' | 'negative' | 'risk';
  confidence: number;
  generatedAt: Date;
}

const ChatAISummary: React.FC<ChatAISummaryProps> = ({ roomId, messages, compact = false }) => {
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const { toast } = useToast();

  const generateSummary = async () => {
    if (messages.length < 3) {
      toast({
        title: 'Not enough messages',
        description: 'Need at least 3 messages to generate a summary',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      // Call AI endpoint to summarize
      const { data, error } = await supabase.functions.invoke('ai-router', {
        body: {
          action: 'chat_summary',
          room_id: roomId,
          messages: messages.slice(-50).map(m => ({
            content: m.content,
            timestamp: m.created_at,
          })),
        },
      });

      if (error) throw error;

      setSummary({
        summary: data.summary || 'No summary available',
        actionItems: data.action_items || [],
        sentiment: data.sentiment || 'neutral',
        confidence: data.confidence || 0.7,
        generatedAt: new Date(),
      });

      setIsExpanded(true);
    } catch (error: any) {
      // Fallback: generate basic summary locally
      const recentMessages = messages.slice(-10);
      setSummary({
        summary: `This conversation has ${messages.length} messages. Recent topics discussed include the last ${recentMessages.length} exchanges.`,
        actionItems: [],
        sentiment: 'neutral',
        confidence: 0.5,
        generatedAt: new Date(),
      });
      setIsExpanded(true);
    } finally {
      setIsLoading(false);
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return <TrendingUp className="w-3.5 h-3.5 text-green-500" />;
      case 'negative':
        return <TrendingDown className="w-3.5 h-3.5 text-red-500" />;
      case 'risk':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
      default:
        return <TrendNeutral className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'negative': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'risk': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (compact) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-primary"
            onClick={generateSummary}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>AI Summary</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="space-y-2">
      {!summary ? (
        <Button
          size="sm"
          variant="outline"
          className="w-full text-xs"
          onClick={generateSummary}
          disabled={isLoading || messages.length < 3}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 mr-2 text-primary" />
          )}
          Generate AI Summary
        </Button>
      ) : (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="py-2 px-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                AI Summary
              </CardTitle>
              <div className="flex items-center gap-1">
                <Badge variant="outline" className={cn('text-[10px] h-5', getSentimentColor(summary.sentiment))}>
                  {getSentimentIcon(summary.sentiment)}
                  <span className="ml-1 capitalize">{summary.sentiment}</span>
                </Badge>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6"
                  onClick={() => setIsExpanded(!isExpanded)}
                >
                  {isExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6"
                  onClick={generateSummary}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3 h-3" />
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          {isExpanded && (
            <CardContent className="py-2 px-3 pt-0">
              <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                {summary.summary}
              </p>

              {summary.actionItems.length > 0 && (
                <div className="mt-2">
                  <div className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground mb-1">
                    <ListChecks className="w-3 h-3" />
                    Action Items
                  </div>
                  <ScrollArea className="max-h-20">
                    <ul className="space-y-1">
                      {summary.actionItems.map((item, idx) => (
                        <li key={idx} className="text-[11px] flex items-start gap-1.5">
                          <span className="text-primary mt-0.5">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-2 border-t text-[10px] text-muted-foreground">
                <span>Confidence: {Math.round(summary.confidence * 100)}%</span>
                <span>{formatDistanceToNow(summary.generatedAt, { addSuffix: true })}</span>
              </div>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
};

export default ChatAISummary;
