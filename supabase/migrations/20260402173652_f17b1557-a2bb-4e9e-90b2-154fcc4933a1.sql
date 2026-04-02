
-- 1. Add current_stage_id to closures for pipeline tracking
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS current_stage_id UUID REFERENCES public.pipeline_stages(id);

-- 2. Add snooze_until and reminder_at to tasks for follow-up/reminder engine
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS snooze_until TIMESTAMPTZ;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS reminder_at TIMESTAMPTZ;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS is_reminder_sent BOOLEAN DEFAULT false;

-- 3. Create follow_up_reminders table for standalone reminders
CREATE TABLE IF NOT EXISTS public.follow_up_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  reminder_date DATE NOT NULL,
  reminder_time TIME,
  title TEXT NOT NULL,
  notes TEXT,
  is_completed BOOLEAN DEFAULT false,
  is_snoozed BOOLEAN DEFAULT false,
  snoozed_until TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.follow_up_reminders ENABLE ROW LEVEL SECURITY;

-- RLS for follow_up_reminders: users see own reminders, managers see team
CREATE POLICY "Users see own reminders" ON public.follow_up_reminders
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    user_id = auth.uid()
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'sales_manager'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
  )
);

CREATE POLICY "Users create own reminders" ON public.follow_up_reminders
FOR INSERT WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
  AND user_id = auth.uid()
);

CREATE POLICY "Users update own reminders" ON public.follow_up_reminders
FOR UPDATE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND user_id = auth.uid()
);

CREATE POLICY "Users delete own reminders" ON public.follow_up_reminders
FOR DELETE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND user_id = auth.uid()
);
