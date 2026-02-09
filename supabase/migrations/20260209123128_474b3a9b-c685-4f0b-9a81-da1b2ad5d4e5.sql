
-- Platform-level pricing configuration (Super Admin manages this)
CREATE TABLE public.platform_pricing_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base_price_per_user numeric NOT NULL DEFAULT 1999,
  yearly_discount_percent numeric NOT NULL DEFAULT 5,
  currency text NOT NULL DEFAULT 'INR',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.platform_pricing_config ENABLE ROW LEVEL SECURITY;

-- Only super_admin can read/write platform pricing
CREATE POLICY "Super admin can manage pricing config"
ON public.platform_pricing_config
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Allow all authenticated to read (for billing page)
CREATE POLICY "Authenticated users can read pricing config"
ON public.platform_pricing_config
FOR SELECT
TO authenticated
USING (true);

-- Insert default config
INSERT INTO public.platform_pricing_config (base_price_per_user, yearly_discount_percent, currency)
VALUES (1999, 5, 'INR');

-- Super admin should be able to read all tenants (metadata only)
-- Create a policy for super_admin on tenants table
CREATE POLICY "Super admin can view all tenants"
ON public.tenants
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

-- Super admin can read all subscriptions
CREATE POLICY "Super admin can view all subscriptions"
ON public.tenant_subscriptions
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

-- Super admin can read all invoices
CREATE POLICY "Super admin can view all invoices"
ON public.tenant_invoices
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

-- Super admin can read all memberships (for user counts)
CREATE POLICY "Super admin can view all memberships"
ON public.tenant_memberships
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

-- Super admin can read all addons
CREATE POLICY "Super admin can view all addons"
ON public.tenant_addons
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));
