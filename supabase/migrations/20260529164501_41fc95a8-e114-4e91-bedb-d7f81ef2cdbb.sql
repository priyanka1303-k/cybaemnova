
CREATE TABLE public.portal_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  industry text,
  website text,
  gst_number text,
  email text,
  phone text,
  address text,
  city text,
  state text,
  country text,
  status text NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification','under_review','approved','rejected')),
  rejection_reason text,
  health_score integer DEFAULT 70 CHECK (health_score BETWEEN 0 AND 100),
  account_manager_id uuid,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  default_sla_id uuid,
  created_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, code)
);
CREATE INDEX idx_portal_companies_tenant_v2 ON public.portal_companies(tenant_id);
CREATE INDEX idx_portal_companies_status_v2 ON public.portal_companies(status);
CREATE INDEX idx_portal_companies_name_v2 ON public.portal_companies(tenant_id, lower(name));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.portal_companies TO authenticated;
GRANT ALL ON public.portal_companies TO service_role;
ALTER TABLE public.portal_companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view tenant companies" ON public.portal_companies
  FOR SELECT TO authenticated USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Staff manage tenant companies" ON public.portal_companies
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_portal_companies_updated
BEFORE UPDATE ON public.portal_companies
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ----- portal_company_locations -----
CREATE TABLE public.portal_company_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.portal_companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  location_type text DEFAULT 'branch' CHECK (location_type IN ('head_office','branch','warehouse','data_center','other')),
  address text,
  city text,
  state text,
  country text,
  is_primary boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_portal_company_locations_company ON public.portal_company_locations(company_id);
CREATE INDEX idx_portal_company_locations_tenant ON public.portal_company_locations(tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.portal_company_locations TO authenticated;
GRANT ALL ON public.portal_company_locations TO service_role;
ALTER TABLE public.portal_company_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view tenant company locations" ON public.portal_company_locations
  FOR SELECT TO authenticated USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Staff manage tenant company locations" ON public.portal_company_locations
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_portal_company_locations_updated BEFORE UPDATE ON public.portal_company_locations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ----- portal_company_members -----
CREATE TABLE public.portal_company_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.portal_companies(id) ON DELETE CASCADE,
  portal_user_id uuid NOT NULL REFERENCES public.portal_users(id) ON DELETE CASCADE,
  member_role text NOT NULL DEFAULT 'end_user'
    CHECK (member_role IN ('company_admin','dept_manager','end_user','approver','billing_contact')),
  location_id uuid REFERENCES public.portal_company_locations(id) ON DELETE SET NULL,
  department text,
  employee_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','rejected')),
  is_primary_company boolean DEFAULT true,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, portal_user_id)
);
CREATE INDEX idx_portal_company_members_user ON public.portal_company_members(portal_user_id);
CREATE INDEX idx_portal_company_members_company ON public.portal_company_members(company_id);
CREATE INDEX idx_portal_company_members_status ON public.portal_company_members(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.portal_company_members TO authenticated;
GRANT ALL ON public.portal_company_members TO service_role;
ALTER TABLE public.portal_company_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view tenant company members" ON public.portal_company_members
  FOR SELECT TO authenticated USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Staff manage tenant company members" ON public.portal_company_members
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

CREATE TRIGGER trg_portal_company_members_updated BEFORE UPDATE ON public.portal_company_members
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ----- portal_company_approvals -----
CREATE TABLE public.portal_company_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.portal_companies(id) ON DELETE CASCADE,
  approver_id uuid,
  decision text NOT NULL CHECK (decision IN ('approved','rejected','under_review')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_portal_company_approvals_company ON public.portal_company_approvals(company_id);

GRANT SELECT, INSERT ON public.portal_company_approvals TO authenticated;
GRANT ALL ON public.portal_company_approvals TO service_role;
ALTER TABLE public.portal_company_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff view tenant company approvals" ON public.portal_company_approvals
  FOR SELECT TO authenticated USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "Staff insert tenant company approvals" ON public.portal_company_approvals
  FOR INSERT TO authenticated WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- ----- support_tickets extension -----
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.portal_companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS location_id uuid REFERENCES public.portal_company_locations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_manager_id uuid,
  ADD COLUMN IF NOT EXISTS customer_category text;
CREATE INDEX IF NOT EXISTS idx_support_tickets_company ON public.support_tickets(company_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_location ON public.support_tickets(location_id);

-- ----- inherit company on ticket insert -----
CREATE OR REPLACE FUNCTION public.fn_inherit_company_from_portal_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m RECORD;
BEGIN
  IF NEW.raised_by IS NULL THEN RETURN NEW; END IF;
  SELECT pcm.company_id, pcm.location_id, pc.account_manager_id, pc.client_id
  INTO m
  FROM public.portal_company_members pcm
  JOIN public.portal_companies pc ON pc.id = pcm.company_id
  WHERE pcm.portal_user_id = NEW.raised_by
    AND pcm.status = 'active'
    AND pcm.tenant_id = NEW.tenant_id
  ORDER BY pcm.is_primary_company DESC, pcm.created_at DESC
  LIMIT 1;
  IF FOUND THEN
    IF NEW.company_id IS NULL THEN NEW.company_id := m.company_id; END IF;
    IF NEW.location_id IS NULL THEN NEW.location_id := m.location_id; END IF;
    IF NEW.account_manager_id IS NULL THEN NEW.account_manager_id := m.account_manager_id; END IF;
    IF NEW.client_id IS NULL AND m.client_id IS NOT NULL THEN NEW.client_id := m.client_id; END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_inherit_company_on_support_ticket ON public.support_tickets;
CREATE TRIGGER trg_inherit_company_on_support_ticket
BEFORE INSERT ON public.support_tickets
FOR EACH ROW EXECUTE FUNCTION public.fn_inherit_company_from_portal_user();

-- ----- on approval -> create CRM client + activate members -----
CREATE OR REPLACE FUNCTION public.fn_on_company_approved()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_client_id uuid;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    NEW.approved_at := COALESCE(NEW.approved_at, now());
    IF NEW.client_id IS NULL THEN
      INSERT INTO public.clients (
        tenant_id, business_name, email, mobile, industry, website,
        address_line1, city, state, country, gst_number, created_by
      ) VALUES (
        NEW.tenant_id, NEW.name, NEW.email, NEW.phone, NEW.industry, NEW.website,
        NEW.address, NEW.city, NEW.state, NEW.country, NEW.gst_number, NEW.approved_by
      ) RETURNING id INTO v_client_id;
      NEW.client_id := v_client_id;
    END IF;

    UPDATE public.portal_company_members
      SET status = 'active', approved_by = NEW.approved_by, approved_at = now()
      WHERE company_id = NEW.id AND status = 'pending';

    UPDATE public.portal_users pu
      SET client_id = NEW.client_id
      FROM public.portal_company_members pcm
      WHERE pcm.company_id = NEW.id
        AND pcm.portal_user_id = pu.id
        AND (pu.client_id IS NULL OR pu.client_id <> NEW.client_id);
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_on_company_approved ON public.portal_companies;
CREATE TRIGGER trg_on_company_approved
BEFORE UPDATE ON public.portal_companies
FOR EACH ROW EXECUTE FUNCTION public.fn_on_company_approved();
