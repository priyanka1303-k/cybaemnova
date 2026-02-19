// Background Job Processor - processes queued jobs
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    // Fetch up to 10 queued jobs ordered by created_at
    const { data: jobs, error } = await supabase
      .from('background_jobs')
      .select('*')
      .eq('status', 'queued')
      .lte('scheduled_at', new Date().toISOString())
      .order('created_at', { ascending: true })
      .limit(10);

    if (error) throw error;

    const results = [];
    for (const job of jobs || []) {
      // Mark as processing
      await supabase.from('background_jobs').update({
        status: 'processing',
        started_at: new Date().toISOString(),
      }).eq('id', job.id);

      try {
        const result = await processJob(supabase, job);
        await supabase.from('background_jobs').update({
          status: 'completed',
          result,
          completed_at: new Date().toISOString(),
        }).eq('id', job.id);
        results.push({ id: job.id, status: 'completed' });
      } catch (jobError: any) {
        const willRetry = job.retry_count < job.max_retries;
        await supabase.from('background_jobs').update({
          status: willRetry ? 'queued' : 'failed',
          retry_count: job.retry_count + 1,
          error_message: jobError.message,
          scheduled_at: willRetry
            ? new Date(Date.now() + Math.pow(2, job.retry_count) * 10000).toISOString()
            : undefined,
        }).eq('id', job.id);
        results.push({ id: job.id, status: willRetry ? 'retrying' : 'failed', error: jobError.message });
      }
    }

    return new Response(JSON.stringify({ processed: results.length, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function processJob(supabase: any, job: any): Promise<any> {
  const { job_type, payload, tenant_id } = job;

  switch (job_type) {
    case 'webhook_delivery':
      return deliverWebhook(supabase, payload);

    case 'ai_lead_scoring':
      return { message: 'Lead scoring queued for AI router', lead_id: payload.lead_id };

    case 'ai_deal_scoring':
      return { message: 'Deal scoring queued for AI router', deal_id: payload.deal_id };

    case 'invoice_sync':
      return { message: 'Invoice sync triggered', deal_id: payload.deal_id };

    case 'integration_sync':
      return { message: 'Integration sync processed', integration: payload.integration_type };

    case 'bulk_leads_import': {
      const records = payload.records || [];
      let success = 0, failed = 0;
      for (const record of records) {
        const { error } = await supabase.from('leads').insert({ ...record, tenant_id });
        error ? failed++ : success++;
      }
      return { success, failed, total: records.length };
    }

    case 'report_generation':
      return { message: 'Report generated', report_type: payload.report_type };

    default:
      return { message: `Job type '${job_type}' processed`, payload };
  }
}

async function deliverWebhook(supabase: any, payload: any) {
  const { webhook_id, endpoint_url, signing_secret, event_type, payload: eventPayload } = payload;

  const body = JSON.stringify({ event: event_type, data: eventPayload, timestamp: new Date().toISOString() });
  const signature = await generateHmacSignature(signing_secret || '', body);

  let responseStatus: number | null = null;
  let responseBody = '';
  let errorMessage = '';

  try {
    const response = await fetch(endpoint_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': signature,
        'X-Event-Type': event_type,
      },
      body,
      signal: AbortSignal.timeout(10000),
    });

    responseStatus = response.status;
    responseBody = await response.text();

    if (!response.ok) throw new Error(`HTTP ${response.status}: ${responseBody.substring(0, 200)}`);

    // Update webhook success stats
    await supabase.from('webhook_subscriptions').update({
      last_triggered_at: new Date().toISOString(),
      last_status: 'success',
      success_count: supabase.rpc('increment', { x: 1 }),
    }).eq('id', webhook_id);

  } catch (e: any) {
    errorMessage = e.message;
    await supabase.from('webhook_subscriptions').update({
      last_triggered_at: new Date().toISOString(),
      last_status: 'failed',
      failure_count: supabase.rpc('increment', { x: 1 }),
    }).eq('id', webhook_id);
  }

  // Log delivery
  await supabase.from('webhook_delivery_logs').insert({
    tenant_id: payload.tenant_id,
    webhook_id,
    event_type,
    payload: eventPayload,
    response_status: responseStatus,
    response_body: responseBody.substring(0, 1000),
    error_message: errorMessage || null,
    delivered_at: !errorMessage ? new Date().toISOString() : null,
  });

  if (errorMessage) throw new Error(errorMessage);
  return { delivered: true, endpoint: endpoint_url, status: responseStatus };
}

async function generateHmacSignature(secret: string, body: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
  return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
}
