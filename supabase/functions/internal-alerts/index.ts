import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AlertPayload {
  type: 'wrong_commitment' | 'target_met' | 'deal_closed' | 'payment_received' | 'website_live';
  closureId?: string;
  userId?: string;
}

const DAILY_TARGET = 2;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { type, closureId, userId }: AlertPayload = await req.json();
    const notifications = [];

    // Get admin users
    const { data: adminUsers } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (type === 'wrong_commitment' && closureId) {
      const { data: closure } = await supabase
        .from('closures')
        .select('*, profiles:sales_executive_id(full_name)')
        .eq('id', closureId)
        .single();

      if (closure) {
        for (const admin of adminUsers || []) {
          notifications.push({
            user_id: admin.user_id,
            notification_type: 'wrong_commitment',
            title: 'Wrong Commitment Flagged',
            message: `Deal #${closure.deal_number} - ${closure.business_name} has been flagged for wrong commitment.`,
            related_id: closureId,
          });
        }
      }
    }

    if (type === 'target_met' && userId) {
      // Check today's closures for the user
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { data: todayClosures } = await supabase
        .from('closures')
        .select('id')
        .eq('sales_executive_id', userId)
        .gte('created_at', today.toISOString());

      if (todayClosures && todayClosures.length >= DAILY_TARGET) {
        // Check if we already sent this notification today
        const { data: existingNotif } = await supabase
          .from('notifications')
          .select('id')
          .eq('user_id', userId)
          .eq('notification_type', 'target_met')
          .gte('created_at', today.toISOString())
          .single();

        if (!existingNotif) {
          notifications.push({
            user_id: userId,
            notification_type: 'target_met',
            title: '🎉 Daily Target Achieved!',
            message: `Congratulations! You've closed ${todayClosures.length} deals today and met your daily target!`,
            related_id: null,
          });
        }
      }
    }

    // Insert notifications
    if (notifications.length > 0) {
      const { error } = await supabase
        .from('notifications')
        .insert(notifications);

      if (error) throw error;
    }

    return new Response(
      JSON.stringify({ success: true, notificationsSent: notifications.length }),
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
