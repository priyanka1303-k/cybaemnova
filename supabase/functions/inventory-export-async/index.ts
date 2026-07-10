// Async CSV export for large inventory result sets (>10k rows).
// - Creates a row in inventory_export_jobs
// - Runs the export in the background (EdgeRuntime.waitUntil)
// - Uploads the CSV to the inventory-exports storage bucket
// - Signs a download URL and emails the requesting user when ready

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

interface Filters {
  search?: string;
  category?: string;
  status?: string;
  lowOnly?: boolean;
  lowThreshold?: number;
  sortKey?: string;
  sortDir?: "asc" | "desc";
}

const CSV_COLUMNS: Array<{ key: string; label: string }> = [
  { key: "item_name", label: "Item Name" },
  { key: "sku", label: "SKU" },
  { key: "category", label: "Category" },
  { key: "quantity", label: "Quantity" },
  { key: "unit", label: "Unit" },
  { key: "unit_cost", label: "Unit Cost" },
  { key: "total_value", label: "Total Value" },
  { key: "location", label: "Location" },
  { key: "status", label: "Status" },
  { key: "item_description", label: "Description" },
  { key: "notes", label: "Notes" },
  { key: "updated_at", label: "Updated At" },
];

const escCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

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

    const { data: profile } = await admin
      .from("profiles")
      .select("tenant_id")
      .eq("id", user.id)
      .maybeSingle();
    const tenantId = (profile as { tenant_id?: string } | null)?.tenant_id;
    if (!tenantId) return json({ error: "No tenant" }, 403);

    const body = await req.json().catch(() => ({}));
    const filters: Filters = (body?.filters ?? {}) as Filters;

    const userEmail =
      (body?.user_email as string | undefined) ?? user.email ?? "";
    if (!userEmail) return json({ error: "Missing user email" }, 400);

    // Create job row
    const { data: job, error: jobErr } = await admin
      .from("inventory_export_jobs")
      .insert({
        tenant_id: tenantId,
        user_id: user.id,
        user_email: userEmail,
        filters: filters as unknown as Record<string, unknown>,
        status: "pending",
      })
      .select()
      .single();
    if (jobErr) return json({ error: jobErr.message }, 500);

    // Kick off background work; respond immediately
    // @ts-ignore EdgeRuntime is available on Supabase Edge Runtime
    EdgeRuntime.waitUntil(runExport(admin, job.id, tenantId, filters, userEmail));

    return json({ job_id: job.id, status: "pending" }, 202);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

