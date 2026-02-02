import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface ActionItem {
  id: string;
  type: 'priority' | 'time_sensitive' | 'call' | 'follow_up' | 'risk' | 'opportunity';
  title: string;
  description: string;
  reason: string;
  confidence: 'low' | 'medium' | 'high';
  entityType?: string;
  entityId?: string;
  suggestedAction?: string;
  dueTime?: string;
  priority: number;
  completed?: boolean;
}

export interface DailyPlan {
  actions: ActionItem[];
  summary: string;
  disclaimer: string;
  generatedAt: string;
  userRole: string;
  isFallback?: boolean;
}

export function useDailyActionPlanner() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatePlan = useCallback(async () => {
    if (!user?.id) {
      setError('User not authenticated');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('ai-daily-planner', {
        body: { userId: user.id },
      });

      if (fnError) throw fnError;

      if (data?.success && data?.data) {
        setPlan(data.data);
        toast({
          title: "Action Plan Generated",
          description: `${data.data.actions?.length || 0} actions identified for today`,
        });
      } else if (data?.error) {
        throw new Error(data.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate action plan';
      setError(message);
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [user?.id, toast]);

  const markActionComplete = useCallback((actionId: string) => {
    setPlan(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        actions: prev.actions.map(action =>
          action.id === actionId ? { ...action, completed: true } : action
        ),
      };
    });
    toast({
      title: "Action Completed",
      description: "Great work! Keep going.",
    });
  }, [toast]);

  const snoozeAction = useCallback((actionId: string) => {
    setPlan(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        actions: prev.actions.filter(action => action.id !== actionId),
      };
    });
    toast({
      title: "Action Snoozed",
      description: "This action will reappear later.",
    });
  }, [toast]);

  const getActionsByType = useCallback((type: ActionItem['type']) => {
    return plan?.actions.filter(a => a.type === type && !a.completed) || [];
  }, [plan]);

  const getPriorityActions = useCallback(() => {
    return plan?.actions
      .filter(a => !a.completed)
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 5) || [];
  }, [plan]);

  const completedCount = plan?.actions.filter(a => a.completed).length || 0;
  const totalCount = plan?.actions.length || 0;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    plan,
    loading,
    error,
    generatePlan,
    markActionComplete,
    snoozeAction,
    getActionsByType,
    getPriorityActions,
    completedCount,
    totalCount,
    progressPercent,
  };
}
