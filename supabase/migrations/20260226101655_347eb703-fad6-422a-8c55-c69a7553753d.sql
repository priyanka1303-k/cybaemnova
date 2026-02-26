
-- Drop dependent view
DROP VIEW IF EXISTS v_lead_conversion_funnel;

-- Step 1: Migrate existing data to merged statuses
UPDATE leads SET call_status = 'won' WHERE call_status = 'closed';
UPDATE leads SET call_status = 'follow_up' WHERE call_status = 'call_back';
UPDATE leads SET call_status = 'not_interested' WHERE call_status = 'non_relevant';

-- Step 2: Add new enum value
ALTER TYPE call_status ADD VALUE IF NOT EXISTS 'customer_not_responding';

-- Step 3: Recreate enum without removed values
CREATE TYPE call_status_new AS ENUM (
  'new',
  'not_connected',
  'contacted',
  'interested',
  'not_interested',
  'qualified',
  'follow_up',
  'proposal_sent',
  'negotiation',
  'won',
  'lost',
  'customer_not_responding'
);

-- Alter leads column
ALTER TABLE leads 
  ALTER COLUMN call_status DROP DEFAULT,
  ALTER COLUMN call_status TYPE call_status_new USING call_status::text::call_status_new,
  ALTER COLUMN call_status SET DEFAULT 'new'::call_status_new;

-- Drop old type and rename
DROP TYPE call_status;
ALTER TYPE call_status_new RENAME TO call_status;

-- Recreate view with updated statuses
CREATE OR REPLACE VIEW v_lead_conversion_funnel WITH (security_invoker = on) AS
SELECT tenant_id,
    count(*) AS total_leads,
    count(CASE WHEN is_converted = true THEN 1 END) AS converted_leads,
    count(CASE WHEN call_status = 'interested'::call_status THEN 1 END) AS interested_leads,
    count(CASE WHEN call_status = 'lost'::call_status THEN 1 END) AS lost_leads,
    count(CASE WHEN call_status = 'follow_up'::call_status THEN 1 END) AS callback_leads,
    count(CASE WHEN call_status = 'won'::call_status THEN 1 END) AS closed_leads,
    count(CASE WHEN call_status = 'not_connected'::call_status THEN 1 END) AS not_connected_leads,
    count(CASE WHEN call_status = 'customer_not_responding'::call_status THEN 1 END) AS customer_not_responding_leads,
    CASE
        WHEN count(*) > 0 THEN round(((count(CASE WHEN is_converted = true THEN 1 END))::numeric / (count(*))::numeric) * 100, 2)
        ELSE 0
    END AS conversion_rate_pct
FROM leads
WHERE is_archived = false
GROUP BY tenant_id;
