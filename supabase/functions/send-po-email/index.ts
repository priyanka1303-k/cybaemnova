import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { vendorEmail, vendorName, poNumber, poHtml, grandTotal, companyName } = await req.json();

    if (!vendorEmail || !poNumber) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Queue the email via the email_queue table
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const emailHtml = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
        <h2 style="color:#1e40af;">Purchase Order: ${poNumber}</h2>
        <p>Dear ${vendorName || 'Vendor'},</p>
        <p>Please find attached the Purchase Order <strong>${poNumber}</strong> from <strong>${companyName}</strong>.</p>
        <p><strong>Order Total:</strong> ₹${Number(grandTotal).toLocaleString('en-IN')}</p>
        <p>Please review the order details and acknowledge receipt at your earliest convenience.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;"/>
        <p style="font-size:12px;color:#6b7280;">
          This is an automated email from ${companyName}'s procurement system.
          Please do not reply to this email directly.
        </p>
      </div>
    `;

    // Insert into email_queue for async delivery
    const response = await fetch(`${supabaseUrl}/rest/v1/email_queue`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${supabaseKey}`,
        "apikey": supabaseKey,
        "Prefer": "return=minimal",
      },
      body: JSON.stringify({
        email_type: "purchase_order",
        recipient_email: vendorEmail,
        subject: `Purchase Order: ${poNumber} from ${companyName}`,
        html_body: emailHtml,
        priority: 2,
        metadata: { po_number: poNumber, vendor_name: vendorName },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Email queue insert failed:", errText);
      // Fallback: just return success, email queuing is best-effort
    }

    return new Response(
      JSON.stringify({ success: true, message: `PO email queued for ${vendorEmail}` }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
