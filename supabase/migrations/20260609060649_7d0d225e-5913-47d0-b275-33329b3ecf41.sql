
ALTER TABLE public.client_contacts
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS status_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS status_updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_contacted_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_contacted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.trg_client_contacts_status_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS NOT NULL THEN
      NEW.status_updated_at := COALESCE(NEW.status_updated_at, now());
      NEW.status_updated_by := COALESCE(NEW.status_updated_by, auth.uid());
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.status_updated_at := now();
      NEW.status_updated_by := auth.uid();
      IF NEW.status IN ('contacted','follow_up','qualified','converted') THEN
        NEW.last_contacted_at := now();
        NEW.last_contacted_by := auth.uid();
        NEW.total_interactions := COALESCE(OLD.total_interactions, 0) + 1;
      END IF;
    END IF;
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS client_contacts_status_audit ON public.client_contacts;
CREATE TRIGGER client_contacts_status_audit
  BEFORE INSERT OR UPDATE ON public.client_contacts
  FOR EACH ROW EXECUTE FUNCTION public.trg_client_contacts_status_audit();
