import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import apiGateway from '@/services/apiGateway';

// ─── Background Jobs ────────────────────────────────────────────────────────
export const useBackgroundJobs = () => {
  const { user } = useAuth();

  const { data: jobs = [], isLoading, refetch } = useQuery({
    queryKey: ['background-jobs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('background_jobs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 5000, // Poll every 5s for live updates
    enabled: !!user,
  });

  const enqueueJob = useMutation({
    mutationFn: async ({ jobType, payload }: { jobType: string; payload: any }) => {
      const result = await apiGateway.enqueueJob(jobType, payload);
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    onSuccess: () => {
      toast({ title: 'Job enqueued', description: 'Background job has been queued for processing' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to enqueue job', description: err.message, variant: 'destructive' });
    },
  });

  const stats = {
    total: jobs.length,
    queued: jobs.filter((j: any) => j.status === 'queued').length,
    processing: jobs.filter((j: any) => j.status === 'processing').length,
    completed: jobs.filter((j: any) => j.status === 'completed').length,
    failed: jobs.filter((j: any) => j.status === 'failed').length,
  };

  return { jobs, isLoading, stats, enqueueJob, refetch };
};

// ─── Webhook Subscriptions ──────────────────────────────────────────────────
export const useWebhookSubscriptions = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: webhooks = [], isLoading } = useQuery({
    queryKey: ['webhook-subscriptions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_subscriptions')
        .select('*, webhook_delivery_logs(id, event_type, response_status, created_at)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const createWebhook = useMutation({
    mutationFn: async (payload: { name: string; endpoint_url: string; events: string[]; secret?: string }) => {
      const result = await apiGateway.createWebhook(payload);
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhook-subscriptions'] });
      toast({ title: 'Webhook created', description: 'Your webhook subscription is now active' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to create webhook', description: err.message, variant: 'destructive' });
    },
  });

  const deleteWebhook = useMutation({
    mutationFn: async (id: string) => {
      const result = await apiGateway.deleteWebhook(id);
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhook-subscriptions'] });
      toast({ title: 'Webhook deleted' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to delete webhook', description: err.message, variant: 'destructive' });
    },
  });

  return { webhooks, isLoading, createWebhook, deleteWebhook };
};

// ─── API Request Logs ───────────────────────────────────────────────────────
export const useApiRequestLogs = (limit = 100) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['api-request-logs', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('api_request_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
    refetchInterval: 30000,
  });
};

// ─── Subscription Status ────────────────────────────────────────────────────
export const useGatewaySubscription = () => {
  return useQuery({
    queryKey: ['gateway-subscription'],
    queryFn: async () => {
      const result = await apiGateway.getSubscriptionStatus();
      if (result.error) throw new Error(result.error);
      return (result.data as any) || {};
    },
    staleTime: 5 * 60 * 1000,
  });
};

// ─── Notification Queue ─────────────────────────────────────────────────────
export const useNotificationQueue = () => {
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notification-queue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_queue')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
  });

  const sendNotification = useMutation({
    mutationFn: async (payload: { channel: string; recipient: string; subject?: string; body: string; source_event?: string }) => {
      const result = await apiGateway.sendNotification(payload);
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-queue'] });
      toast({ title: 'Notification queued' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to send notification', description: err.message, variant: 'destructive' });
    },
  });

  const stats = {
    queued: notifications.filter((n: any) => n.status === 'queued').length,
    sent: notifications.filter((n: any) => n.status === 'sent').length,
    failed: notifications.filter((n: any) => n.status === 'failed').length,
  };

  return { notifications, isLoading, stats, sendNotification };
};
