import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Phone, Mail, CalendarCheck, MessageSquare, AlertTriangle,
  TrendingUp, Clock, Sparkles, ArrowRight, CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAINextBestAction, AIAction } from '@/hooks/useAINextBestAction';

const actionIcons: Record<string, React.ReactNode> = {
  call: <Phone className="h-4 w-4" />,
  email: <Mail className="h-4 w-4" />,
  follow_up: <CalendarCheck className="h-4 w-4" />,
  meeting: <CalendarCheck className="h-4 w-4" />,
  note: <MessageSquare className="h-4 w-4" />,
  escalate: <AlertTriangle className="h-4 w-4" />,
  upsell: <TrendingUp className="h-4 w-4" />,
};

const urgencyColors: Record<string, string> = {
  high: 'bg-destructive/10 text-destructive border-destructive/30',
  medium: 'bg-amber-500/10 text-amber-600 border-amber-300 dark:text-amber-400',
  low: 'bg-muted text-muted-foreground border-border',
};

interface AINextBestActionProps {
  entityType: 'lead' | 'deal' | 'prospect' | 'client';
  entityId: string;
  entityData?: Record<string, any>;
  compact?: boolean;
}

const AINextBestAction: React.FC<AINextBestActionProps> = ({ entityType, entityId, entityData, compact }) => {
  const { actions, isLoading, dismiss } = useAINextBestAction(entityType, entityId, entityData);

  if (isLoading) {
    return (
      <Card className="border-dashed">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!actions.length) return null;

  if (compact) {
    const top = actions[0];
    return (
      <div className={cn(
        'flex items-center gap-2 rounded-md border px-3 py-2 text-xs',
        urgencyColors[top.urgency]
      )}>
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium">{top.title}</span>
        <ArrowRight className="h-3 w-3 ml-auto shrink-0 opacity-60" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          AI Recommended Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {actions.map((action, idx) => (
          <div
            key={idx}
            className={cn(
              'rounded-lg border p-3 transition-colors hover:bg-accent/50',
              urgencyColors[action.urgency]
            )}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                {actionIcons[action.type] || <Clock className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{action.title}</span>
                  <Badge variant="outline" className="text-[10px] h-4 capitalize">{action.urgency}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{action.reason}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 opacity-50 hover:opacity-100"
                onClick={() => dismiss(idx)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default AINextBestAction;
