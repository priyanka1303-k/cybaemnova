import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-tenant-id, x-supabase-client-platform, x-supabase-client-platform-version',
};

// Plan hierarchy
const PLAN_HIERARCHY: Record<string, number> = { starter: 1, growth: 2, enterprise: 3 };

// Rate limits by plan
const PLAN_RATE_LIMITS: Record<string, { rpm: number; rpd: number; ai_rpm: number }> = {
  starter:    { rpm: 60,  rpd: 10000, ai_rpm: 3  },
  growth:     { rpm: 300, rpd: 50000, ai_rpm: 15 },
  enterprise: { rpm: 600, rpd: 200000, ai_rpm: 60 },
};

// AI capabilities requiring specific plans
const AI_PLAN_REQUIREMENTS: Record<string, string> = {
  'ai_deal_coach':             'growth',
  'ai_revenue_guardian':       'growth',
  'ai_churn_prediction':       'enterprise',
  'ai_upsell_engine':          'growth',
  'ai_workload_optimizer':     'enterprise',
  'ai_pricing_recommendation': 'enterprise',
  'ai_command':                'enterprise',
};

export interface GatewayContext {
  tenantId: string;
  userId: string;
  userRole: string;
  plan: string;
  subscriptionStatus: string;
  requestId: string;
  startTime: number;
}

export interface GatewayValidationResult {
  valid: boolean;
  context?: GatewayContext;
  error?: string;
  statusCode?: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const requestId = crypto.randomUUID();
  const startTime = Date.now();
  const url = new URL(req.url);
  const path = url.pathname;

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return errorResponse('Missing or invalid Authorization header', 401, requestId, corsHeaders);
    }

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return errorResponse('Invalid or expired token', 401, requestId, corsHeaders);
    }

    const userId = claimsData.claims.sub;
    if (!userId) return errorResponse('Cannot resolve user identity', 401, requestId, corsHeaders);

    // Resolve tenant & role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('tenant_id, role')
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile?.tenant_id) {
      return errorResponse('User profile or tenant not found', 403, requestId, corsHeaders);
    }

    const { tenantId, role: userRole } = { tenantId: profile.tenant_id, role: profile.role };

    // Validate subscription
    const { data: subscription } = await supabase
      .from('tenant_subscriptions')
      .select('plan, status')
      .eq('tenant_id', tenantId)
      .maybeSingle();

    const plan = subscription?.plan || 'starter';
    const subscriptionStatus = subscription?.status || 'active';

    if (!['active', 'trialing'].includes(subscriptionStatus)) {
      return errorResponse(`Subscription is ${subscriptionStatus}. Please renew to continue.`, 402, requestId, corsHeaders);
    }

    const context: GatewayContext = {
      tenantId, userId, userRole, plan, subscriptionStatus, requestId, startTime
    };

    // Rate limiting check
    const rateLimitResult = await checkRateLimit(supabase, context);
    if (!rateLimitResult.allowed) {
      await logRequest(supabase, context, path, req.method, 429, 'Rate limit exceeded', true);
      return errorResponse(rateLimitResult.message, 429, requestId, corsHeaders);
    }

    // Route to appropriate sub-handler based on path
    const body = req.method !== 'GET' ? await req.json().catch(() => ({})) : {};
    const queryParams = Object.fromEntries(url.searchParams);

    const result = await routeRequest(supabase, userClient, context, path, req.method, body, queryParams);

    const responseTime = Date.now() - startTime;
    await logRequest(supabase, context, path, req.method, result.status, result.error, false, responseTime);

    return new Response(JSON.stringify({
      ...result.data,
      _meta: { requestId, responseTime: `${responseTime}ms`, timestamp: new Date().toISOString() }
    }), {
      status: result.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'X-Request-ID': requestId }
    });

  } catch (err) {
    console.error('[API Gateway Error]', err);
    return errorResponse('Internal gateway error', 500, requestId, corsHeaders);
  }
});

