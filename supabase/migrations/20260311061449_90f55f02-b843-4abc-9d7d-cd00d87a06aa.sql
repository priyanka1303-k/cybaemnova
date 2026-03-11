
-- Drop and recreate all FKs to ensure they're properly registered
DO $$ BEGIN
  ALTER TABLE public.purchase_activities DROP CONSTRAINT IF EXISTS purchase_activities_assigned_to_fkey;
  ALTER TABLE public.purchase_activities DROP CONSTRAINT IF EXISTS purchase_activities_created_by_fkey;
  ALTER TABLE public.purchase_activities DROP CONSTRAINT IF EXISTS purchase_activities_purchase_request_id_fkey;
  ALTER TABLE public.purchase_activities DROP CONSTRAINT IF EXISTS purchase_activities_purchase_order_id_fkey;
  ALTER TABLE public.purchase_activities DROP CONSTRAINT IF EXISTS purchase_activities_vendor_id_fkey;
END $$;

ALTER TABLE public.purchase_activities
  ADD CONSTRAINT purchase_activities_assigned_to_fkey
    FOREIGN KEY (assigned_to) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.purchase_activities
  ADD CONSTRAINT purchase_activities_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.purchase_activities
  ADD CONSTRAINT purchase_activities_purchase_request_id_fkey
    FOREIGN KEY (purchase_request_id) REFERENCES public.purchase_requests(id) ON DELETE CASCADE;

ALTER TABLE public.purchase_activities
  ADD CONSTRAINT purchase_activities_purchase_order_id_fkey
    FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE SET NULL;

ALTER TABLE public.purchase_activities
  ADD CONSTRAINT purchase_activities_vendor_id_fkey
    FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;

NOTIFY pgrst, 'reload schema';
