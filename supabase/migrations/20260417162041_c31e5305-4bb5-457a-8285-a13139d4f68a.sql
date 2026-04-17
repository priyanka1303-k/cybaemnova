-- =============================================================
-- DUPLICATE DETECTION & TAGGING SYSTEM (corrected for actual schema)
-- =============================================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ---------- 1. LEADS: duplicate metadata ----------
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS is_duplicate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS duplicate_tag text,
  ADD COLUMN IF NOT EXISTS duplicate_score numeric(5,2),
  ADD COLUMN IF NOT EXISTS duplicate_ref_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS duplicate_overridden_by uuid,
  ADD COLUMN IF NOT EXISTS duplicate_overridden_at timestamptz;

-- ---------- 2. CLOSURES (Deals): duplicate metadata ----------
ALTER TABLE public.closures
  ADD COLUMN IF NOT EXISTS is_duplicate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS duplicate_tag text,
  ADD COLUMN IF NOT EXISTS duplicate_score numeric(5,2),
  ADD COLUMN IF NOT EXISTS duplicate_ref_id uuid REFERENCES public.closures(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS duplicate_overridden_by uuid,
  ADD COLUMN IF NOT EXISTS duplicate_overridden_at timestamptz;

-- ---------- 3. Indexes ----------
CREATE INDEX IF NOT EXISTS idx_leads_email_lower      ON public.leads (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_leads_mobile           ON public.leads (mobile)       WHERE mobile IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_leads_is_duplicate     ON public.leads (is_duplicate) WHERE is_duplicate = true;
CREATE INDEX IF NOT EXISTS idx_leads_business_trgm    ON public.leads    USING gin (business_name gin_trgm_ops) WHERE business_name IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_closures_email_lower   ON public.closures (lower(client_email)) WHERE client_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_closures_mobile        ON public.closures (mobile)              WHERE mobile IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_closures_is_duplicate  ON public.closures (is_duplicate)        WHERE is_duplicate = true;
CREATE INDEX IF NOT EXISTS idx_closures_business_trgm ON public.closures USING gin (business_name gin_trgm_ops) WHERE business_name IS NOT NULL;

-- ---------- 4. Detection function: LEADS ----------
CREATE OR REPLACE FUNCTION public.detect_duplicate_leads(
  p_tenant_id     uuid,
  p_email         text DEFAULT NULL,
  p_mobile        text DEFAULT NULL,
  p_business_name text DEFAULT NULL,
  p_website       text DEFAULT NULL,
  p_exclude_id    uuid DEFAULT NULL,
  p_threshold     numeric DEFAULT 70
)
RETURNS TABLE (
  id uuid,
  business_name text,
  email text,
  mobile text,
  call_status text,
  assigned_to uuid,
  score numeric,
  match_reason text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH candidates AS (
    SELECT
      l.id, l.business_name, l.email, l.mobile, l.call_status, l.assigned_to,
      CASE
        WHEN p_email  IS NOT NULL AND l.email  IS NOT NULL AND lower(l.email)  = lower(p_email)  THEN 100
        WHEN p_mobile IS NOT NULL AND l.mobile IS NOT NULL
             AND regexp_replace(l.mobile,'\D','','g') = regexp_replace(p_mobile,'\D','','g')
             AND length(regexp_replace(p_mobile,'\D','','g')) >= 7 THEN 95
        WHEN p_website IS NOT NULL AND l.website IS NOT NULL
             AND regexp_replace(lower(l.website),'^https?://(www\.)?','') = regexp_replace(lower(p_website),'^https?://(www\.)?','')
             THEN 75
        WHEN p_business_name IS NOT NULL AND l.business_name IS NOT NULL
          THEN ROUND((similarity(l.business_name, p_business_name) * 85)::numeric, 2)
        ELSE 0
      END AS score,
      CASE
        WHEN p_email  IS NOT NULL AND l.email  IS NOT NULL AND lower(l.email)  = lower(p_email)  THEN 'Email exact match'
        WHEN p_mobile IS NOT NULL AND l.mobile IS NOT NULL
             AND regexp_replace(l.mobile,'\D','','g') = regexp_replace(p_mobile,'\D','','g')
             AND length(regexp_replace(p_mobile,'\D','','g')) >= 7 THEN 'Phone exact match'
        WHEN p_website IS NOT NULL AND l.website IS NOT NULL
             AND regexp_replace(lower(l.website),'^https?://(www\.)?','') = regexp_replace(lower(p_website),'^https?://(www\.)?','')
             THEN 'Website match'
        WHEN p_business_name IS NOT NULL THEN 'Business name fuzzy'
        ELSE 'No signal'
      END AS match_reason
    FROM public.leads l
    WHERE l.tenant_id = p_tenant_id
      AND l.deleted_at IS NULL
      AND (p_exclude_id IS NULL OR l.id <> p_exclude_id)
  )
  SELECT id, business_name, email, mobile, call_status, assigned_to, score, match_reason
  FROM candidates
  WHERE score >= p_threshold
  ORDER BY score DESC
  LIMIT 10;
$$;

-- ---------- 5. Detection function: CLOSURES (DEALS) ----------
CREATE OR REPLACE FUNCTION public.detect_duplicate_closures(
  p_tenant_id     uuid,
  p_business_name text DEFAULT NULL,
  p_email         text DEFAULT NULL,
  p_mobile        text DEFAULT NULL,
  p_exclude_id    uuid DEFAULT NULL,
  p_threshold     numeric DEFAULT 70
)
RETURNS TABLE (
  id uuid,
  business_name text,
  client_email text,
  mobile text,
  assigned_to uuid,
  payment_status text,
  amount integer,
  score numeric,
  match_reason text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH candidates AS (
    SELECT
      c.id, c.business_name, c.client_email, c.mobile, c.assigned_to,
      c.payment_status::text AS payment_status, c.amount,
      CASE
        WHEN p_email  IS NOT NULL AND c.client_email IS NOT NULL AND lower(c.client_email) = lower(p_email) THEN 100
        WHEN p_mobile IS NOT NULL AND c.mobile IS NOT NULL
             AND regexp_replace(c.mobile,'\D','','g') = regexp_replace(p_mobile,'\D','','g')
             AND length(regexp_replace(p_mobile,'\D','','g')) >= 7 THEN 95
        WHEN p_business_name IS NOT NULL AND c.business_name IS NOT NULL
          THEN ROUND((similarity(c.business_name, p_business_name) * 85)::numeric, 2)
        ELSE 0
      END AS score,
      CASE
        WHEN p_email  IS NOT NULL AND c.client_email IS NOT NULL AND lower(c.client_email) = lower(p_email) THEN 'Email exact match'
        WHEN p_mobile IS NOT NULL AND c.mobile IS NOT NULL
             AND regexp_replace(c.mobile,'\D','','g') = regexp_replace(p_mobile,'\D','','g')
             AND length(regexp_replace(p_mobile,'\D','','g')) >= 7 THEN 'Phone exact match'
        WHEN p_business_name IS NOT NULL THEN 'Business name fuzzy'
        ELSE 'No signal'
      END AS match_reason
    FROM public.closures c
    WHERE c.tenant_id = p_tenant_id
      AND COALESCE(c.is_archived, false) = false
      AND COALESCE(c.deleted_at, NULL) IS NULL
      AND (p_exclude_id IS NULL OR c.id <> p_exclude_id)
  )
  SELECT id, business_name, client_email, mobile, assigned_to, payment_status, amount, score, match_reason
  FROM candidates
  WHERE score >= p_threshold
  ORDER BY score DESC
  LIMIT 10;
$$;

-- ---------- 6. Permissions ----------
GRANT EXECUTE ON FUNCTION public.detect_duplicate_leads(uuid, text, text, text, text, uuid, numeric)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.detect_duplicate_closures(uuid, text, text, text, uuid, numeric) TO authenticated;