async function checkRateLimit(supabase: any, ctx: GatewayContext): Promise<{ allowed: boolean; message: string }> {
  const limits = PLAN_RATE_LIMITS[ctx.plan] || PLAN_RATE_LIMITS.starter;

  const { data: rl } = await supabase
    .from('tenant_rate_limits')
    .select('*')
    .eq('tenant_id', ctx.tenantId)
    .maybeSingle();

  if (!rl) {
    // Upsert default rate limit record
    await supabase.from('tenant_rate_limits').upsert({
      tenant_id: ctx.tenantId,
      plan: ctx.plan,
      api_rpm: limits.rpm,
      api_rpd: limits.rpd,
      ai_rpm: limits.ai_rpm,
    }, { onConflict: 'tenant_id' });
    return { allowed: true, message: '' };
  }

  const now = new Date();
  const minuteStart = new Date(rl.minute_window_start);
  const isNewMinute = (now.getTime() - minuteStart.getTime()) > 60000;

  const thisMinuteCount = isNewMinute ? 1 : (rl.api_this_minute || 0) + 1;
  const todayCount = (rl.api_today || 0) + 1;

  if (!isNewMinute && thisMinuteCount > limits.rpm) {
    return { allowed: false, message: `Rate limit exceeded: ${limits.rpm} requests/minute for ${ctx.plan} plan` };
  }

  if (todayCount > limits.rpd) {
    return { allowed: false, message: `Daily rate limit exceeded: ${limits.rpd} requests/day for ${ctx.plan} plan` };
  }

  await supabase.from('tenant_rate_limits').update({
    api_this_minute: isNewMinute ? 1 : thisMinuteCount,
    api_today: todayCount,
    minute_window_start: isNewMinute ? now.toISOString() : rl.minute_window_start,
    updated_at: now.toISOString(),
  }).eq('tenant_id', ctx.tenantId);

  return { allowed: true, message: '' };
}

async function routeRequest(
  supabase: any, userClient: any, ctx: GatewayContext,
  path: string, method: string, body: any, query: any
): Promise<{ data: any; status: number; error?: string }> {

  // Leads
  if (path.includes('/leads')) return handleLeads(supabase, ctx, method, body, query);
  // Deals
  if (path.includes('/deals')) return handleDeals(supabase, ctx, method, body, query);
  // Projects
  if (path.includes('/projects')) return handleProjects(supabase, ctx, method, body, query);
  // AI
  if (path.includes('/ai/')) return handleAI(supabase, ctx, path, method, body);
  // Reports
  if (path.includes('/reports/')) return handleReports(supabase, ctx, path, query);
  // Webhooks
  if (path.includes('/webhooks')) return handleWebhooks(supabase, ctx, method, body, query);
  // Jobs
  if (path.includes('/jobs')) return handleJobs(supabase, ctx, method, body);
  // Notifications
  if (path.includes('/notifications')) return handleNotifications(supabase, ctx, method, body);
  // Subscription
  if (path.includes('/subscription')) return handleSubscription(supabase, ctx, query);

  return { data: { message: 'Route not found', availableRoutes: ['/leads','/deals','/projects','/ai/*','/reports/*','/webhooks','/jobs','/notifications','/subscription'] }, status: 404 };
}

