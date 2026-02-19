
-- Fix RLS on global master tables (read-only for all authenticated)
ALTER TABLE public.ai_capabilities_master ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can read ai_capabilities_master" ON public.ai_capabilities_master
  FOR SELECT TO authenticated USING (true);

ALTER TABLE public.features_master ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can read features_master" ON public.features_master
  FOR SELECT TO authenticated USING (true);

ALTER TABLE public.modules_master ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can read modules_master" ON public.modules_master
  FOR SELECT TO authenticated USING (true);

ALTER TABLE public.system_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can read system_roles" ON public.system_roles
  FOR SELECT TO authenticated USING (true);
