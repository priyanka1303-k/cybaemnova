// Sends low-stock alert emails to configured tenant recipients.
// Invoked from the client after a stock adjustment that lands at/below threshold.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Basic email regex; recipient list is validated once on save too.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Missing authorization" }, 401);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userData?.user) return json({ error: "Invalid token" }, 401);
    const user = userData.user;

    const body = await req.json().catch(() => ({}));
    const itemId = body?.item_id as string | undefined;
    const previousQty = typeof body?.previous_quantity === "number" ? body.previous_quantity : null;
    if (!itemId) return json({ error: "Missing item_id" }, 400);

    const { data: profile } = await admin
      .from("profiles")
      .select("tenant_id, full_name")
      .eq("id", user.id)
      .maybeSingle();
    const tenantId = (profile as { tenant_id?: string } | null)?.tenant_id;
    if (!tenantId) return json({ error: "No tenant" }, 403);

    // Load settings
    const { data: settings } = await admin
      .from("inventory_alert_settings")
      .select("threshold, email_enabled, recipient_emails, last_notified_at")
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (!settings || !(settings as any).email_enabled) {
      return json({ skipped: true, reason: "disabled" });
    }
    const threshold = Number((settings as any).threshold ?? 5);
    const recipients: string[] = ((settings as any).recipient_emails ?? []).filter(
      (e: string) => EMAIL_RE.test(e),
    );
    if (recipients.length === 0) {
      return json({ skipped: true, reason: "no recipients" });
    }

    // Load the item (tenant-scoped)
    const { data: item, error: itemErr } = await admin
      .from("procurement_inventory")
      .select("id, item_name, sku, category, quantity, unit, location, status, tenant_id")
      .eq("id", itemId)
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (itemErr || !item) return json({ error: "Item not found" }, 404);
    const it = item as any;

    if (Number(it.quantity) > threshold) {
      return json({ skipped: true, reason: "above threshold" });
    }
    // Crossing check: only alert when qty just crossed from above to at/below threshold.
    if (previousQty !== null && Number(previousQty) <= threshold) {
      return json({ skipped: true, reason: "already below threshold" });
    }

    // Resolve tenant users matching recipient emails so we can write in-app notifications.
    const { data: recipientProfiles } = await admin
      .from("profiles")
      .select("id, email")
      .eq("tenant_id", tenantId)
      .in("email", recipients);
    const emailToUserId = new Map<string, string>(
      (recipientProfiles ?? []).map((p: any) => [String(p.email).toLowerCase(), p.id as string]),
    );

    const results = await Promise.allSettled(
      recipients.map((email) =>
        admin.functions.invoke("send-notification-email", {
          body: {
            event_type: "inventory_low_stock",
            user_email: email,
            title: `Low stock: ${it.item_name}`,
            message: `${it.item_name} is at ${it.quantity} ${it.unit}, at or below the low-stock threshold (${threshold}).`,
            module: "delivery",
            entity_id: it.id,
            entity_type: "inventory_item",
            details: {
              "Item": it.item_name,
              "SKU": it.sku || "—",
              "Category": it.category || "—",
              "Quantity": `${it.quantity} ${it.unit}`,
              "Threshold": String(threshold),
              "Location": it.location || "—",
              "Status": it.status || "—",
              "Triggered by": (profile as any)?.full_name || user.email || "—",
            },
            priority: "high",
          },
        }),
      ),
    );

    const sent = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - sent;

    // In-app notifications for tenant users whose emails are on the recipient list.
    const inAppRows = Array.from(emailToUserId.values()).map((uid) => ({
      user_id: uid,
      tenant_id: tenantId,
      notification_type: "general" as const,
      module_source: "inventory",
      title: `Low stock: ${it.item_name}`,
      message: `${it.item_name} is at ${it.quantity} ${it.unit} (threshold ${threshold}).`,
      priority: "high",
      related_entity_id: it.id,
      related_entity_type: "inventory_item",
    }));
    let inApp = 0;
    if (inAppRows.length > 0) {
      const { error: nErr, count } = await admin
        .from("notifications")
        .insert(inAppRows, { count: "exact" });
      if (!nErr) inApp = count ?? inAppRows.length;
    }

    await admin
      .from("inventory_alert_settings")
      .update({ last_notified_at: new Date().toISOString() })
      .eq("tenant_id", tenantId);

    return json({ sent, failed, in_app: inApp, recipients: recipients.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