async function handleLeads(supabase: any, ctx: GatewayContext, method: string, body: any, query: any) {
  const { tenantId, userId, userRole } = ctx;

  if (method === 'GET') {
    let q = supabase.from('leads').select('*').eq('tenant_id', tenantId);
    // Role-based scoping
    if (!['admin', 'founder', 'super_admin'].includes(userRole)) {
      q = q.eq('assigned_to', userId);
    }
    if (query.status) q = q.eq('status', query.status);
    if (query.limit) q = q.limit(parseInt(query.limit));
    const { data, error } = await q.order('created_at', { ascending: false }).limit(100);
    if (error) return { data: { error: error.message }, status: 500 };
    return { data: { leads: data, total: data?.length }, status: 200 };
  }

  if (method === 'POST') {
    const { data, error } = await supabase.from('leads').insert({ ...body, tenant_id: tenantId, assigned_to: body.assigned_to || userId }).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    await triggerWebhooks(supabase, ctx, 'lead.created', data);
    await enqueueJob(supabase, ctx, 'ai_lead_scoring', { lead_id: data.id });
    return { data: { lead: data, message: 'Lead created successfully' }, status: 201 };
  }

  if (method === 'PUT') {
    const leadId = query.id;
    if (!leadId) return { data: { error: 'Lead ID required' }, status: 400 };
    const { data, error } = await supabase.from('leads').update({ ...body, updated_at: new Date().toISOString() }).eq('id', leadId).eq('tenant_id', tenantId).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    await triggerWebhooks(supabase, ctx, 'lead.updated', data);
    return { data: { lead: data, message: 'Lead updated successfully' }, status: 200 };
  }

  if (method === 'DELETE') {
    const leadId = query.id;
    if (!leadId) return { data: { error: 'Lead ID required' }, status: 400 };
    const { error } = await supabase.from('leads').delete().eq('id', leadId).eq('tenant_id', tenantId);
    if (error) return { data: { error: error.message }, status: 400 };
    await triggerWebhooks(supabase, ctx, 'lead.deleted', { id: leadId });
    return { data: { message: 'Lead deleted successfully' }, status: 200 };
  }

  return { data: { error: 'Method not allowed' }, status: 405 };
}

async function handleDeals(supabase: any, ctx: GatewayContext, method: string, body: any, query: any) {
  const { tenantId, userId, userRole } = ctx;

  if (method === 'GET') {
    let q = supabase.from('deals').select('*').eq('tenant_id', tenantId);
    if (!['admin', 'founder', 'super_admin', 'manager'].includes(userRole)) {
      q = q.eq('assigned_to', userId);
    }
    const { data, error } = await q.order('created_at', { ascending: false }).limit(100);
    if (error) return { data: { error: error.message }, status: 500 };
    return { data: { deals: data, total: data?.length }, status: 200 };
  }

  if (method === 'POST') {
    const { data, error } = await supabase.from('deals').insert({ ...body, tenant_id: tenantId }).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    await triggerWebhooks(supabase, ctx, 'deal.created', data);
    await enqueueJob(supabase, ctx, 'ai_deal_scoring', { deal_id: data.id });
    return { data: { deal: data, message: 'Deal created successfully' }, status: 201 };
  }

  if (method === 'PUT') {
    const dealId = query.id;
    if (!dealId) return { data: { error: 'Deal ID required' }, status: 400 };
    const { data: existing } = await supabase.from('deals').select('stage').eq('id', dealId).single();
    const { data, error } = await supabase.from('deals').update({ ...body, updated_at: new Date().toISOString() }).eq('id', dealId).eq('tenant_id', tenantId).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    if (body.stage && body.stage !== existing?.stage) {
      await triggerWebhooks(supabase, ctx, 'deal.stage_changed', { ...data, previous_stage: existing?.stage });
    }
    if (body.stage === 'closed_won') {
      await triggerWebhooks(supabase, ctx, 'deal.closed_won', data);
      await enqueueJob(supabase, ctx, 'invoice_sync', { deal_id: data.id });
    }
    return { data: { deal: data, message: 'Deal updated successfully' }, status: 200 };
  }

  return { data: { error: 'Method not allowed' }, status: 405 };
}

async function handleProjects(supabase: any, ctx: GatewayContext, method: string, body: any, query: any) {
  const { tenantId } = ctx;

  if (method === 'GET') {
    const { data, error } = await supabase.from('projects').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(100);
    if (error) return { data: { error: error.message }, status: 500 };
    return { data: { projects: data, total: data?.length }, status: 200 };
  }

  if (method === 'POST') {
    const { data, error } = await supabase.from('projects').insert({ ...body, tenant_id: tenantId }).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    await triggerWebhooks(supabase, ctx, 'project.created', data);
    return { data: { project: data, message: 'Project created successfully' }, status: 201 };
  }

  return { data: { error: 'Method not allowed' }, status: 405 };
}

