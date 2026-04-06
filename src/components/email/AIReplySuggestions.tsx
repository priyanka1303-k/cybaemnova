import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Wand2, Loader2, Copy, CheckCircle2, MessageSquare, Mail, ArrowRight } from 'lucide-react';
import { useAIEmailSuggestions, type EmailSuggestion } from '@/hooks/useAIEmailSuggestions';
import { useToast } from '@/hooks/use-toast';

interface AIReplySuggestionsProps {
  lastEmail: { subject?: string; from?: string; body?: string } | null;
  leadDetails?: Record<string, any>;
  conversationHistory?: string;
  onUseSuggestion?: (suggestion: EmailSuggestion) => void;
}

const SUGGESTION_LABELS: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  short: { label: 'Quick Reply', icon: <MessageSquare className="w-3.5 h-3.5" />, color: 'bg-primary/10 text-primary' },
  detailed: { label: 'Detailed Reply', icon: <Mail className="w-3.5 h-3.5" />, color: 'bg-accent/80 text-accent-foreground' },
  followup: { label: 'Follow-up', icon: <ArrowRight className="w-3.5 h-3.5" />, color: 'bg-secondary text-secondary-foreground' },
};

const AIReplySuggestions: React.FC<AIReplySuggestionsProps> = ({
  lastEmail,
  leadDetails,
  conversationHistory,
  onUseSuggestion,
}) => {
  const { suggestions, isLoading, generateSuggestions } = useAIEmailSuggestions();
  const [tone, setTone] = useState<'professional' | 'friendly' | 'sales'>('professional');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const handleGenerate = () => {
    if (!lastEmail) {
      toast({ title: 'No email to reply to', variant: 'destructive' });
      return;
    }
    generateSuggestions({ lastEmail, leadDetails, conversationHistory, tone });
  };

  const handleCopy = (suggestion: EmailSuggestion, index: number) => {
    navigator.clipboard.writeText(suggestion.body);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
    toast({ title: 'Reply copied to clipboard' });
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-primary" />
            AI Reply Suggestions
          </CardTitle>
          <div className="flex items-center gap-2">
            <Select value={tone} onValueChange={(v: any) => setTone(v)}>
              <SelectTrigger className="h-7 w-[120px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="professional">Professional</SelectItem>
                <SelectItem value="friendly">Friendly</SelectItem>
                <SelectItem value="sales">Sales-focused</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1.5"
              onClick={handleGenerate}
              disabled={isLoading || !lastEmail}
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              {isLoading ? 'Generating...' : 'Suggest Replies'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {suggestions.length === 0 && !isLoading && (
          <p className="text-xs text-muted-foreground text-center py-4">
            Click "Suggest Replies" to get AI-powered response suggestions
          </p>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-6 gap-2 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Analyzing context & generating replies...</span>
          </div>
        )}

        {suggestions.map((suggestion, index) => {
          const meta = SUGGESTION_LABELS[suggestion.type] || SUGGESTION_LABELS.short;
          return (
            <Card key={index} className="border-border/40">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className={`text-[10px] gap-1 ${meta.color}`}>
                    {meta.icon}
                    {meta.label}
                  </Badge>
                  <div className="flex gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[10px] gap-1"
                      onClick={() => handleCopy(suggestion, index)}
                    >
                      {copiedIndex === index ? (
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedIndex === index ? 'Copied' : 'Copy'}
                    </Button>
                    {onUseSuggestion && (
                      <Button
                        variant="default"
                        size="sm"
                        className="h-6 text-[10px] gap-1"
                        onClick={() => onUseSuggestion(suggestion)}
                      >
                        Use This
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs font-medium">{suggestion.subject}</p>
                <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-4">
                  {suggestion.body}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default AIReplySuggestions;
