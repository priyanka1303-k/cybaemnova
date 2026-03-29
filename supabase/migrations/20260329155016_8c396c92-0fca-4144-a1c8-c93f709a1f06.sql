
CREATE OR REPLACE VIEW public.v_revenue_by_country WITH (security_invoker = on) AS
SELECT
  country_code,
  currency,
  COUNT(*) AS invoice_count,
  SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) AS total_revenue,
  SUM(CASE WHEN status = 'paid' THEN tax_amount ELSE 0 END) AS total_tax,
  SUM(CASE WHEN status = 'paid' AND billing_period_start >= date_trunc('month', CURRENT_DATE) THEN total_amount ELSE 0 END) AS current_month_revenue
FROM public.tenant_invoices
GROUP BY country_code, currency;

CREATE OR REPLACE VIEW public.v_mrr_tracking WITH (security_invoker = on) AS
SELECT
  date_trunc('month', created_at)::date AS month,
  currency,
  country_code,
  COUNT(DISTINCT tenant_id) AS active_tenants,
  SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) AS mrr
FROM public.tenant_invoices
WHERE invoice_type IN ('subscription', 'renewal')
GROUP BY date_trunc('month', created_at), currency, country_code;
