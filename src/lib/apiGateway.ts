/**
 * Unified API Orchestration & Feature Linking Service
 *
 * Central gateway client that wraps all CRM API calls with:
 *  - Auth validation
 *  - Tenant context
 *  - Plan enforcement
 *  - Role validation
 *  - AI access validation
 *  - Rate limiting
 *  - Feature-link event dispatch
 *  - Request logging
 */

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { sendEmail } from "@/lib/sendEmail";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface GatewayContext {
  user_id: string;
  tenant_id: string;
  plan: string;
  module: string;
  is_ai: boolean;
  module_access: ModuleAccessFlags;
  rate_limit: { rpm: number; ai_rpd: number; plan: string };
}

export interface ModuleAccessFlags {
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_execute_ai?: boolean;
}

export interface GatewayResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  status?: number;
  context?: GatewayContext;
  rate_limited?: boolean;
  upgrade_required?: boolean;
}

export interface FeatureEvent {
  event_type: string;
  entity_type?: string;
  entity_id?: string;
  payload?: Record<string, unknown>;
}

export interface WebhookSubscription {
  event_type: string;
  target_url: string;
  secret_key?: string;
  headers?: Record<string, string>;
  retry_count?: number;
}

export interface BulkOperation {
  operation_type: "import" | "update" | "delete" | "assign";
  entity_type: "leads" | "deals" | "tasks" | "projects";
  records: Record<string, unknown>[];
}

// ─── Plan limits (mirrored from edge function) ───────────────────────────────
const _PLAN_AI_LIMITS: Record<string, number> = {
  trial: 100, starter: 200, growth: 500, professional: 1000, enterprise: 5000,
};

// ─── Gateway Client Class ─────────────────────────────────────────────────────
class APIGatewayService {
  private baseUrl: string;

  constructor() {
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    this.baseUrl = `https://${projectId}.supabase.co/functions/v1/api-gateway`;
  }

