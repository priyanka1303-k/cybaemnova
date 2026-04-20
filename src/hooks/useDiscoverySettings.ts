import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface DiscoverySettings {
  id: string;
  tenant_id: string;
  auto_import: boolean;
  default_assignee: string | null;
  min_score_threshold: number;
  default_tags: string[];
}

export function useDiscoverySettings() {
  return useQuery({
    queryKey: ["discovery_settings"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("discovery_settings")
        .select("*")
        .maybeSingle();
      if (error && error.code !== "PGRST116") throw error;
      return (data || null) as DiscoverySettings | null;
    },
  });
}

export function useSaveDiscoverySettings() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (patch: Partial<DiscoverySettings>) => {
      const { data: ud } = await supabase.auth.getUser();
      if (!ud.user) throw new Error("Not authenticated");
      const { data: prof } = await supabase
        .from("profiles").select("tenant_id").eq("id", ud.user.id).single();
      if (!prof?.tenant_id) throw new Error("Tenant not found");

      const { data: existing } = await (supabase as any)
        .from("discovery_settings").select("id").eq("tenant_id", prof.tenant_id).maybeSingle();

      if (existing?.id) {
        const { error } = await (supabase as any)
          .from("discovery_settings").update(patch).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any)
          .from("discovery_settings").insert({ tenant_id: prof.tenant_id, ...patch });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["discovery_settings"] });
      toast({ title: "Settings saved" });
    },
    onError: (err: any) => {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    },
  });
}

export function useTenantTeam() {
  return useQuery({
    queryKey: ["tenant_team_min"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("is_active", true)
        .order("full_name");
      if (error) throw error;
      return data as Array<{ id: string; full_name: string | null; email: string | null }>;
    },
  });
}
