import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export type LdrStatus = "pending" | "imported" | "rejected";
export type LdrSource = "ai" | "google_maps" | "firecrawl" | "csv" | "linkedin" | "manual";

export interface LeadDiscoveryResult {
  id: string;
  tenant_id: string;
  source: LdrSource;
  company_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  linkedin_url: string | null;
  industry: string | null;
  country: string | null;
  city: string | null;
  employee_size: string | null;
  business_type: string | null;
  service_need: string | null;
  lead_score: number;
  tags: string[];
  ai_analysis: string | null;
  duplicate_status: "unique" | "duplicate" | "similar";
  duplicate_of_type: string | null;
  duplicate_of_id: string | null;
  status: LdrStatus;
  imported_prospect_id: string | null;
  rejection_reason: string | null;
  assigned_to: string | null;
  search_batch_id: string | null;
  created_at: string;
}

export function useDiscoveryResults(filter: { status?: LdrStatus; source?: LdrSource } = {}) {
  return useQuery({
    queryKey: ["lead_discovery_results", filter],
    queryFn: async () => {
      let q = (supabase as any).from("lead_discovery_results")
        .select("*").order("created_at", { ascending: false }).limit(200);
      if (filter.status) q = q.eq("status", filter.status);
      if (filter.source) q = q.eq("source", filter.source);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as LeadDiscoveryResult[];
    },
  });
}

export function useDiscoveryStats() {
  return useQuery({
    queryKey: ["lead_discovery_stats"],
    queryFn: async () => {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const { data, error } = await (supabase as any).from("lead_discovery_results")
        .select("status, lead_score, created_at, imported_prospect_id").limit(2000);
      if (error) throw error;
      const rows = (data || []) as Array<{ status: LdrStatus; lead_score: number; created_at: string; imported_prospect_id: string | null }>;
      const todayRows = rows.filter(r => new Date(r.created_at) >= today);
      return {
        today: todayRows.length,
        highPotential: rows.filter(r => r.lead_score >= 75 && r.status === "pending").length,
        imported: rows.filter(r => r.status === "imported").length,
        pending: rows.filter(r => r.status === "pending").length,
        rejected: rows.filter(r => r.status === "rejected").length,
      };
    },
  });
}

export function useRunDiscovery() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data, error } = await supabase.functions.invoke("lead-discovery-search", { body: payload });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || "Search failed");
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["lead_discovery_results"] });
      qc.invalidateQueries({ queryKey: ["lead_discovery_stats"] });
      qc.invalidateQueries({ queryKey: ["prospects"] });
      const autoMsg = data.auto_imported ? ` · ${data.auto_imported} auto-imported` : "";
      toast({
        title: "🔍 Discovery complete",
        description: `${data.total} candidates · ${data.unique} unique · ${data.duplicates} duplicates${autoMsg}`,
      });
    },
    onError: (err: any) => {
      toast({ title: "Discovery failed", description: err.message, variant: "destructive" });
    },
  });
}

export function useImportDiscovery() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (payload: { ids: string[]; assigned_to?: string | null; extra_tags?: string[] }) => {
      const { data, error } = await supabase.functions.invoke("lead-discovery-import", { body: payload });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || "Import failed");
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["lead_discovery_results"] });
      qc.invalidateQueries({ queryKey: ["lead_discovery_stats"] });
      qc.invalidateQueries({ queryKey: ["prospects"] });
      toast({
        title: "✅ Imported to Prospect Hub",
        description: `${data.imported} added · ${data.skipped} skipped${data.errors?.length ? ` · ${data.errors.length} errors` : ""}`,
      });
    },
    onError: (err: any) => {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    },
  });
}

export function useRejectDiscovery() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ ids, reason }: { ids: string[]; reason?: string }) => {
      const { error } = await (supabase as any).from("lead_discovery_results")
        .update({ status: "rejected", rejection_reason: reason || "Manually rejected" })
        .in("id", ids);
      if (error) throw error;
      return ids.length;
    },
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: ["lead_discovery_results"] });
      qc.invalidateQueries({ queryKey: ["lead_discovery_stats"] });
      toast({ title: "Rejected", description: `${n} discovery result(s) rejected` });
    },
  });
}

export function useTagDiscovery() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ ids, tags }: { ids: string[]; tags: string[] }) => {
      // Read each, merge tags (no array_append RPC available generically)
      const { data: rows } = await (supabase as any).from("lead_discovery_results")
        .select("id, tags").in("id", ids);
      for (const r of rows || []) {
        const merged = Array.from(new Set([...(r.tags || []), ...tags]));
        await (supabase as any).from("lead_discovery_results").update({ tags: merged }).eq("id", r.id);
      }
      return ids.length;
    },
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: ["lead_discovery_results"] });
      toast({ title: "Tagged", description: `${n} record(s) updated` });
    },
  });
}
