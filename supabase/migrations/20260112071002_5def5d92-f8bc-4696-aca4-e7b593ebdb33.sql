-- Insert default interested followup template
INSERT INTO public.message_templates (template_name, template_type, message_content, is_active, is_email_template)
VALUES (
  'Interested Call Follow-up',
  'interested_followup',
  'Thank you for your interest in Cybaem Tech! We appreciate your time on the call. Our team will share more details shortly. Feel free to reply here with any questions.',
  true,
  false
) ON CONFLICT DO NOTHING;