-- Email logs table for storing all email communications
CREATE TABLE public.email_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  closure_id UUID REFERENCES public.closures(id),
  lead_id UUID REFERENCES public.leads(id),
  sender_email TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_preview TEXT,
  email_type TEXT NOT NULL DEFAULT 'manual', -- manual, sla_alert, payment_confirmation, proposal, invoice
  direction TEXT NOT NULL DEFAULT 'outgoing', -- incoming, outgoing
  status TEXT NOT NULL DEFAULT 'sent', -- draft, sent, delivered, failed
  attachments JSONB DEFAULT '[]'::jsonb,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Proposals table
CREATE TABLE public.proposals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  closure_id UUID REFERENCES public.closures(id) NOT NULL,
  proposal_number SERIAL,
  title TEXT NOT NULL,
  content JSONB DEFAULT '{}'::jsonb,
  amount INTEGER NOT NULL,
  currency TEXT DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, accepted, rejected
  sent_at TIMESTAMP WITH TIME ZONE,
  accepted_at TIMESTAMP WITH TIME ZONE,
  pdf_url TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Invoices table
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  closure_id UUID REFERENCES public.closures(id) NOT NULL,
  invoice_number SERIAL,
  amount INTEGER NOT NULL,
  tax_amount INTEGER DEFAULT 0,
  total_amount INTEGER NOT NULL,
  currency TEXT DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, paid, partially_paid, overdue, cancelled
  due_date DATE,
  sent_at TIMESTAMP WITH TIME ZONE,
  paid_at TIMESTAMP WITH TIME ZONE,
  pdf_url TEXT,
  zoho_invoice_id TEXT,
  zoho_sync_status TEXT DEFAULT 'pending', -- pending, synced, failed
  zoho_sync_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Zoho integration settings
CREATE TABLE public.zoho_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMP WITH TIME ZONE,
  is_connected BOOLEAN DEFAULT false,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Email templates for SLA alerts (extend existing message_templates)
ALTER TABLE public.message_templates 
ADD COLUMN IF NOT EXISTS email_subject TEXT,
ADD COLUMN IF NOT EXISTS email_body TEXT,
ADD COLUMN IF NOT EXISTS is_email_template BOOLEAN DEFAULT false;

-- Enable RLS
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zoho_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for email_logs
CREATE POLICY "Users can view related emails" ON public.email_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM closures c WHERE c.id = email_logs.closure_id 
      AND (c.sales_executive_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role))
    )
    OR
    EXISTS (
      SELECT 1 FROM leads l WHERE l.id = email_logs.lead_id 
      AND (l.sales_executive_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role))
    )
  );

CREATE POLICY "System can manage emails" ON public.email_logs
  FOR ALL USING (true);

-- RLS Policies for proposals
CREATE POLICY "Users can view related proposals" ON public.proposals
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM closures c WHERE c.id = proposals.closure_id 
      AND (c.sales_executive_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role))
    )
  );

CREATE POLICY "Users can manage own proposals" ON public.proposals
  FOR ALL USING (
    created_by = auth.uid() OR has_role(auth.uid(), 'admin'::app_role)
  );

-- RLS Policies for invoices
CREATE POLICY "Users can view related invoices" ON public.invoices
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM closures c WHERE c.id = invoices.closure_id 
      AND (c.sales_executive_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role))
    )
  );

CREATE POLICY "Admin can manage invoices" ON public.invoices
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for zoho_settings
CREATE POLICY "Admin can manage zoho settings" ON public.zoho_settings
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_email_logs_updated_at
  BEFORE UPDATE ON public.email_logs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_proposals_updated_at
  BEFORE UPDATE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_zoho_settings_updated_at
  BEFORE UPDATE ON public.zoho_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default SLA email templates
INSERT INTO public.message_templates (template_name, template_type, message_content, email_subject, email_body, is_email_template)
VALUES 
  ('SLA Started', 'deal_closed', 'Project SLA has started for {business_name}', 
   'Project Started: {business_name}', 
   '<h2>SLA Timer Started</h2><p>Dear Team,</p><p>The project for <strong>{business_name}</strong> has started.</p><p>Deadline: {deadline}</p>', 
   true),
  ('SLA Warning', 'deal_closed', 'Warning: SLA remaining time < 25% for {business_name}', 
   'SLA Warning: {business_name}', 
   '<h2>SLA Warning</h2><p>The SLA for <strong>{business_name}</strong> is approaching deadline.</p><p>Time Remaining: {time_remaining}</p>', 
   true),
  ('SLA Breach', 'deal_closed', 'ALERT: SLA breached for {business_name}', 
   'SLA BREACH: {business_name}', 
   '<h2>SLA Breached</h2><p>The SLA for <strong>{business_name}</strong> has been breached.</p><p>Please take immediate action.</p>', 
   true)
ON CONFLICT DO NOTHING;