/**
 * useAPIOrchestration
 *
 * React hook wrapping the APIGatewayService for use in components.
 * Provides:
 *  - Gateway validation + context
 *  - Feature event dispatch
 *  - Webhook management
 *  - Bulk operations
 *  - AI module calls
 *  - Rate limit status
 */

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { apiGateway, GatewayContext, WebhookSubscription, BulkOperation, FeatureEvent } from "@/lib/apiGateway";
import { useToast } from "@/hooks/use-toast";

// ─── Validate + get gateway context ──────────────────────────────────────────
export const useGatewayContext = () => {
  return useQuery({
    queryKey: ["gateway-context"],
    queryFn: async (): Promise<GatewayContext | null> => {
      const result = await apiGateway.validate();
      if (!result.success || !result.context) return null;
      return result.context;
    },
    staleTime: 30_000, // Re-validate every 30s
    retry: false,
  });
};

// ─── Rate limit status ────────────────────────────────────────────────────────
export const useRateLimitStatus = () => {
  return useQuery({
    queryKey: ["rate-limit-status"],
    queryFn: async () => {
      const result = await apiGateway.getRateLimitStatus();
      return result.data;
    },
    refetchInterval: 60_000,
  });
};

// ─── Feature event dispatch ───────────────────────────────────────────────────
export const useFeatureEventDispatch = () => {
  const dispatchEvent = useCallback(async (event: FeatureEvent) => {
    await apiGateway.dispatchEvent(event);
  }, []);

  return { dispatchEvent };
};

// ─── Webhook management ───────────────────────────────────────────────────────
export const useWebhookManagement = (tenantId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: webhooks = [], isLoading } = useQuery({
    queryKey: ["webhooks", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("webhook_subscriptions")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!tenantId,
  });

  const subscribe = useMutation({
    mutationFn: async (sub: WebhookSubscription) => {
      const result = await apiGateway.subscribeWebhook(sub);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    onSuccess: () => {
      toast({ title: "Webhook subscribed", description: "Webhook subscription created." });
      queryClient.invalidateQueries({ queryKey: ["webhooks"] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    },
  });

  const unsubscribe = useMutation({
    mutationFn: async (subscriptionId: string) => {
      const result = await apiGateway.unsubscribeWebhook(subscriptionId);
      if (!result.success) throw new Error(result.error);
    },
    onSuccess: () => {
      toast({ title: "Webhook removed" });
      queryClient.invalidateQueries({ queryKey: ["webhooks"] });
    },
  });

  const { data: deliveryLogs = [] } = useQuery({
    queryKey: ["webhook-delivery-logs", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("webhook_delivery_logs")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!tenantId,
  });

  return { webhooks, isLoading, subscribe, unsubscribe, deliveryLogs };
};

// ─── Bulk operations ──────────────────────────────────────────────────────────
export const useBulkOperations = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<{ total: number; done: number } | null>(null);

  const execute = useMutation({
    mutationFn: async (operation: BulkOperation) => {
      setProgress({ total: operation.records.length, done: 0 });
      const result = await apiGateway.executeBulkOperation(operation);
      if (!result.success && !result.data) throw new Error(result.error);
      return result.data as { success: number; failed: number; errors: string[] };
    },
    onSuccess: (data, variables) => {
      setProgress(null);
      toast({
        title: "Bulk operation complete",
        description: `${data.success} succeeded, ${data.failed} failed`,
        variant: data.failed > 0 ? "destructive" : "default",
      });
      queryClient.invalidateQueries({ queryKey: [variables.entity_type] });
    },
    onError: (err: Error) => {
      setProgress(null);
      toast({ title: "Bulk operation failed", description: err.message, variant: "destructive" });
    },
  });

  const { data: bulkLogs = [] } = useQuery({
    queryKey: ["bulk-operation-logs"],
    queryFn: async () => {
      const { data } = await supabase
        .from("bulk_operation_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      return data || [];
    },
  });

  return { execute, progress, bulkLogs };
};

// ─── AI orchestration APIs ────────────────────────────────────────────────────
export const useAIOrchestration = () => {
  const { toast } = useToast();

  const dealCoach = useMutation({
    mutationFn: async ({ dealId, dealData }: { dealId: string; dealData: Record<string, unknown> }) => {
      const result = await apiGateway.getDealCoaching(dealId, dealData);
      if (!result.success) {
        const asGateway = result as import("@/lib/apiGateway").GatewayResponse;
        if (asGateway.upgrade_required) throw new Error("upgrade_required");
        throw new Error(result.error ?? "AI coaching failed");
      }
      return result.data;
    },
    onError: (err: Error) => {
      if (err.message === "upgrade_required") {
        toast({ title: "Upgrade required", description: "AI Deal Coach requires Growth plan or higher.", variant: "destructive" });
      } else {
        toast({ title: "AI coaching failed", description: err.message, variant: "destructive" });
      }
    },
  });

  const revenueForecast = useMutation({
    mutationFn: async (tenantId: string) => {
      const result = await apiGateway.getRevenueForecast(tenantId);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });

  const churnAnalysis = useMutation({
    mutationFn: async ({ clientId, clientData }: { clientId: string; clientData: Record<string, unknown> }) => {
      const result = await apiGateway.getChurnAnalysis(clientId, clientData);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });

  const upsellSuggestions = useMutation({
    mutationFn: async ({ clientId, clientData }: { clientId: string; clientData: Record<string, unknown> }) => {
      const result = await apiGateway.getUpsellSuggestions(clientId, clientData);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });

  const workloadAnalysis = useMutation({
    mutationFn: async (teamData: Record<string, unknown>) => {
      const result = await apiGateway.getWorkloadAnalysis(teamData);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });

  return { dealCoach, revenueForecast, churnAnalysis, upsellSuggestions, workloadAnalysis };
};

// ─── API Request Logs viewer (for admin monitoring) ───────────────────────────
export const useAPIRequestLogs = (tenantId?: string) => {
  return useQuery({
    queryKey: ["api-request-logs", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("api_request_logs")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: !!tenantId,
    refetchInterval: 30_000,
  });
};

// ─── Feature link events (cross-module event viewer) ─────────────────────────
export const useFeatureLinkEvents = (tenantId?: string) => {
  return useQuery({
    queryKey: ["feature-link-events", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data } = await supabase
        .from("feature_link_events")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!tenantId,
  });
};

// ─── Gateway config (admin) ───────────────────────────────────────────────────
export const useGatewayConfig = (tenantId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: config, isLoading } = useQuery({
    queryKey: ["gateway-config", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data } = await supabase
        .from("api_gateway_config")
        .select("*")
        .eq("tenant_id", tenantId)
        .maybeSingle();
      return data;
    },
    enabled: !!tenantId,
  });

  const updateConfig = useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      const { error } = await supabase
        .from("api_gateway_config")
        .update(updates)
        .eq("tenant_id", tenantId!);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Gateway config updated" });
      queryClient.invalidateQueries({ queryKey: ["gateway-config"] });
    },
    onError: (err: Error) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  return { config, isLoading, updateConfig };
};
