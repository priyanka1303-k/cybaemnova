
-- Create client_locations table for multiple locations per client
CREATE TABLE public.client_locations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  location_name text NOT NULL,
  address text,
  city text,
  state text,
  postal_code text,
  country text,
  contact_person text,
  contact_phone text,
  is_primary boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add client_location_id to field_service_visits
ALTER TABLE public.field_service_visits 
ADD COLUMN IF NOT EXISTS client_location_id uuid REFERENCES public.client_locations(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.client_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view client locations"
  ON public.client_locations FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert client locations"
  ON public.client_locations FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update client locations"
  ON public.client_locations FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete client locations"
  ON public.client_locations FOR DELETE TO authenticated USING (true);

-- Indexes
CREATE INDEX idx_client_locations_client_id ON public.client_locations(client_id);
CREATE INDEX idx_client_locations_tenant_id ON public.client_locations(tenant_id);
CREATE INDEX idx_field_service_visits_client_location_id ON public.field_service_visits(client_location_id);
