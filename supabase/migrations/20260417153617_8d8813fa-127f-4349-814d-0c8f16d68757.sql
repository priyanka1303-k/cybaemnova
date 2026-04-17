-- Rename stale FK constraint that still has old column name, confusing PostgREST schema cache
ALTER TABLE public.prospects 
  RENAME CONSTRAINT prospects_assigned_sales_executive_id_fkey TO prospects_assigned_to_fkey;

-- Force PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';