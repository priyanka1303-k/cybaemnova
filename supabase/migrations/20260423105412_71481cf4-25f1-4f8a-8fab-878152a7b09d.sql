
-- New addon price map per country
-- INR canonical, others scaled
DO $$
DECLARE
  fx jsonb;
  country RECORD;
  inr_prices jsonb := '{
    "prospect_hub": 800,
    "lead_management_advanced": 700,
    "deal_management": 900,
    "sales_forecasting": 600,
    "targets_leaderboard": 700,
    "ai_suite": 1200,
    "automation_engine": 800,
    "marketing_hub": 700,
    "email_system": 500,
    "communication_suite": 500,
    "billing_invoicing": 700,
    "purchase_management": 800,
    "amc_module": 500,
    "hr_ats": 900,
    "project_management": 800,
    "time_tracking": 500,
    "it_asset_management": 700,
    "document_management": 400,
    "analytics_suite": 600,
    "integrations_hub": 600,
    "security_layer": 500,
    "admin_panel": 500,
    "saas_management": 700,
    "support_system": 500,
    "mobile_pwa": 400
  }'::jsonb;
  scaled jsonb;
  k text;
  v numeric;
  rate numeric;
BEGIN
  -- India: canonical
  UPDATE country_pricing
     SET base_price_per_user = 1500,
         addon_prices = inr_prices,
         updated_at = now()
   WHERE country_code = 'IN';

  -- Scale roughly: 1 USD ~ 83 INR. Use per-country base ratio to keep proportionality.
  FOR country IN SELECT id, country_code, currency, base_price_per_user FROM country_pricing WHERE country_code <> 'IN' AND is_active = true LOOP
    -- choose conversion factor based on currency
    rate := CASE country.currency
      WHEN 'USD' THEN 0.012
      WHEN 'GBP' THEN 0.0095
      WHEN 'EUR' THEN 0.011
      WHEN 'AED' THEN 0.044
      WHEN 'AUD' THEN 0.018
      WHEN 'CAD' THEN 0.016
      WHEN 'SGD' THEN 0.016
      ELSE 0.012
    END;
    scaled := '{}'::jsonb;
    FOR k, v IN SELECT * FROM jsonb_each_text(inr_prices) LOOP
      scaled := scaled || jsonb_build_object(k, GREATEST(1, ROUND(v::numeric * rate)));
    END LOOP;
    UPDATE country_pricing
       SET base_price_per_user = GREATEST(1, ROUND(1500 * rate)),
           addon_prices = scaled,
           updated_at = now()
     WHERE id = country.id;
  END LOOP;
END $$;
