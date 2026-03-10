
-- Drop and recreate view with new columns
DROP VIEW IF EXISTS v_lead_conversion_funnel;

CREATE VIEW v_lead_conversion_funnel WITH (security_invoker = on) AS
SELECT tenant_id,
    count(*) AS total_leads,
    count(CASE WHEN is_converted = true THEN 1 END) AS converted_leads,
    count(CASE WHEN call_status = 'interested'::call_status THEN 1 END) AS interested_leads,
    count(CASE WHEN call_status = 'lost'::call_status THEN 1 END) AS lost_leads,
    count(CASE WHEN call_status = 'follow_up'::call_status THEN 1 END) AS callback_leads,
    count(CASE WHEN call_status = 'won'::call_status THEN 1 END) AS closed_leads,
    count(CASE WHEN call_status = 'not_connected'::call_status THEN 1 END) AS not_connected_leads,
    count(CASE WHEN call_status = 'customer_not_responding'::call_status THEN 1 END) AS customer_not_responding_leads,
    count(CASE WHEN call_status = 'requirement_discussion'::call_status THEN 1 END) AS requirement_discussion_leads,
    count(CASE WHEN call_status = 'proposal_required'::call_status THEN 1 END) AS proposal_required_leads,
    count(CASE WHEN call_status = 'converted_to_deal'::call_status THEN 1 END) AS converted_to_deal_leads,
    CASE
      WHEN count(*) > 0 THEN round(count(CASE WHEN is_converted = true THEN 1 END)::numeric / count(*)::numeric * 100, 2)
      ELSE 0
    END AS conversion_rate
FROM leads
WHERE is_archived = false
GROUP BY tenant_id;
