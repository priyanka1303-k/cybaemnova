import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    // Get SLA items approaching deadline (within 1 hour)
    const { data: urgentSlas, error: urgentError } = await supabase
      .from('delivery_sla')
      .select('*, closures(*)')
      .eq('sla_status', 'pending')
      .not('deadline', 'is', null)
      .lte('deadline', oneHourFromNow.toISOString())
      .gt('deadline', now.toISOString());

    if (urgentError) throw urgentError;

    // Get breached SLAs
    const { data: breachedSlas, error: breachError } = await supabase
      .from('delivery_sla')
      .select('*, closures(*)')
      .eq('sla_status', 'pending')
      .not('deadline', 'is', null)
      .lt('deadline', now.toISOString());

    if (breachError) throw breachError;

    // Get delivery team users
    const { data: deliveryUsers } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'delivery');

    // Get admin users
    const { data: adminUsers } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    const notifications = [];

    // Create notifications for urgent SLAs (< 1 hour remaining)
    for (const sla of urgentSlas || []) {
      const closure = sla.closures;
      
      // Notify delivery team
      for (const user of deliveryUsers || []) {
        notifications.push({
          user_id: user.user_id,
          notification_type: 'sla_warning',
          title: 'SLA Warning: Less than 1 hour remaining',
          message: `Deal #${closure.deal_number} - ${closure.business_name} has less than 1 hour until SLA deadline.`,
          related_id: sla.id,
        });
      }
    }

    // Create notifications for breached SLAs
    for (const sla of breachedSlas || []) {
      const closure = sla.closures;

      // Update SLA status to delayed
      await supabase
        .from('delivery_sla')
        .update({ sla_status: 'delayed' })
        .eq('id', sla.id);

      // Notify admins
      for (const user of adminUsers || []) {
        notifications.push({
          user_id: user.user_id,
          notification_type: 'sla_breach',
          title: 'SLA Breached!',
          message: `Deal #${closure.deal_number} - ${closure.business_name} has missed the SLA deadline.`,
          related_id: sla.id,
        });
      }
    }

    // Insert all notifications
    if (notifications.length > 0) {
      const { error: notifError } = await supabase
        .from('notifications')
        .insert(notifications);

      if (notifError) throw notifError;
    }

    console.log(`Processed ${urgentSlas?.length || 0} urgent SLAs and ${breachedSlas?.length || 0} breached SLAs`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        urgentCount: urgentSlas?.length || 0,
        breachedCount: breachedSlas?.length || 0,
        notificationsSent: notifications.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
