CREATE TABLE public.support_ticket_assignees (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  assigned_by uuid,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(ticket_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.support_ticket_assignees TO authenticated;
GRANT ALL ON public.support_ticket_assignees TO service_role;

ALTER TABLE public.support_ticket_assignees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "support_ticket_assignees_tenant_select" ON public.support_ticket_assignees
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.tenant_id = public.get_user_tenant_id())
  );
CREATE POLICY "support_ticket_assignees_tenant_insert" ON public.support_ticket_assignees
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.tenant_id = public.get_user_tenant_id())
  );
CREATE POLICY "support_ticket_assignees_tenant_delete" ON public.support_ticket_assignees
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.tenant_id = public.get_user_tenant_id())
  );

CREATE INDEX idx_support_ticket_assignees_ticket ON public.support_ticket_assignees(ticket_id);
CREATE INDEX idx_support_ticket_assignees_user ON public.support_ticket_assignees(user_id);