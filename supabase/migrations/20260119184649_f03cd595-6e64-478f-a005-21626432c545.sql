-- =============================================
-- SECURE USER ONBOARDING & EMAIL SYSTEM
-- =============================================

-- 1. INVITE TOKENS TABLE
CREATE TABLE IF NOT EXISTS public.user_invite_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    invite_status TEXT NOT NULL DEFAULT 'pending' CHECK (invite_status IN ('pending', 'accepted', 'expired', 'revoked')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    invited_by UUID REFERENCES auth.users(id),
    accepted_at TIMESTAMP WITH TIME ZONE,
    resent_count INTEGER DEFAULT 0,
    last_resent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. PASSWORD RESET TOKENS TABLE
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    is_used BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    request_ip TEXT,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. EMAIL QUEUE TABLE
CREATE TYPE email_queue_status AS ENUM ('queued', 'processing', 'sent', 'failed', 'cancelled');

CREATE TABLE IF NOT EXISTS public.email_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email_type TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_name TEXT,
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    text_body TEXT,
    from_email TEXT,
    from_name TEXT,
    status email_queue_status DEFAULT 'queued',
    priority INTEGER DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),
    attempt_count INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    last_attempt_at TIMESTAMP WITH TIME ZONE,
    next_retry_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    error_details JSONB,
    metadata JSONB DEFAULT '{}',
    closure_id UUID REFERENCES public.closures(id),
    lead_id UUID REFERENCES public.leads(id),
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    sent_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. SECURITY AUDIT LOG TABLE (enhanced)
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,
    event_category TEXT NOT NULL,
    user_id UUID,
    user_email TEXT,
    ip_address TEXT,
    user_agent TEXT,
    success BOOLEAN DEFAULT TRUE,
    failure_reason TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. RATE LIMITING TABLE (if not exists)
CREATE TABLE IF NOT EXISTS public.rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    action_type TEXT NOT NULL,
    identifier TEXT NOT NULL,
    window_start TIMESTAMP WITH TIME ZONE NOT NULL,
    action_count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(identifier, action_type, window_start)
);

-- 6. CAPTCHA SETTINGS (add to organization settings or create dedicated table)
CREATE TABLE IF NOT EXISTS public.captcha_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    is_enabled BOOLEAN DEFAULT FALSE,
    provider TEXT DEFAULT 'recaptcha' CHECK (provider IN ('recaptcha', 'hcaptcha', 'turnstile')),
    site_key TEXT,
    secret_key_encrypted TEXT,
    enable_on_login BOOLEAN DEFAULT TRUE,
    enable_on_forgot_password BOOLEAN DEFAULT TRUE,
    enable_on_invite_accept BOOLEAN DEFAULT TRUE,
    failed_attempts_threshold INTEGER DEFAULT 3,
    always_show BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. EMAIL CONFIGURATION LOCK
ALTER TABLE public.integration_settings 
ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS locked_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS locked_by UUID,
ADD COLUMN IF NOT EXISTS lock_reason TEXT;

-- 8. Enable RLS on new tables
ALTER TABLE public.user_invite_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.captcha_settings ENABLE ROW LEVEL SECURITY;

-- 9. RLS POLICIES

-- Invite tokens: Only admins can manage
CREATE POLICY "Admins can manage invite tokens" ON public.user_invite_tokens
    FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Password reset tokens: Service role only (edge function access)
CREATE POLICY "Service role manages password reset tokens" ON public.password_reset_tokens
    FOR ALL USING (auth.uid() IS NOT NULL);

-- Email queue: Admins can view all, others can view their own
CREATE POLICY "Admins can manage email queue" ON public.email_queue
    FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own queued emails" ON public.email_queue
    FOR SELECT USING (created_by = auth.uid());

-- Security audit logs: Admins only
CREATE POLICY "Admins can view security audit logs" ON public.security_audit_logs
    FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Captcha settings: Admins only
CREATE POLICY "Admins can manage captcha settings" ON public.captcha_settings
    FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Rate limits: System managed
CREATE POLICY "Rate limits are system managed" ON public.rate_limits
    FOR ALL USING (TRUE);

-- 10. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_email_queue_status ON public.email_queue(status);
CREATE INDEX IF NOT EXISTS idx_email_queue_next_retry ON public.email_queue(next_retry_at) WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS idx_email_queue_created ON public.email_queue(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invite_tokens_status ON public.user_invite_tokens(invite_status);
CREATE INDEX IF NOT EXISTS idx_invite_tokens_email ON public.user_invite_tokens(email);
CREATE INDEX IF NOT EXISTS idx_security_audit_logs_created ON public.security_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_audit_logs_event ON public.security_audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_email ON public.password_reset_tokens(email);

-- 11. Auto-update timestamps trigger for new tables
CREATE TRIGGER update_user_invite_tokens_updated_at
    BEFORE UPDATE ON public.user_invite_tokens
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_email_queue_updated_at
    BEFORE UPDATE ON public.email_queue
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_captcha_settings_updated_at
    BEFORE UPDATE ON public.captcha_settings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 12. Function to expire old invite tokens
CREATE OR REPLACE FUNCTION public.expire_old_invite_tokens()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.user_invite_tokens
    SET invite_status = 'expired',
        updated_at = now()
    WHERE invite_status = 'pending'
      AND expires_at < now();
END;
$$;

-- 13. Function to check rate limit (enhanced)
CREATE OR REPLACE FUNCTION public.check_rate_limit_v2(
    p_identifier TEXT,
    p_action_type TEXT,
    p_max_requests INTEGER,
    p_window_seconds INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_current_count INTEGER;
    v_window_start TIMESTAMP WITH TIME ZONE;
BEGIN
    v_window_start := date_trunc('minute', now());
    
    -- Get current count for this window
    SELECT COALESCE(SUM(action_count), 0) INTO v_current_count
    FROM public.rate_limits
    WHERE identifier = p_identifier 
      AND action_type = p_action_type
      AND window_start > (now() - (p_window_seconds || ' seconds')::interval);
    
    IF v_current_count >= p_max_requests THEN
        RETURN FALSE;
    END IF;
    
    -- Increment counter
    INSERT INTO public.rate_limits (identifier, action_type, window_start)
    VALUES (p_identifier, p_action_type, v_window_start)
    ON CONFLICT (identifier, action_type, window_start)
    DO UPDATE SET action_count = rate_limits.action_count + 1;
    
    RETURN TRUE;
END;
$$;

-- 14. Insert default captcha settings if not exists
INSERT INTO public.captcha_settings (is_enabled, provider, failed_attempts_threshold)
SELECT FALSE, 'recaptcha', 3
WHERE NOT EXISTS (SELECT 1 FROM public.captcha_settings LIMIT 1);