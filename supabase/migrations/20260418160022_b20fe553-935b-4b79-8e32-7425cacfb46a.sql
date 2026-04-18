-- Public agreement view RPCs (token-gated, SECURITY DEFINER)

CREATE OR REPLACE FUNCTION public.get_agreement_by_share_token(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link record;
  v_agreement jsonb;
  v_sections jsonb;
  v_parties jsonb;
BEGIN
  SELECT * INTO v_link
  FROM public.agreement_share_links
  WHERE share_token = p_token AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_or_revoked');
  END IF;

  IF v_link.expires_at IS NOT NULL AND v_link.expires_at < now() THEN
    RETURN jsonb_build_object('error', 'expired');
  END IF;

  SELECT to_jsonb(a.*) INTO v_agreement
  FROM public.agreements a WHERE a.id = v_link.agreement_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(s.*) ORDER BY s.display_order), '[]'::jsonb) INTO v_sections
  FROM public.agreement_sections s WHERE s.agreement_id = v_link.agreement_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(p.*) ORDER BY p.signing_order), '[]'::jsonb) INTO v_parties
  FROM public.agreement_parties p WHERE p.agreement_id = v_link.agreement_id;

  RETURN jsonb_build_object(
    'link', to_jsonb(v_link),
    'agreement', v_agreement,
    'sections', v_sections,
    'parties', v_parties
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_agreement_by_share_token(text) TO anon, authenticated;

-- Track a view (idempotent-ish counter bump + activity log)
CREATE OR REPLACE FUNCTION public.track_agreement_share_view(p_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link record;
BEGIN
  SELECT * INTO v_link
  FROM public.agreement_share_links
  WHERE share_token = p_token AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN RETURN; END IF;
  IF v_link.expires_at IS NOT NULL AND v_link.expires_at < now() THEN RETURN; END IF;

  UPDATE public.agreement_share_links
     SET view_count = COALESCE(view_count, 0) + 1,
         last_viewed_at = now()
   WHERE id = v_link.id;

  INSERT INTO public.agreement_activity (tenant_id, agreement_id, activity_type, actor_name, description)
  VALUES (v_link.tenant_id, v_link.agreement_id, 'viewed',
          COALESCE(v_link.recipient_name, 'External viewer'), 'Public link viewed');

  UPDATE public.agreements
     SET status = 'viewed'::agreement_status
   WHERE id = v_link.agreement_id AND status = 'sent'::agreement_status;
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_agreement_share_view(text) TO anon, authenticated;

-- External signing through the share link
CREATE OR REPLACE FUNCTION public.sign_agreement_via_token(
  p_token text,
  p_party_id uuid,
  p_signature_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link record;
  v_party record;
  v_all_signed boolean;
BEGIN
  SELECT * INTO v_link
  FROM public.agreement_share_links
  WHERE share_token = p_token AND is_active = true AND allow_signing = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_or_signing_disabled');
  END IF;

  IF v_link.expires_at IS NOT NULL AND v_link.expires_at < now() THEN
    RETURN jsonb_build_object('error', 'expired');
  END IF;

  SELECT * INTO v_party
  FROM public.agreement_parties
  WHERE id = p_party_id AND agreement_id = v_link.agreement_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'party_not_found');
  END IF;

  IF v_party.signed THEN
    RETURN jsonb_build_object('error', 'already_signed');
  END IF;

  UPDATE public.agreement_parties
     SET signed = true,
         signed_at = now(),
         signature_data = p_signature_name,
         signature_method = 'typed_public_link'
   WHERE id = p_party_id;

  INSERT INTO public.agreement_activity (tenant_id, agreement_id, activity_type, actor_name, description)
  VALUES (v_link.tenant_id, v_link.agreement_id, 'signed', p_signature_name, 'Signed via public link');

  SELECT bool_and(signed) INTO v_all_signed
  FROM public.agreement_parties WHERE agreement_id = v_link.agreement_id;

  IF v_all_signed THEN
    UPDATE public.agreements
       SET status = 'signed'::agreement_status,
           signed_date = CURRENT_DATE
     WHERE id = v_link.agreement_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'all_signed', v_all_signed);
END;
$$;

GRANT EXECUTE ON FUNCTION public.sign_agreement_via_token(text, uuid, text) TO anon, authenticated;