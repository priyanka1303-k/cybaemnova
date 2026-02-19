
-- ============================================================
-- AI DISCOVERY MASTER DATA TABLES
-- ============================================================

-- 1. COUNTRIES MASTER (ISO 3166-1)
CREATE TABLE IF NOT EXISTS public.countries_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_name TEXT NOT NULL,
  iso_code_2 CHAR(2) NOT NULL UNIQUE,
  iso_code_3 CHAR(3) NOT NULL UNIQUE,
  region TEXT,
  flag_emoji TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT DEFAULT 999
);
CREATE INDEX IF NOT EXISTS idx_countries_iso2 ON public.countries_master(iso_code_2);
CREATE INDEX IF NOT EXISTS idx_countries_active ON public.countries_master(is_active);

-- 2. CITIES MASTER (Major global B2B cities)
CREATE TABLE IF NOT EXISTS public.cities_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_name TEXT NOT NULL,
  country_id UUID NOT NULL REFERENCES public.countries_master(id),
  state TEXT,
  is_major BOOLEAN NOT NULL DEFAULT false,
  latitude NUMERIC(10,6),
  longitude NUMERIC(10,6),
  display_order INT DEFAULT 999
);
CREATE INDEX IF NOT EXISTS idx_cities_country_id ON public.cities_master(country_id);
CREATE INDEX IF NOT EXISTS idx_cities_major ON public.cities_master(is_major);

-- 3. INDUSTRIES MASTER (LinkedIn / NAICS-aligned taxonomy)
CREATE TABLE IF NOT EXISTS public.industries_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_name TEXT NOT NULL,
  industry_code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  parent_industry TEXT,
  ai_weight NUMERIC(3,2) DEFAULT 1.0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT DEFAULT 999
);
CREATE INDEX IF NOT EXISTS idx_industries_category ON public.industries_master(category);
CREATE INDEX IF NOT EXISTS idx_industries_active ON public.industries_master(is_active);

-- 4. EMPLOYEE RANGES MASTER
CREATE TABLE IF NOT EXISTS public.employee_ranges_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  range_label TEXT NOT NULL,
  min_value INT NOT NULL,
  max_value INT,
  segment_type TEXT NOT NULL,
  apollo_filter TEXT,
  display_order INT NOT NULL
);

-- 5. SIGNAL TYPES MASTER (AI-mapped)
CREATE TABLE IF NOT EXISTS public.signal_types_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  signal_key TEXT NOT NULL UNIQUE,
  signal_name TEXT NOT NULL,
  signal_description TEXT,
  ai_category TEXT NOT NULL,
  weight INT NOT NULL DEFAULT 10,
  icon TEXT,
  color TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT DEFAULT 999
);

-- 6. DISCOVERY CRITERIA (structured, tenant-isolated)
CREATE TABLE IF NOT EXISTS public.discovery_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  country_ids UUID[] DEFAULT '{}',
  city_ids UUID[] DEFAULT '{}',
  industry_ids UUID[] DEFAULT '{}',
  employee_range_id UUID REFERENCES public.employee_ranges_master(id),
  signal_type_ids UUID[] DEFAULT '{}',
  daily_cap INT NOT NULL DEFAULT 50,
  frequency_hours INT NOT NULL DEFAULT 24,
  is_auto_enabled BOOLEAN NOT NULL DEFAULT false,
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ,
  total_discovered_today INT NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_discovery_criteria_tenant ON public.discovery_criteria(tenant_id);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS trg_discovery_criteria_updated_at ON public.discovery_criteria;
CREATE TRIGGER trg_discovery_criteria_updated_at
  BEFORE UPDATE ON public.discovery_criteria
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. RLS POLICIES
ALTER TABLE public.countries_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.industries_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_ranges_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signal_types_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_criteria ENABLE ROW LEVEL SECURITY;

-- Master tables: read-only for all authenticated users
CREATE POLICY "countries_read" ON public.countries_master FOR SELECT TO authenticated USING (true);
CREATE POLICY "cities_read" ON public.cities_master FOR SELECT TO authenticated USING (true);
CREATE POLICY "industries_read" ON public.industries_master FOR SELECT TO authenticated USING (true);
CREATE POLICY "employee_ranges_read" ON public.employee_ranges_master FOR SELECT TO authenticated USING (true);
CREATE POLICY "signal_types_read" ON public.signal_types_master FOR SELECT TO authenticated USING (true);

-- Discovery criteria: tenant-isolated
CREATE POLICY "discovery_criteria_select" ON public.discovery_criteria FOR SELECT TO authenticated
  USING (tenant_id = public.get_my_tenant_id());
CREATE POLICY "discovery_criteria_insert" ON public.discovery_criteria FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_my_tenant_id());
CREATE POLICY "discovery_criteria_update" ON public.discovery_criteria FOR UPDATE TO authenticated
  USING (tenant_id = public.get_my_tenant_id())
  WITH CHECK (tenant_id = public.get_my_tenant_id());
