-- ============================================================
-- Google Calendar Integration Tables
-- ============================================================

-- 1. Store per-tenant Google Calendar OAuth connection
CREATE TABLE IF NOT EXISTS google_calendar_connections (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  connected_by     uuid REFERENCES auth.users(id),
  google_email     text,
  access_token     text,
  refresh_token    text,
  token_expires_at timestamptz,
  calendar_id      text DEFAULT 'primary',
  status           text NOT NULL DEFAULT 'connected' CHECK (status IN ('connected','disconnected','error')),
  last_sync_at     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id)
);

-- 2. Track active Google push notification channels (webhooks)
CREATE TABLE IF NOT EXISTS google_calendar_channels (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  connection_id uuid REFERENCES google_calendar_connections(id) ON DELETE CASCADE,
  channel_id    text NOT NULL,
  resource_id   text,
  expiration    timestamptz,
  calendar_id   text NOT NULL DEFAULT 'primary',
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, channel_id)
);

-- ============================================================
-- 3. Extend meetings table with ALL Google Appointment fields
--    (matches your booking form: First name, Surname, Email,
--     Phone number, City Or Location, Company Name,
--     Services Required, Business insights)
-- ============================================================

-- google_event_id + booking_source (base columns)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='google_event_id'
  ) THEN
    ALTER TABLE meetings ADD COLUMN google_event_id text UNIQUE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='booking_source'
  ) THEN
    ALTER TABLE meetings ADD COLUMN booking_source text DEFAULT 'manual';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='google_meet_link'
  ) THEN
    ALTER TABLE meetings ADD COLUMN google_meet_link text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='google_html_link'
  ) THEN
    ALTER TABLE meetings ADD COLUMN google_html_link text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='google_status'
  ) THEN
    ALTER TABLE meetings ADD COLUMN google_status text DEFAULT 'confirmed';
  END IF;
END $$;

-- Attendee: First Name (from Google form field "First name")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='attendee_first_name'
  ) THEN
    ALTER TABLE meetings ADD COLUMN attendee_first_name text;
  END IF;
END $$;

-- Attendee: Surname (from Google form field "Surname")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='attendee_last_name'
  ) THEN
    ALTER TABLE meetings ADD COLUMN attendee_last_name text;
  END IF;
END $$;

-- Full combined name (convenience)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='attendee_name'
  ) THEN
    ALTER TABLE meetings ADD COLUMN attendee_name text;
  END IF;
END $$;

-- Attendee: Email address
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='attendee_email'
  ) THEN
    ALTER TABLE meetings ADD COLUMN attendee_email text;
  END IF;
END $$;

-- Phone number (from Google form field "Phone number")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='phone'
  ) THEN
    ALTER TABLE meetings ADD COLUMN phone text;
  END IF;
END $$;

-- City Or Location (from Google form field "City Or Location")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='city_location'
  ) THEN
    ALTER TABLE meetings ADD COLUMN city_location text;
  END IF;
END $$;

-- Company Name (from Google form field "Company Name")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='company_name'
  ) THEN
    ALTER TABLE meetings ADD COLUMN company_name text;
  END IF;
END $$;

-- Services Required (from Google form field "Services Required")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='solutions_required'
  ) THEN
    ALTER TABLE meetings ADD COLUMN solutions_required text;
  END IF;
END $$;

-- Business/Industry Insights (from Google form field "Share your business/industry related insights")
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='business_insights'
  ) THEN
    ALTER TABLE meetings ADD COLUMN business_insights text;
  END IF;
END $$;

-- Lead linkage
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='meetings' AND column_name='lead_id'
  ) THEN
    ALTER TABLE meetings ADD COLUMN lead_id uuid;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='google_calendar_connections' AND column_name='booking_page_url'
  ) THEN
    ALTER TABLE google_calendar_connections ADD COLUMN booking_page_url text DEFAULT 'https://calendar.app.google/j4S7F6maThRjSfrY7';
  END IF;
END $$;

-- 4. Indexes for fast duplicate checks
CREATE INDEX IF NOT EXISTS idx_meetings_google_event_id       ON meetings (google_event_id) WHERE google_event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_meetings_booking_source        ON meetings (booking_source)  WHERE booking_source  IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_gc_connections_tenant          ON google_calendar_connections (tenant_id);
CREATE INDEX IF NOT EXISTS idx_gc_channels_tenant             ON google_calendar_channels (tenant_id);

-- 5. RLS policies
ALTER TABLE google_calendar_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE google_calendar_channels    ENABLE ROW LEVEL SECURITY;

-- All tenant members (including sales executives) can read/manage their connection
DROP POLICY IF EXISTS "tenant_members_read_gc_connection" ON google_calendar_connections;
DROP POLICY IF EXISTS "admins_manage_gc_connection" ON google_calendar_connections;
DROP POLICY IF EXISTS "tenant_members_manage_gc_connection" ON google_calendar_connections;

CREATE POLICY "tenant_members_manage_gc_connection"
  ON google_calendar_connections FOR ALL
  USING (
    tenant_id IN (
      SELECT tenant_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Service role bypass (webhooks call with service key)
DROP POLICY IF EXISTS "service_role_all_gc_connection" ON google_calendar_connections;
CREATE POLICY "service_role_all_gc_connection"
  ON google_calendar_connections FOR ALL
  USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_gc_channels" ON google_calendar_channels;
CREATE POLICY "service_role_all_gc_channels"
  ON google_calendar_channels FOR ALL
  USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "tenant_members_read_gc_channels" ON google_calendar_channels;
DROP POLICY IF EXISTS "tenant_members_manage_gc_channels" ON google_calendar_channels;
CREATE POLICY "tenant_members_manage_gc_channels"
  ON google_calendar_channels FOR ALL
  USING (
    tenant_id IN (
      SELECT tenant_id FROM profiles WHERE id = auth.uid()
    )
  );
