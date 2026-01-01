-- Create enum for notification types
CREATE TYPE public.notification_type AS ENUM (
  'deal_closed', 
  'payment_received', 
  'website_live', 
  'sla_warning', 
  'sla_breach', 
  'wrong_commitment', 
  'target_met'
);

-- Create enum for message template types
CREATE TYPE public.template_type AS ENUM (
  'deal_closed', 
  'payment_received', 
  'website_live'
);

-- Create message templates table (WhatsApp templates)
CREATE TABLE public.message_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_type template_type NOT NULL UNIQUE,
  template_name TEXT NOT NULL,
  message_content TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  notification_type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_id UUID,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create payment transactions table
CREATE TABLE public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  closure_id UUID REFERENCES public.closures(id) NOT NULL,
  transaction_id TEXT,
  payment_gateway TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  gateway_response JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Add website_url to closures for WhatsApp messages
ALTER TABLE public.closures ADD COLUMN website_url TEXT;

-- Enable RLS
ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Message templates policies (Admin only for management, all authenticated can read)
CREATE POLICY "Authenticated users can view templates" ON public.message_templates
  FOR SELECT TO authenticated USING (true);
  
CREATE POLICY "Admins can manage templates" ON public.message_templates
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());
  
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "System can create notifications" ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (true);

-- Payment transactions policies
CREATE POLICY "Users can view related transactions" ON public.payment_transactions
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.closures c 
      WHERE c.id = closure_id 
      AND (c.sales_executive_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
    )
  );

CREATE POLICY "System can manage transactions" ON public.payment_transactions
  FOR ALL TO authenticated USING (true);

-- Insert default message templates
INSERT INTO public.message_templates (template_type, template_name, message_content) VALUES
('deal_closed', 'Deal Closed', 'Hello {{business_name}}! 🎉 Thank you for choosing our website service. We have received your order and will start working on your website shortly. Our team will deliver your website within 6 hours!'),
('payment_received', 'Payment Received', 'Hello {{business_name}}! ✅ We have received your payment of ₹15,000. Our delivery team is now working on your website. You will receive the live website link soon!'),
('website_live', 'Website Live', 'Hello {{business_name}}! 🚀 Great news! Your website is now LIVE at {{website_url}}. Thank you for your business. For any changes or support, please contact us.');

-- Create triggers for updated_at
CREATE TRIGGER update_message_templates_updated_at BEFORE UPDATE ON public.message_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_payment_transactions_updated_at BEFORE UPDATE ON public.payment_transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;