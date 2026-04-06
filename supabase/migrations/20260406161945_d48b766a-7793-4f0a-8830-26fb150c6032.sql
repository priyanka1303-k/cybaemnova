
-- Step 1: Create email_oauth_accounts
CREATE TABLE IF NOT EXISTS public.email_oauth_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider text NOT NULL,
  email text NOT NULL,
  access_token_encrypted text,
  refresh_token_encrypted text,
  token_expires_at timestamptz,
  scopes text[],
  is_active boolean DEFAULT true,
  last_sync_at timestamptz,
  sync_cursor text,
  webhook_channel_id text,
  webhook_expiration timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, provider, email)
);

ALTER TABLE public.email_oauth_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own OAuth accounts"
  ON public.email_oauth_accounts FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Step 2: Add missing columns to email_threads
ALTER TABLE public.email_threads 
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS oauth_account_id uuid,
  ADD COLUMN IF NOT EXISTS external_thread_id text,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS deal_id uuid,
  ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS snippet text;

-- Add FK after both tables exist
ALTER TABLE public.email_threads 
  DROP CONSTRAINT IF EXISTS email_threads_oauth_account_id_fkey;
ALTER TABLE public.email_threads 
  ADD CONSTRAINT email_threads_oauth_account_id_fkey 
  FOREIGN KEY (oauth_account_id) REFERENCES public.email_oauth_accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_email_threads_lead ON public.email_threads(lead_id);
CREATE INDEX IF NOT EXISTS idx_email_threads_prospect ON public.email_threads(prospect_id);
CREATE INDEX IF NOT EXISTS idx_email_threads_client ON public.email_threads(client_id);
CREATE INDEX IF NOT EXISTS idx_email_threads_external ON public.email_threads(external_thread_id, oauth_account_id);

-- Step 3: Create email_messages
CREATE TABLE IF NOT EXISTS public.email_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  thread_id uuid NOT NULL REFERENCES public.email_threads(id) ON DELETE CASCADE,
  external_message_id text,
  direction text NOT NULL,
  from_email text,
  from_name text,
  to_emails jsonb,
  cc_emails jsonb,
  bcc_emails jsonb,
  subject text,
  body_text text,
  body_html text,
  snippet text,
  has_attachments boolean DEFAULT false,
  attachments jsonb,
  is_read boolean DEFAULT false,
  labels jsonb,
  sent_at timestamptz,
  received_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.email_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own messages"
  ON public.email_messages FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_email_messages_thread ON public.email_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_email_messages_sent_at ON public.email_messages(sent_at DESC);
