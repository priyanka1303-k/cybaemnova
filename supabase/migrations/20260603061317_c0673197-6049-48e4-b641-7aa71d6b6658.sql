-- =========================================================
-- Phase 2: Leave, Shift, Holiday, Attendance enhancements
-- =========================================================

-- ---------- hr_leave_types ----------
CREATE TABLE IF NOT EXISTS public.hr_leave_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  is_paid BOOLEAN NOT NULL DEFAULT true,
  max_days_per_year NUMERIC(6,2),
  color TEXT,
  accrual_type TEXT DEFAULT 'yearly', -- yearly/monthly/none
  accrual_value NUMERIC(6,2),
  carry_forward_allowed BOOLEAN NOT NULL DEFAULT false,
  carry_forward_max NUMERIC(6,2),
  zoho_leave_type_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_leave_types TO authenticated;
GRANT ALL ON public.hr_leave_types TO service_role;
ALTER TABLE public.hr_leave_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view leave_types" ON public.hr_leave_types FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage leave_types" ON public.hr_leave_types FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_hr_leave_types_tenant ON public.hr_leave_types(tenant_id);

-- ---------- hr_leave_balances ----------
CREATE TABLE IF NOT EXISTS public.hr_leave_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  leave_type_id UUID NOT NULL,
  year INTEGER NOT NULL,
  allocated NUMERIC(6,2) NOT NULL DEFAULT 0,
  used NUMERIC(6,2) NOT NULL DEFAULT 0,
  pending NUMERIC(6,2) NOT NULL DEFAULT 0,
  carry_forward NUMERIC(6,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, leave_type_id, year)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_leave_balances TO authenticated;
GRANT ALL ON public.hr_leave_balances TO service_role;
ALTER TABLE public.hr_leave_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view leave_balances" ON public.hr_leave_balances FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage leave_balances" ON public.hr_leave_balances FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_hr_leave_balances_emp ON public.hr_leave_balances(employee_id, year);

-- ---------- hr_leave_requests ----------
CREATE TABLE IF NOT EXISTS public.hr_leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  leave_type_id UUID NOT NULL,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  total_days NUMERIC(5,2) NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending/approved/rejected/cancelled
  approver_id UUID,
  approver_comment TEXT,
  approved_at TIMESTAMPTZ,
  zoho_leave_id TEXT,
  sync_status TEXT DEFAULT 'pending', -- pending/synced/failed/local_only
  sync_error TEXT,
  last_synced_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_leave_requests TO authenticated;
GRANT ALL ON public.hr_leave_requests TO service_role;
ALTER TABLE public.hr_leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view leave_requests" ON public.hr_leave_requests FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage leave_requests" ON public.hr_leave_requests FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_hr_leave_requests_emp ON public.hr_leave_requests(employee_id, from_date);
CREATE INDEX IF NOT EXISTS idx_hr_leave_requests_status ON public.hr_leave_requests(tenant_id, status);

-- ---------- hr_shifts ----------
CREATE TABLE IF NOT EXISTS public.hr_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  break_minutes INTEGER NOT NULL DEFAULT 60,
  weekly_off TEXT[] DEFAULT ARRAY['SUN'],
  grace_minutes INTEGER NOT NULL DEFAULT 10,
  is_night_shift BOOLEAN NOT NULL DEFAULT false,
  zoho_shift_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_shifts TO authenticated;
GRANT ALL ON public.hr_shifts TO service_role;
ALTER TABLE public.hr_shifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view shifts" ON public.hr_shifts FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage shifts" ON public.hr_shifts FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ---------- hr_employee_shifts ----------
CREATE TABLE IF NOT EXISTS public.hr_employee_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  shift_id UUID NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_employee_shifts TO authenticated;
GRANT ALL ON public.hr_employee_shifts TO service_role;
ALTER TABLE public.hr_employee_shifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view emp_shifts" ON public.hr_employee_shifts FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage emp_shifts" ON public.hr_employee_shifts FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_hr_employee_shifts_emp ON public.hr_employee_shifts(employee_id, effective_from);

-- ---------- hr_holidays ----------
CREATE TABLE IF NOT EXISTS public.hr_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  holiday_date DATE NOT NULL,
  holiday_type TEXT NOT NULL DEFAULT 'public', -- public/restricted/optional
  region TEXT,
  location TEXT,
  is_optional BOOLEAN NOT NULL DEFAULT false,
  zoho_holiday_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_holidays TO authenticated;
GRANT ALL ON public.hr_holidays TO service_role;
ALTER TABLE public.hr_holidays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant view holidays" ON public.hr_holidays FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage holidays" ON public.hr_holidays FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_hr_holidays_tenant_date ON public.hr_holidays(tenant_id, holiday_date);

-- ---------- extend hr_attendance ----------
ALTER TABLE public.hr_attendance
  ADD COLUMN IF NOT EXISTS shift_id UUID,
  ADD COLUMN IF NOT EXISTS overtime_minutes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS late_minutes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS early_exit_minutes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS exception_flag TEXT,
  ADD COLUMN IF NOT EXISTS correction_status TEXT, -- requested/approved/rejected
  ADD COLUMN IF NOT EXISTS correction_reason TEXT,
  ADD COLUMN IF NOT EXISTS corrected_by UUID,
  ADD COLUMN IF NOT EXISTS corrected_at TIMESTAMPTZ;

-- ---------- updated_at triggers ----------
DO $$ BEGIN
  CREATE TRIGGER trg_hr_leave_types_updated BEFORE UPDATE ON public.hr_leave_types
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_hr_leave_balances_updated BEFORE UPDATE ON public.hr_leave_balances
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_hr_leave_requests_updated BEFORE UPDATE ON public.hr_leave_requests
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER trg_hr_shifts_updated BEFORE UPDATE ON public.hr_shifts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