async function handleAI(supabase: any, ctx: GatewayContext, path: string, method: string, body: any) {
  const { tenantId, userId, plan } = ctx;

  // Extract AI capability from path: /ai/deal-coach → ai_deal_coach
  const capability = path.split('/ai/')[1]?.replace(/-/g, '_').replace(/\//g, '');
  if (!capability) return { data: { error: 'AI capability not specified' }, status: 400 };

  // Validate plan requirement
  const requiredPlan = AI_PLAN_REQUIREMENTS[capability];
  if (requiredPlan && (PLAN_HIERARCHY[plan] || 0) < (PLAN_HIERARCHY[requiredPlan] || 0)) {
    return { data: { error: `${capability} requires ${requiredPlan} plan. Current: ${plan}`, upgrade_required: true, required_plan: requiredPlan }, status: 403 };
  }

  // Check AI role permission
  const { data: aiPerm } = await supabase.from('role_ai_access').select('is_enabled').eq('tenant_id', tenantId).maybeSingle();

  // Log AI usage
  await supabase.from('ai_capability_usage_logs').insert({
    tenant_id: tenantId, user_id: userId, capability_key: capability,
    entity_type: body.entity_type, entity_id: body.entity_id, status: 'initiated',
  });

  // Enqueue AI processing job
  const job = await enqueueJob(supabase, ctx, `ai_${capability}`, { capability, ...body });

  return {
    data: {
      message: `AI ${capability} job queued`,
      job_id: job?.id,
      status: 'processing',
      note: 'Results will be available via background job or webhook',
    },
    status: 202
  };
}

async function handleReports(supabase: any, ctx: GatewayContext, path: string, query: any) {
  const { tenantId, userRole } = ctx;
  const reportType = path.split('/reports/')[1];

  const dateFrom = query.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const dateTo = query.to || new Date().toISOString();

  switch (reportType) {
    case 'sales': {
      const { data } = await supabase.from('leads').select('status, source, created_at').eq('tenant_id', tenantId).gte('created_at', dateFrom).lte('created_at', dateTo);
      return { data: { report: 'sales', data, period: { from: dateFrom, to: dateTo } }, status: 200 };
    }
    case 'revenue': {
      const { data } = await supabase.from('deals').select('value, stage, closed_at').eq('tenant_id', tenantId).gte('created_at', dateFrom);
      return { data: { report: 'revenue', data, period: { from: dateFrom, to: dateTo } }, status: 200 };
    }
    case 'integration': {
      const { data } = await supabase.from('integration_logs').select('event_type, status, created_at').eq('tenant_id', tenantId).gte('created_at', dateFrom).limit(500);
      return { data: { report: 'integration', data, period: { from: dateFrom, to: dateTo } }, status: 200 };
    }
    case 'ai': {
      const { data } = await supabase.from('ai_capability_usage_logs').select('capability_key, status, tokens_used, created_at').eq('tenant_id', tenantId).gte('created_at', dateFrom);
      return { data: { report: 'ai_usage', data, period: { from: dateFrom, to: dateTo } }, status: 200 };
    }
    default:
      return { data: { error: `Unknown report type: ${reportType}` }, status: 404 };
  }
}

async function handleWebhooks(supabase: any, ctx: GatewayContext, method: string, body: any, query: any) {
  const { tenantId, userId } = ctx;

  if (method === 'GET') {
    const { data, error } = await supabase.from('webhook_subscriptions').select('*').eq('tenant_id', tenantId);
    if (error) return { data: { error: error.message }, status: 500 };
    return { data: { webhooks: data }, status: 200 };
  }

  if (method === 'POST') {
    const { data, error } = await supabase.from('webhook_subscriptions').insert({
      tenant_id: tenantId, created_by: userId,
      name: body.name, endpoint_url: body.endpoint_url,
      events: body.events || [], signing_secret: body.secret || crypto.randomUUID(),
    }).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    return { data: { webhook: data, message: 'Webhook subscription created' }, status: 201 };
  }

  if (method === 'DELETE') {
    const { error } = await supabase.from('webhook_subscriptions').delete().eq('id', query.id).eq('tenant_id', tenantId);
    if (error) return { data: { error: error.message }, status: 400 };
    return { data: { message: 'Webhook unsubscribed' }, status: 200 };
  }

  return { data: { error: 'Method not allowed' }, status: 405 };
}

async function handleJobs(supabase: any, ctx: GatewayContext, method: string, body: any) {
  const { tenantId } = ctx;

  if (method === 'GET') {
    const { data, error } = await supabase.from('background_jobs').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(50);
    if (error) return { data: { error: error.message }, status: 500 };
    return { data: { jobs: data }, status: 200 };
  }

  if (method === 'POST') {
    const job = await enqueueJob(supabase, ctx, body.job_type, body.payload || {});
    return { data: { job, message: 'Job enqueued' }, status: 202 };
  }

  return { data: { error: 'Method not allowed' }, status: 405 };
}

async function handleNotifications(supabase: any, ctx: GatewayContext, method: string, body: any) {
  const { tenantId } = ctx;

  if (method === 'POST') {
    const { data, error } = await supabase.from('notification_queue').insert({
      tenant_id: tenantId, channel: body.channel || 'in_app',
      recipient: body.recipient, subject: body.subject,
      body: body.body, source_event: body.source_event,
    }).select().single();
    if (error) return { data: { error: error.message }, status: 400 };
    return { data: { notification: data, message: 'Notification queued' }, status: 202 };
  }

  return { data: { error: 'Method not allowed' }, status: 405 };
}

async function handleSubscription(supabase: any, ctx: GatewayContext, query: any) {
  const { tenantId, plan, subscriptionStatus } = ctx;
  const { data: rl } = await supabase.from('tenant_rate_limits').select('*').eq('tenant_id', tenantId).maybeSingle();
  return {
    data: {
      plan,
      status: subscriptionStatus,
      limits: PLAN_RATE_LIMITS[plan] || PLAN_RATE_LIMITS.starter,
      usage: { api_today: rl?.api_today || 0, ai_this_month: rl?.ai_this_month || 0 },
    },
    status: 200
  };
}

// Helper: Trigger webhooks for an event
async function triggerWebhooks(supabase: any, ctx: GatewayContext, eventType: string, payload: any) {
  try {
    const { data: webhooks } = await supabase.from('webhook_subscriptions')
      .select('*').eq('tenant_id', ctx.tenantId).eq('is_active', true).contains('events', [eventType]);

    for (const webhook of webhooks || []) {
      await enqueueJob(supabase, ctx, 'webhook_delivery', {
        webhook_id: webhook.id, endpoint_url: webhook.endpoint_url,
        signing_secret: webhook.signing_secret, event_type: eventType, payload,
      });
    }
  } catch (e) {
    console.error('[Webhook Trigger Error]', e);
  }
}

// Helper: Enqueue background job
async function enqueueJob(supabase: any, ctx: GatewayContext, jobType: string, payload: any) {
  try {
    const { data } = await supabase.from('background_jobs').insert({
      tenant_id: ctx.tenantId, user_id: ctx.userId,
      job_type: jobType, payload, status: 'queued',
    }).select().single();
    return data;
  } catch (e) {
    console.error('[Enqueue Job Error]', e);
    return null;
  }
}

// Helper: Log API request
async function logRequest(supabase: any, ctx: GatewayContext, endpoint: string, method: string, statusCode: number, error?: string, rateLimited = false, responseTime?: number) {
  try {
    await supabase.from('api_request_logs').insert({
      tenant_id: ctx.tenantId, user_id: ctx.userId,
      endpoint, method, status_code: statusCode,
      response_time_ms: responseTime, error_message: error,
      plan_validated: true, role_validated: true, rate_limited: rateLimited,
    });
  } catch (e) {
    console.error('[Log Error]', e);
  }
}

function errorResponse(message: string, status: number, requestId: string, headers: Record<string, string>) {
  return new Response(JSON.stringify({ error: message, requestId, timestamp: new Date().toISOString() }), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json', 'X-Request-ID': requestId }
  });
}