async function runExport(
  admin: ReturnType<typeof createClient>,
  jobId: string,
  tenantId: string,
  filters: Filters,
  userEmail: string,
) {
  const started = Date.now();
  try {
    await admin
      .from("inventory_export_jobs")
      .update({ status: "running" })
      .eq("id", jobId);

    // Build query with same semantics as the UI
    const buildBase = () => {
      let q = admin
        .from("procurement_inventory")
        .select(
          "item_name, sku, category, quantity, unit, unit_cost, total_value, location, status, item_description, notes, updated_at",
        )
        .eq("tenant_id", tenantId);
      if (filters.category && filters.category !== "all")
        q = q.eq("category", filters.category);
      if (filters.status && filters.status !== "all")
        q = q.eq("status", filters.status);
      if (filters.lowOnly)
        q = q.lte("quantity", filters.lowThreshold ?? 5);
      if (filters.search) {
        const s = filters.search;
        q = q.or(
          `item_name.ilike.%${s}%,sku.ilike.%${s}%,location.ilike.%${s}%`,
        );
      }
      const sortKey = filters.sortKey || "updated_at";
      const sortAsc = (filters.sortDir || "desc") === "asc";
      q = q.order(sortKey, { ascending: sortAsc });
      return q;
    };

    // Page through the whole result set
    const PAGE = 5000;
    let offset = 0;
    let total = 0;
    const chunks: string[] = [];
    chunks.push(CSV_COLUMNS.map((c) => c.label).join(","));

    while (true) {
      const { data, error } = await buildBase().range(offset, offset + PAGE - 1);
      if (error) throw error;
      const rows = (data as Array<Record<string, unknown>>) || [];
      if (rows.length === 0) break;
      for (const r of rows) {
        chunks.push(CSV_COLUMNS.map((c) => escCell(r[c.key])).join(","));
      }
      total += rows.length;
      if (rows.length < PAGE) break;
      offset += PAGE;
      // Safety cap: 500k rows
      if (total >= 500_000) break;
    }

    const csv = "\uFEFF" + chunks.join("\n");
    const bytes = new TextEncoder().encode(csv);

    const filePath = `${_folder(jobId, tenantId, /* uid */ "")}${jobId}.csv`;
    // Store under user's uid folder for RLS on read
    const { data: jobRow } = await admin
      .from("inventory_export_jobs")
      .select("user_id")
      .eq("id", jobId)
      .single();
    const userId = (jobRow as { user_id: string }).user_id;
    const path = `${userId}/${jobId}.csv`;

    const { error: upErr } = await admin.storage
      .from("inventory-exports")
      .upload(path, bytes, {
        contentType: "text/csv; charset=utf-8",
        upsert: true,
      });
    if (upErr) throw upErr;

    // Signed URL valid for 7 days
    const { data: signed, error: signErr } = await admin.storage
      .from("inventory-exports")
      .createSignedUrl(path, 60 * 60 * 24 * 7);
    if (signErr) throw signErr;
    const url = signed.signedUrl;

    await admin
      .from("inventory_export_jobs")
      .update({
        status: "completed",
        row_count: total,
        file_path: path,
        download_url: url,
        completed_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .eq("id", jobId);

    // Notify user
    try {
      await admin.functions.invoke("send-notification-email", {
        body: {
          event_type: "inventory_export_ready",
          user_email: userEmail,
          title: "Your inventory export is ready",
          message: `Your inventory CSV export finished with ${total.toLocaleString()} rows. The download link is valid for 7 days.`,
          module: "delivery",
          entity_id: jobId,
          entity_type: "inventory_export_job",
          details: {
            "Row count": String(total),
            "Runtime": `${Math.round((Date.now() - started) / 1000)}s`,
            "Download": url,
          },
          priority: "normal",
        },
      });
    } catch (_) {
      // best-effort
    }

    // In-app notification so the user doesn't need to poll the jobs dialog.
    try {
      await admin.from("notifications").insert({
        user_id: userId,
        tenant_id: tenantId,
        notification_type: "general",
        module_source: "inventory",
        title: "Inventory export ready",
        message: `Your CSV export with ${total.toLocaleString()} rows is ready to download.`,
        priority: "normal",
        related_entity_id: jobId,
        related_entity_type: "inventory_export_job",
      });
    } catch (_) {
      // best-effort
    }
  } catch (err) {
    await admin
      .from("inventory_export_jobs")
      .update({
        status: "failed",
        error: (err as Error).message,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
    // Notify failure in-app too.
    try {
      const { data: jr } = await admin
        .from("inventory_export_jobs")
        .select("user_id, tenant_id")
        .eq("id", jobId)
        .single();
      const j = jr as { user_id: string; tenant_id: string } | null;
      if (j) {
        await admin.from("notifications").insert({
          user_id: j.user_id,
          tenant_id: j.tenant_id,
          notification_type: "general",
          module_source: "inventory",
          title: "Inventory export failed",
          message: (err as Error).message || "Export failed. Please try again.",
          priority: "high",
          related_entity_id: jobId,
          related_entity_type: "inventory_export_job",
        });
      }
    } catch (_) { /* ignore */ }
  }
}

// Compute storage folder placeholder (kept for clarity in traces)
function _folder(_jobId: string, _tenantId: string, _uid: string) {
  return "";
}
