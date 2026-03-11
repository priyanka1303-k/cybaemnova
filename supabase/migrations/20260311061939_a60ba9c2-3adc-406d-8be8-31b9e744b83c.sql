
-- Tighten RLS policies using tenant isolation
DROP POLICY IF EXISTS "Authenticated users can manage purchase activity comments" ON public.purchase_activity_comments;
DROP POLICY IF EXISTS "Authenticated users can manage purchase activity subtasks" ON public.purchase_activity_subtasks;
DROP POLICY IF EXISTS "Authenticated users can manage purchase activity attachments" ON public.purchase_activity_attachments;
DROP POLICY IF EXISTS "Authenticated users can view purchase activity history" ON public.purchase_activity_history;

-- Comments: tenant-scoped
CREATE POLICY "tenant_comments_select" ON public.purchase_activity_comments FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_comments_insert" ON public.purchase_activity_comments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "tenant_comments_update" ON public.purchase_activity_comments FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "tenant_comments_delete" ON public.purchase_activity_comments FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Subtasks: tenant-scoped
CREATE POLICY "tenant_subtasks_select" ON public.purchase_activity_subtasks FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_subtasks_insert" ON public.purchase_activity_subtasks FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_subtasks_update" ON public.purchase_activity_subtasks FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_subtasks_delete" ON public.purchase_activity_subtasks FOR DELETE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Attachments: tenant-scoped
CREATE POLICY "tenant_attachments_select" ON public.purchase_activity_attachments FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_attachments_insert" ON public.purchase_activity_attachments FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_attachments_delete" ON public.purchase_activity_attachments FOR DELETE TO authenticated
  USING (uploaded_by = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- History: tenant-scoped read-only for users, insert for system
CREATE POLICY "tenant_history_select" ON public.purchase_activity_history FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_history_insert" ON public.purchase_activity_history FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
