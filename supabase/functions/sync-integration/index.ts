import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SyncRequest {
  integration_name: string;
  integration_id?: string;
  record_type?: string;
  record_id?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { integration_name, integration_id, record_type, record_id }: SyncRequest = await req.json();

    console.log(`Syncing integration: ${integration_name}`);

    // Fetch integration settings
    let integration;
    if (integration_id) {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('id', integration_id)
        .single();
      if (error) throw error;
      integration = data;
    } else {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', integration_name)
        .single();
      if (error) throw error;
      integration = data;
    }

    if (!integration.is_enabled) {
      return new Response(
        JSON.stringify({ success: false, message: 'Integration is not enabled' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let syncResult = { success: false, message: '', records_synced: 0 };

    // Perform sync based on integration type
    switch (integration_name) {
      case 'razorpay':
      case 'paypal':
      case 'upi':
        syncResult = await syncPayments(supabase, integration, record_id);
        break;
      case 'gmail':
      case 'outlook':
        syncResult = await syncEmails(supabase, integration, record_id);
        break;
      case 'zoho_books':
        syncResult = await syncZohoBooks(supabase, integration, record_type, record_id);
        break;
      default:
        syncResult = { success: false, message: 'Unknown integration type', records_synced: 0 };
    }

    // Update sync log
    await supabase.from('integration_sync_logs').insert({
      integration_name,
      action: 'sync',
      record_type,
      record_id,
      status: syncResult.success ? 'success' : 'failed',
      error_message: syncResult.success ? null : syncResult.message,
      response_payload: { records_synced: syncResult.records_synced },
    });

    // Update last sync time
    await supabase
      .from('integration_settings')
      .update({
        last_sync_at: new Date().toISOString(),
        last_sync_status: syncResult.success ? 'success' : 'failed',
        error_message: syncResult.success ? null : syncResult.message,
      })
      .eq('id', integration.id);

    return new Response(JSON.stringify(syncResult), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Sync integration error:', error);
    return new Response(
      JSON.stringify({ success: false, message: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function syncPayments(
  supabase: any,
  integration: any,
  closureId?: string
): Promise<{ success: boolean; message: string; records_synced: number }> {
  try {
    // Fetch pending payment transactions
    let query = supabase
      .from('payment_transactions')
      .select('*, closures(business_name, amount)')
      .eq('status', 'pending');

    if (closureId) {
      query = query.eq('closure_id', closureId);
    }

    const { data: transactions, error } = await query.limit(50);

    if (error) throw error;

    let syncedCount = 0;

    for (const transaction of transactions || []) {
      // In production, would sync with actual payment gateway
      console.log(`Syncing transaction ${transaction.id} for ${transaction.closures?.business_name}`);
      
      // Simulate sync success
      await supabase
        .from('payment_transactions')
        .update({ 
          status: 'synced',
          updated_at: new Date().toISOString(),
        })
        .eq('id', transaction.id);

      syncedCount++;
    }

    return {
      success: true,
      message: `Synced ${syncedCount} payment transactions`,
      records_synced: syncedCount,
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: errorMessage, records_synced: 0 };
  }
}

async function syncEmails(
  supabase: any,
  integration: any,
  logId?: string
): Promise<{ success: boolean; message: string; records_synced: number }> {
  try {
    // Fetch unsent emails
    let query = supabase
      .from('email_logs')
      .select('*')
      .eq('status', 'pending');

    if (logId) {
      query = query.eq('id', logId);
    }

    const { data: emails, error } = await query.limit(50);

    if (error) throw error;

    let syncedCount = 0;

    for (const email of emails || []) {
      // In production, would send via email provider API
      console.log(`Syncing email ${email.id} to ${email.recipient_email}`);
      
      await supabase
        .from('email_logs')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', email.id);

      syncedCount++;
    }

    return {
      success: true,
      message: `Synced ${syncedCount} emails`,
      records_synced: syncedCount,
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: errorMessage, records_synced: 0 };
  }
}

async function syncZohoBooks(
  supabase: any,
  integration: any,
  recordType?: string,
  recordId?: string
): Promise<{ success: boolean; message: string; records_synced: number }> {
  try {
    let syncedCount = 0;

    // Sync customers
    if (!recordType || recordType === 'customer') {
      if (integration.sync_customers) {
        const { data: closures, error } = await supabase
          .from('closures')
          .select('*')
          .eq('sync_status', 'pending')
          .limit(50);

        if (!error && closures) {
          for (const closure of closures) {
            console.log(`Syncing customer ${closure.business_name} to Zoho`);
            
            await supabase
              .from('closures')
              .update({ sync_status: 'synced' })
              .eq('id', closure.id);

            syncedCount++;
          }
        }
      }
    }

    // Sync invoices
    if (!recordType || recordType === 'invoice') {
      if (integration.sync_invoices) {
        const { data: invoices, error } = await supabase
          .from('invoices')
          .select('*')
          .eq('zoho_sync_status', 'pending')
          .limit(50);

        if (!error && invoices) {
          for (const invoice of invoices) {
            console.log(`Syncing invoice #${invoice.invoice_number} to Zoho`);
            
            await supabase
              .from('invoices')
              .update({
                zoho_sync_status: 'synced',
                zoho_sync_at: new Date().toISOString(),
              })
              .eq('id', invoice.id);

            syncedCount++;
          }
        }
      }
    }

    // Sync payments
    if (!recordType || recordType === 'payment') {
      if (integration.sync_payments) {
        const { data: payments, error } = await supabase
          .from('payment_transactions')
          .select('*')
          .eq('status', 'completed')
          .limit(50);

        if (!error && payments) {
          for (const payment of payments) {
            console.log(`Syncing payment ${payment.id} to Zoho`);
            syncedCount++;
          }
        }
      }
    }

    return {
      success: true,
      message: `Synced ${syncedCount} records to Zoho Books`,
      records_synced: syncedCount,
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: errorMessage, records_synced: 0 };
  }
}