  // ── Core request method ───────────────────────────────────────────────────
  private async request<T>(
    path: string,
    method: string = "GET",
    body?: unknown
  ): Promise<GatewayResponse<T>> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return { success: false, error: "Not authenticated", status: 401 };
      }

      const res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          "Authorization": `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
          "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await res.json();

      if (res.status === 429) {
        toast.error("Rate limit reached. Please slow down.");
        return { success: false, error: data.error, status: 429, rate_limited: true };
      }

      if (res.status === 402 || data.upgrade_required) {
        return { success: false, error: data.error, status: 402, upgrade_required: true };
      }

      if (!res.ok) {
        return { success: false, error: data.error || "Request failed", status: res.status };
      }

      return { success: true, data: data as T, context: data.context, status: res.status };
    } catch (err) {
      console.error("Gateway request error:", err);
      return { success: false, error: err instanceof Error ? err.message : "Network error", status: 500 };
    }
  }

  // ── Gateway validation (validate auth + plan + role before heavy ops) ─────
  async validate(): Promise<GatewayResponse<{ context: GatewayContext }>> {
    return this.request("/gateway/validate", "GET");
  }

  async getRateLimitStatus() {
    return this.request("/gateway/rate-limit-status", "GET");
  }

  // ── Feature Link Event Dispatch ───────────────────────────────────────────
  async dispatchEvent(event: FeatureEvent): Promise<void> {
    try {
      await this.request("/events/dispatch", "POST", event);
    } catch {
      // Non-blocking — event dispatch failures should not break the main flow
      console.warn("Feature event dispatch failed:", event.event_type);
    }
  }

  // ── Webhook Management ────────────────────────────────────────────────────
  async subscribeWebhook(subscription: WebhookSubscription) {
    return this.request("/webhooks/subscribe", "POST", subscription);
  }

  async unsubscribeWebhook(subscriptionId: string) {
    return this.request("/webhooks/unsubscribe", "POST", { subscription_id: subscriptionId });
  }

  async getWebhooks() {
    const { data } = await supabase
      .from("webhook_subscriptions")
      .select("*")
      .order("created_at", { ascending: false });
    return data || [];
  }

  // ── CRM Core APIs with feature linking ───────────────────────────────────

  // ── CRM mutations (use supabase directly — gateway validates first) ────────
  // Leads
  async createLead(leadData: Record<string, unknown>) {
    const { data, error } = await supabase.from("leads")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(leadData as any).select().single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "lead.created", entity_type: "lead", entity_id: data.id });
    return { success: true, data };
  }

  async convertLead(leadId: string) {
    const { data, error } = await supabase
      .from("leads")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update({ call_status: "won" } as any)
      .eq("id", leadId)
      .select()
      .single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "lead.converted", entity_type: "lead", entity_id: leadId });
    return { success: true, data };
  }

  // Deals
  async createDeal(dealData: Record<string, unknown>) {
    const { data, error } = await supabase.from("closures")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(dealData as any).select().single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "deal.created", entity_type: "deal", entity_id: data.id });
    return { success: true, data };
  }

  async changeDealStage(dealId: string, stage: string) {
    const { data, error } = await supabase
      .from("closures")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update({ payment_status: stage } as any)
      .eq("id", dealId)
      .select()
      .single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "deal.stage_changed", entity_type: "deal", entity_id: dealId, payload: { stage } });
    return { success: true, data };
  }

  async closeDeal(dealId: string, status: "won" | "lost") {
    const { data, error } = await supabase
      .from("closures")
      .update({ payment_status: status === "won" ? "received" : "pending" })
      .eq("id", dealId)
      .select()
      .single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "deal.closed", entity_type: "deal", entity_id: dealId, payload: { status } });
    return { success: true, data };
  }

  // Projects
  async createProject(projectData: Record<string, unknown>) {
    const { data, error } = await supabase.from("projects")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(projectData as any).select().single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "project.created", entity_type: "project", entity_id: data.id });
    return { success: true, data };
  }

  async completeProject(projectId: string) {
    const { data, error } = await supabase
      .from("projects")
      .update({ status: "completed" })
      .eq("id", projectId)
      .select()
      .single();
    if (error) return { success: false, error: error.message };
    void this.dispatchEvent({ event_type: "project.completed", entity_type: "project", entity_id: projectId });
    return { success: true, data };
  }

  // ── AI Module APIs ────────────────────────────────────────────────────────
  private async callAI(task: string, prompt: string, context?: Record<string, unknown>) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return { success: false, error: "Not authenticated" };

    // Validate AI access via gateway first
    const validation = await this.validate();
    if (!validation.success) return validation;
    if (!validation.context?.module_access.can_execute_ai) {
      return { success: false, error: "AI access not permitted for your role", upgrade_required: true };
    }

    const { data, error } = await supabase.functions.invoke("ai-router", {
      body: { task, prompt, context },
    });
    if (error) return { success: false, error: error.message };
    return { success: true, data };
  }

  async getDealCoaching(dealId: string, dealData: Record<string, unknown>) {
    return this.callAI("pitch", `Analyze this deal and provide coaching: ${JSON.stringify(dealData)}`, { deal: dealData, dealId });
  }

  async getRevenueForecast(tenantId: string) {
    return this.callAI("analysis", "Generate a revenue forecast based on current pipeline and historical data", { tenant_id: tenantId });
  }

  async getChurnAnalysis(clientId: string, clientData: Record<string, unknown>) {
    return this.callAI("analysis", `Analyze churn risk for client: ${JSON.stringify(clientData)}`, { client: clientData, clientId });
  }

  async getUpsellSuggestions(clientId: string, clientData: Record<string, unknown>) {
    return this.callAI("service_match", `Identify upsell opportunities for client: ${JSON.stringify(clientData)}`, { client: clientData, clientId });
  }

  async getWorkloadAnalysis(teamData: Record<string, unknown>) {
    return this.callAI("analysis", `Analyze team workload and suggest optimizations: ${JSON.stringify(teamData)}`, { team: teamData });
  }

  // ── Bulk Operations ───────────────────────────────────────────────────────
  async executeBulkOperation(operation: BulkOperation): Promise<GatewayResponse> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { success: false, error: "Not authenticated" };

    // Validate via gateway
    const validation = await this.validate();
    if (!validation.success) return validation;

    const tenantId = validation.context?.tenant_id;
    const userId = validation.context?.user_id;
    if (!tenantId || !userId) return { success: false, error: "Missing context" };

    // Log bulk operation
    const { data: logEntry } = await supabase
      .from("bulk_operation_logs")
      .insert({
        tenant_id: tenantId,
        user_id: userId,
        operation_type: operation.operation_type,
        entity_type: operation.entity_type,
        total_records: operation.records.length,
        status: "processing",
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    const results = { success: 0, failed: 0, errors: [] as string[] };

    // Process in batches of 50
    const BATCH_SIZE = 50;
    for (let i = 0; i < operation.records.length; i += BATCH_SIZE) {
      const batch = operation.records.slice(i, i + BATCH_SIZE);
      try {
        if (operation.operation_type === "import") {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error } = await (supabase as any).from(operation.entity_type).insert(batch);
          if (error) { results.failed += batch.length; results.errors.push(error.message); }
          else results.success += batch.length;
        }
      } catch (err) {
        results.failed += batch.length;
        results.errors.push(err instanceof Error ? err.message : "Batch failed");
      }
    }

    // Update log
    if (logEntry) {
      await supabase.from("bulk_operation_logs")
        .update({
          success_records: results.success,
          failed_records: results.failed,
          status: results.failed === 0 ? "completed" : "partial",
          completed_at: new Date().toISOString(),
          error_summary: results.errors.length > 0 ? results.errors : null,
        })
        .eq("id", logEntry.id);
    }

    return {
      success: results.failed === 0,
      data: results,
    };
  }

  // ── Reports API ───────────────────────────────────────────────────────────
  async getReportData(reportType: string, filters?: Record<string, unknown>) {
    // Enqueue a background job for heavy reports
    const { data: jobData } = await supabase.from("background_jobs").insert({
      job_type: `report_${reportType}`,
      payload: { report_type: reportType, filters: filters || {} } as unknown as import("@/integrations/supabase/types").Json,
      priority: 2,
      scheduled_at: new Date().toISOString(),
    }).select().single();

    return { success: true, data: { job_id: jobData?.id, report_type: reportType, status: "queued" } };
  }

  // ── Access Control APIs ───────────────────────────────────────────────────
  async getRoles(tenantId: string) {
    const { data, error } = await supabase
      .from("tenant_roles")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("is_active", true)
      .order("role_name");
    return error ? { success: false, error: error.message } : { success: true, data };
  }

  async updatePermission(
    tenantId: string,
    roleId: string,
    permType: "module" | "feature" | "ai",
    updates: Record<string, unknown>
  ) {
    const tableMap = { module: "role_module_access", feature: "role_feature_access", ai: "role_ai_access" };
    const table = tableMap[permType];

    const { data, error } = await supabase
      .from(table as "role_module_access" | "role_feature_access" | "role_ai_access")
      .update(updates)
      .eq("tenant_id", tenantId)
      .eq("role_key", roleId)
      .select()
      .single();

    if (!error) {
      // Log permission change
      await supabase.from("permission_change_logs").insert({
        tenant_id: tenantId,
        changed_by: (await supabase.auth.getUser()).data.user?.id ?? "",
        role_key: roleId,
        permission_type: permType,
        new_value: updates as unknown as import("@/integrations/supabase/types").Json,
      });
    }

    return error ? { success: false, error: error.message } : { success: true, data };
  }

  // ── Subscription Status ───────────────────────────────────────────────────
  async getSubscriptionStatus(tenantId: string) {
    const { data, error } = await supabase
      .from("tenants")
      .select("status, plan, trial_ends_at, max_users, active_users")
      .eq("id", tenantId)
      .single();
    return error ? { success: false, error: error.message } : { success: true, data };
  }

  // ── Notification Dispatch ─────────────────────────────────────────────────
  async sendNotification(payload: {
    tenant_id: string;
    user_ids?: string[];
    channel: "email" | "whatsapp" | "in_app";
    title: string;
    message: string;
    to?: string;
    subject?: string;
    html?: string;
    email_type?: string;
    entity_type?: string;
    entity_id?: string;
  }) {
    if (payload.channel === "email") {
      if (!payload.to) {
        return { success: false, error: "Recipient email is required for email notifications" };
      }

      try {
        const data = await sendEmail({
          to: payload.to,
          subject: payload.subject || payload.title,
          html: payload.html || `<div style="font-family: Arial, sans-serif; padding: 20px;">${payload.message}</div>`,
          email_type: payload.email_type || 'notification',
        });

        return { success: true, data };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Email send failed',
        };
      }
    }
    if (payload.channel === "whatsapp") {
      return supabase.functions.invoke("send-whatsapp", { body: payload });
    }
    // In-app notification
    const userId = (await supabase.auth.getUser()).data.user?.id ?? "";
    const { data, error } = await supabase.from("notifications").insert({
      user_id: userId,
      notification_type: "deal_closed" as const,
      title: payload.title,
      message: payload.message,
      related_id: payload.entity_id ?? null,
      tenant_id: payload.tenant_id,
    });
    return error ? { success: false, error: error.message } : { success: true, data };
  }

  // ── Integration Sync ──────────────────────────────────────────────────────
  async syncIntegration(type: string, tenantId: string, payload?: Record<string, unknown>) {
    return supabase.functions.invoke("sync-integration", {
      body: { integration_type: type, tenant_id: tenantId, ...payload },
    });
  }
}

// ─── Singleton export ─────────────────────────────────────────────────────────
export const apiGateway = new APIGatewayService();

// ─── Convenience hooks-compatible functions ───────────────────────────────────
export const gatewayDispatch = (event: FeatureEvent) => apiGateway.dispatchEvent(event);
export const gatewayValidate = () => apiGateway.validate();
