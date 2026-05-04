
DROP POLICY IF EXISTS "Tenant users can insert sub_deals" ON public.sub_deals;
DROP POLICY IF EXISTS "Tenant users can update sub_deals" ON public.sub_deals;
DROP POLICY IF EXISTS "Tenant users can delete sub_deals" ON public.sub_deals;
DROP POLICY IF EXISTS "Tenant users can view sub_deals" ON public.sub_deals;

CREATE POLICY "Tenant users can view sub_deals" ON public.sub_deals
  FOR SELECT USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Tenant users can insert sub_deals" ON public.sub_deals
  FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Tenant users can update sub_deals" ON public.sub_deals
  FOR UPDATE USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Tenant users can delete sub_deals" ON public.sub_deals
  FOR DELETE USING (tenant_id = public.get_user_tenant_id());
