import React, { useEffect, useState } from 'react';
import { useDailyActionPlanner, ActionItem } from '@/hooks/useDailyActionPlanner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { AIDisclaimer } from '@/components/common/AIDisclaimer';
import { 
  Flame, Clock, Phone, Mail, AlertTriangle, Target, 
  RefreshCw, Check, X, ChevronRight, Sparkles, Loader2,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';

const typeConfig: Record<ActionItem['type'], { icon: React.ElementType; color: string; label: string }> = {
  priority: { icon: Flame, color: 'text-destructive', label: '🔥 Priority' },
  time_sensitive: { icon: Clock, color: 'text-warning', label: '⏰ Time-Sensitive' },
  call: { icon: Phone, color: 'text-primary', label: '📞 Calls' },
  follow_up: { icon: Mail, color: 'text-blue-500', label: '📩 Follow-ups' },
  risk: { icon: AlertTriangle, color: 'text-orange-500', label: '⚠️ Risks' },
  opportunity: { icon: Target, color: 'text-green-500', label: '🎯 Opportunities' },
};

const confidenceColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-warning/20 text-warning',
  high: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

interface ActionCardProps {
  action: ActionItem;
  onComplete: (id: string) => void;
  onSnooze: (id: string) => void;
}

const ActionCard: React.FC<ActionCardProps> = ({ action, onComplete, onSnooze }) => {
  const config = typeConfig[action.type];
  const Icon = config.icon;

  return (
    <Card className={cn(
      "transition-all duration-200 hover:shadow-md",
      action.completed && "opacity-50"
    )}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={cn("p-2 rounded-lg bg-muted", config.color)}>
            <Icon className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-sm truncate">{action.title}</h4>
              <Badge variant="outline" className={cn("text-xs", confidenceColors[action.confidence])}>
                {action.confidence}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-2">{action.description}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <Sparkles className="h-3 w-3" />
              <span>{action.reason}</span>
            </div>
            {action.suggestedAction && (
              <div className="flex items-center gap-1 text-xs text-primary">
                <ChevronRight className="h-3 w-3" />
                <span>{action.suggestedAction}</span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={() => onComplete(action.id)}
              disabled={action.completed}
            >
              <Check className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => onSnooze(action.id)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface DailyActionPlannerProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  asSheet?: boolean;
}

export const DailyActionPlanner: React.FC<DailyActionPlannerProps> = ({
  isOpen,
  onOpenChange,
  asSheet = false,
}) => {
  const {
    plan,
    loading,
    error,
    generatePlan,
    markActionComplete,
    snoozeAction,
    getActionsByType,
    progressPercent,
    completedCount,
    totalCount,
  } = useDailyActionPlanner();

  const [activeTab, setActiveTab] = useState('all');

  // Listen for open event
  useEffect(() => {
    const handleOpen = () => {
      onOpenChange?.(true);
      if (!plan && !loading) {
        generatePlan();
      }
    };

    window.addEventListener('open-action-planner', handleOpen);
    return () => window.removeEventListener('open-action-planner', handleOpen);
  }, [plan, loading, generatePlan, onOpenChange]);

  const content = (
    <div className="space-y-4">
      {/* Header with Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span className="font-medium">Today's Progress</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={generatePlan}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Refresh
          </Button>
        </div>
        <Progress value={progressPercent} className="h-2" />
        <p className="text-sm text-muted-foreground">
          {completedCount} of {totalCount} actions completed
        </p>
      </div>

      {/* Summary */}
      {plan?.summary && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3">
            <p className="text-sm">{plan.summary}</p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="p-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={generatePlan} className="mt-2">
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && !plan && (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
          <p className="text-sm text-muted-foreground">Analyzing your data...</p>
        </div>
      )}

      {/* Actions Tabs */}
      {plan && (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 h-auto">
            <TabsTrigger value="all" className="text-xs py-2">All</TabsTrigger>
            <TabsTrigger value="priority" className="text-xs py-2">🔥 Priority</TabsTrigger>
            <TabsTrigger value="call" className="text-xs py-2">📞 Calls</TabsTrigger>
            <TabsTrigger value="risk" className="text-xs py-2">⚠️ Risks</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[400px] mt-4">
            <TabsContent value="all" className="space-y-3 mt-0">
              {plan.actions
                .filter(a => !a.completed)
                .sort((a, b) => a.priority - b.priority)
                .map(action => (
                  <ActionCard
                    key={action.id}
                    action={action}
                    onComplete={markActionComplete}
                    onSnooze={snoozeAction}
                  />
                ))}
            </TabsContent>

            <TabsContent value="priority" className="space-y-3 mt-0">
              {getActionsByType('priority').map(action => (
                <ActionCard
                  key={action.id}
                  action={action}
                  onComplete={markActionComplete}
                  onSnooze={snoozeAction}
                />
              ))}
              {getActionsByType('time_sensitive').map(action => (
                <ActionCard
                  key={action.id}
                  action={action}
                  onComplete={markActionComplete}
                  onSnooze={snoozeAction}
                />
              ))}
            </TabsContent>

            <TabsContent value="call" className="space-y-3 mt-0">
              {getActionsByType('call').map(action => (
                <ActionCard
                  key={action.id}
                  action={action}
                  onComplete={markActionComplete}
                  onSnooze={snoozeAction}
                />
              ))}
              {getActionsByType('follow_up').map(action => (
                <ActionCard
                  key={action.id}
                  action={action}
                  onComplete={markActionComplete}
                  onSnooze={snoozeAction}
                />
              ))}
            </TabsContent>

            <TabsContent value="risk" className="space-y-3 mt-0">
              {getActionsByType('risk').map(action => (
                <ActionCard
                  key={action.id}
                  action={action}
                  onComplete={markActionComplete}
                  onSnooze={snoozeAction}
                />
              ))}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      )}

      {/* AI Disclaimer */}
      {plan && <AIDisclaimer variant="inline" />}
    </div>
  );

  if (asSheet) {
    return (
      <Sheet open={isOpen} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Daily Action Planner
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6">
            {content}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          AI Daily Action Planner
        </CardTitle>
        <CardDescription>
          Your personalized action plan for today
        </CardDescription>
      </CardHeader>
      <CardContent>
        {content}
      </CardContent>
    </Card>
  );
};
