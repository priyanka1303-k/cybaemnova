CREATE OR REPLACE FUNCTION public.generate_agreement_number(p_agreement_type text, p_tenant_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix text;
  v_year text;
  v_seq int;
  v_number text;
BEGIN
  v_prefix := CASE
    WHEN p_agreement_type LIKE 'amc%' THEN 'AMC'
    WHEN p_agreement_type LIKE 'project%' THEN 'PRJ'
    WHEN p_agreement_type LIKE 'nda%' THEN 'NDA'
    WHEN p_agreement_type = 'vendor' THEN 'VEN'
    WHEN p_agreement_type = 'partnership' THEN 'PAR'
    WHEN p_agreement_type = 'investor' THEN 'INV'
    ELSE 'AGR'
  END;
  v_year := to_char(CURRENT_DATE, 'YY');

  SELECT COALESCE(MAX(
    CAST(NULLIF(regexp_replace(split_part(agreement_number, '-', 3), '[^0-9]', '', 'g'), '') AS int)
  ), 0) + 1
  INTO v_seq
  FROM public.agreements
  WHERE tenant_id = p_tenant_id
    AND agreement_number LIKE v_prefix || '-' || v_year || '-%';

  v_number := v_prefix || '-' || v_year || '-' || lpad(v_seq::text, 4, '0');
  RETURN v_number;
END;
$$;