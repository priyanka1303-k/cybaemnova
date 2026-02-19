import { supabase } from '@/integrations/supabase/client';

const GATEWAY_FUNCTION = 'api-gateway';

export interface GatewayResponse<T = any> {
  data?: T;
  error?: string;
  _meta?: { requestId: string; responseTime: string; timestamp: string };
}

class ApiGatewayService {
  private async call<T>(path: string, method: string = 'GET', body?: any, params?: Record<string, string>): Promise<GatewayResponse<T>> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const baseUrl = supabaseUrl
        ? `${supabaseUrl}/functions/v1/${GATEWAY_FUNCTION}`
        : `https://${projectId}.supabase.co/functions/v1/${GATEWAY_FUNCTION}`;

      const url = new URL(`${baseUrl}${path}`);
      if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

      const response = await fetch(url.toString(), {
        method,
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
        },
        body: body && method !== 'GET' ? JSON.stringify(body) : undefined,
      });

      const json = await response.json();
      if (!response.ok) {
        return { error: json.error || `HTTP ${response.status}` };
      }
      return { data: json, _meta: json._meta };
    } catch (err: any) {
      return { error: err.message };
    }
  }

  // ─── LEADS ─────────────────────────────────────────────────────────────────
  async getLeads(params?: { status?: string; limit?: string }) {
    return this.call('/leads', 'GET', undefined, params as any);
  }
  async createLead(data: Record<string, any>) {
    return this.call('/leads', 'POST', data);
  }
  async updateLead(id: string, data: Record<string, any>) {
    return this.call('/leads', 'PUT', data, { id });
  }
  async deleteLead(id: string) {
    return this.call('/leads', 'DELETE', undefined, { id });
  }

  // ─── DEALS ─────────────────────────────────────────────────────────────────
  async getDeals(params?: Record<string, string>) {
    return this.call('/deals', 'GET', undefined, params);
  }
  async createDeal(data: Record<string, any>) {
    return this.call('/deals', 'POST', data);
  }
  async updateDeal(id: string, data: Record<string, any>) {
    return this.call('/deals', 'PUT', data, { id });
  }
  async changeDealStage(id: string, stage: string) {
    return this.call('/deals', 'PUT', { stage }, { id });
  }

  // ─── PROJECTS ──────────────────────────────────────────────────────────────
  async getProjects() {
    return this.call('/projects', 'GET');
  }
  async createProject(data: Record<string, any>) {
    return this.call('/projects', 'POST', data);
  }

  // ─── AI MODULE ─────────────────────────────────────────────────────────────
  async runAIDealCoach(payload: { entity_id?: string; context?: any }) {
    return this.call('/ai/deal-coach', 'POST', { entity_type: 'deal', ...payload });
  }
  async runAIRevenueForecast(payload: any) {
    return this.call('/ai/revenue-guardian', 'POST', { entity_type: 'forecast', ...payload });
  }
  async runAIChurnAnalysis(payload: { entity_id?: string }) {
    return this.call('/ai/churn-prediction', 'POST', { entity_type: 'client', ...payload });
  }
  async runAIUpsellSuggestions(payload: { entity_id?: string }) {
    return this.call('/ai/upsell-engine', 'POST', { entity_type: 'client', ...payload });
  }
  async runAIWorkloadAnalysis(payload: any) {
    return this.call('/ai/workload-optimizer', 'POST', { entity_type: 'team', ...payload });
  }

  // ─── REPORTS ───────────────────────────────────────────────────────────────
  async getSalesReport(from?: string, to?: string) {
    return this.call('/reports/sales', 'GET', undefined, { from: from || '', to: to || '' });
  }
  async getRevenueReport(from?: string, to?: string) {
    return this.call('/reports/revenue', 'GET', undefined, { from: from || '', to: to || '' });
  }
  async getIntegrationReport(from?: string) {
    return this.call('/reports/integration', 'GET', undefined, { from: from || '' });
  }
  async getAIReport(from?: string) {
    return this.call('/reports/ai', 'GET', undefined, { from: from || '' });
  }

  // ─── WEBHOOKS ──────────────────────────────────────────────────────────────
  async getWebhooks() {
    return this.call('/webhooks', 'GET');
  }
  async createWebhook(data: { name: string; endpoint_url: string; events: string[]; secret?: string }) {
    return this.call('/webhooks', 'POST', data);
  }
  async deleteWebhook(id: string) {
    return this.call('/webhooks', 'DELETE', undefined, { id });
  }

  // ─── JOBS ──────────────────────────────────────────────────────────────────
  async getJobs() {
    return this.call('/jobs', 'GET');
  }
  async enqueueJob(jobType: string, payload: Record<string, any>) {
    return this.call('/jobs', 'POST', { job_type: jobType, payload });
  }

  // ─── NOTIFICATIONS ─────────────────────────────────────────────────────────
  async sendNotification(data: { channel: string; recipient: string; subject?: string; body: string; source_event?: string }) {
    return this.call('/notifications', 'POST', data);
  }

  // ─── SUBSCRIPTION ──────────────────────────────────────────────────────────
  async getSubscriptionStatus() {
    return this.call('/subscription', 'GET');
  }
}

export const apiGateway = new ApiGatewayService();
export default apiGateway;
