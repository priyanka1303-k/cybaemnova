
-- Search Analytics Tracking Table
CREATE TABLE public.search_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  tenant_id UUID,
  search_query TEXT NOT NULL,
  search_module TEXT, -- leads, deals, clients, tasks, etc.
  filters_applied JSONB DEFAULT '{}'::jsonb,
  result_count INTEGER DEFAULT 0,
  no_results BOOLEAN DEFAULT false,
  search_type TEXT DEFAULT 'inline', -- inline, global, ai_smart
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Saved Personal Views Table
CREATE TABLE public.saved_views (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id UUID,
  view_name TEXT NOT NULL,
  module TEXT NOT NULL, -- leads, deals, clients, etc.
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_config JSONB DEFAULT '{}'::jsonb,
  is_default BOOLEAN DEFAULT false,
  is_global BOOLEAN DEFAULT false, -- Admin-created global views
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- AI Smart Filter Configurations Table
CREATE TABLE public.ai_smart_filters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID,
  filter_name TEXT NOT NULL,
  filter_key TEXT NOT NULL UNIQUE,
  description TEXT,
  module TEXT NOT NULL, -- leads, deals, prospects
  ai_criteria JSONB NOT NULL DEFAULT '{}'::jsonb, -- AI logic config
  is_enabled BOOLEAN DEFAULT true,
  allowed_roles TEXT[] DEFAULT ARRAY['admin', 'founder', 'branch_manager', 'sales_executive'],
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User Keyboard Shortcuts Preferences
CREATE TABLE public.user_shortcut_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  tenant_id UUID,
  shortcuts_enabled BOOLEAN DEFAULT true,
  custom_shortcuts JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.search_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_smart_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_shortcut_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for search_analytics (Admin/Founder only for viewing, all can insert their own)
CREATE POLICY "Users can insert their own search analytics"
ON public.search_analytics FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin can view all search analytics"
ON public.search_analytics FOR SELECT
USING (public.can_view_all_data(auth.uid()));

-- RLS Policies for saved_views (users see own, admin sees global)
CREATE POLICY "Users can manage their own views"
ON public.saved_views FOR ALL
USING (auth.uid() = user_id OR (is_global = true AND public.can_view_all_data(auth.uid())));

CREATE POLICY "Users can see global views"
ON public.saved_views FOR SELECT
USING (auth.uid() = user_id OR is_global = true);

-- RLS Policies for ai_smart_filters (all authenticated can read, admin manages)
CREATE POLICY "Authenticated users can read smart filters"
ON public.ai_smart_filters FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can manage smart filters"
ON public.ai_smart_filters FOR ALL
USING (public.can_view_all_data(auth.uid()));

-- RLS Policies for user_shortcut_preferences
CREATE POLICY "Users can manage their own shortcut preferences"
ON public.user_shortcut_preferences FOR ALL
USING (auth.uid() = user_id);

-- Insert default AI smart filters
INSERT INTO public.ai_smart_filters (filter_name, filter_key, description, module, ai_criteria, display_order) VALUES
('Leads likely to close today', 'leads_close_today', 'High-intent leads with recent activity and positive signals', 'leads', 
 '{"intent_threshold": 70, "last_activity_days": 3, "status_include": ["interested", "follow_up"], "confidence": "high"}'::jsonb, 1),
('Deals at risk this week', 'deals_at_risk', 'Deals with stalled progress or overdue follow-ups', 'deals',
 '{"stage_duration_days": 7, "no_activity_days": 5, "confidence": "medium"}'::jsonb, 2),
('HOT prospects not contacted', 'hot_prospects_no_contact', 'Hot-classified prospects with no outreach', 'prospects',
 '{"classification": "hot", "no_contact": true, "confidence": "high"}'::jsonb, 3),
('High-value deals stuck', 'high_value_stuck', 'High-amount deals in same stage too long', 'deals',
 '{"amount_threshold": 50000, "stage_duration_days": 14, "confidence": "medium"}'::jsonb, 4),
('Follow-up overdue', 'followup_overdue', 'Records with missed follow-up dates', 'leads',
 '{"followup_overdue": true, "days_overdue": 2, "confidence": "high"}'::jsonb, 5);

-- Create indexes for performance
CREATE INDEX idx_search_analytics_user ON public.search_analytics(user_id);
CREATE INDEX idx_search_analytics_created ON public.search_analytics(created_at DESC);
CREATE INDEX idx_search_analytics_module ON public.search_analytics(search_module);
CREATE INDEX idx_saved_views_user ON public.saved_views(user_id);
CREATE INDEX idx_saved_views_module ON public.saved_views(module);
CREATE INDEX idx_ai_smart_filters_module ON public.ai_smart_filters(module);
