-- AI Intelligence & Customization Framework Schema

-- Enum for custom field types
CREATE TYPE public.custom_field_type AS ENUM (
  'text', 'number', 'dropdown', 'date', 'currency', 'boolean', 'textarea', 'email', 'phone'
);

-- Enum for entity types that support custom fields
CREATE TYPE public.customizable_entity AS ENUM (
  'lead', 'closure', 'daily_call_log', 'performance_target', 'performance_review', 'incentive'
);

-- Enum for AI insight types
CREATE TYPE public.ai_insight_type AS ENUM (
  'sales_performance', 'service_profitability', 'weekly_summary', 
  'pipeline_risk', 'exit_risk', 'general'
);

-- Enum for AI insight status
CREATE TYPE public.ai_insight_status AS ENUM (
  'generated', 'viewed', 'actioned', 'dismissed', 'overridden'
);

-- Custom fields definition table
CREATE TABLE public.custom_field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type public.customizable_entity NOT NULL,
  field_key TEXT NOT NULL, -- unique key per entity
  field_label TEXT NOT NULL,
  field_type public.custom_field_type NOT NULL,
  is_required BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  default_value TEXT,
  validation_rules JSONB, -- { min, max, pattern, etc. }
  dropdown_options JSONB, -- for dropdown type
  display_order INTEGER DEFAULT 0,
  help_text TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(entity_type, field_key)
);

-- Custom field values table
CREATE TABLE public.custom_field_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_definition_id UUID REFERENCES public.custom_field_definitions(id) ON DELETE CASCADE,
  entity_type public.customizable_entity NOT NULL,
  entity_id UUID NOT NULL,
  field_value TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(field_definition_id, entity_id)
);

-- Role-based field permissions
CREATE TABLE public.field_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_definition_id UUID REFERENCES public.custom_field_definitions(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  can_view BOOLEAN DEFAULT true,
  can_edit BOOLEAN DEFAULT false,
  is_hidden BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(field_definition_id, role)
);

-- AI Configuration table
CREATE TABLE public.ai_configuration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key TEXT NOT NULL UNIQUE, -- e.g., 'sales_performance', 'service_profitability'
  feature_name TEXT NOT NULL,
  description TEXT,
  is_enabled BOOLEAN DEFAULT true,
  confidence_threshold NUMERIC(3, 2) DEFAULT 0.60, -- 0.00 to 1.00
  visible_to_roles public.app_role[] DEFAULT ARRAY['admin']::public.app_role[],
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- AI Generated Insights table
CREATE TABLE public.ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  insight_type public.ai_insight_type NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  details JSONB, -- structured insight data
  confidence_score NUMERIC(3, 2), -- 0.00 to 1.00
  priority TEXT DEFAULT 'medium', -- low, medium, high, critical
  status public.ai_insight_status DEFAULT 'generated',
  target_entity_type TEXT, -- what entity this insight is about
  target_entity_id UUID,
  recommendations JSONB, -- array of actionable suggestions
  expires_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  viewed_by UUID,
  actioned_at TIMESTAMPTZ,
  actioned_by UUID,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- AI Override/Action Log (immutable audit)
CREATE TABLE public.ai_action_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  insight_id UUID REFERENCES public.ai_insights(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL, -- 'viewed', 'dismissed', 'overridden', 'actioned'
  user_id UUID NOT NULL,
  override_reason TEXT,
  original_recommendation JSONB,
  user_action TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Field change audit log
CREATE TABLE public.field_change_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_definition_id UUID,
  change_type TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'permission_changed'
  changed_by UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.custom_field_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_field_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_configuration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_action_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_change_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Custom field definitions: Admin manages, all authenticated can read active ones
CREATE POLICY "Admin manages field definitions" ON public.custom_field_definitions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view active field definitions" ON public.custom_field_definitions
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Custom field values: Based on entity access (simplified - users can access their entities)
CREATE POLICY "Admin manages all field values" ON public.custom_field_values
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view field values" ON public.custom_field_values
  FOR SELECT TO authenticated
  USING (true); -- Actual entity-level access controlled elsewhere

-- Field permissions: Admin only
CREATE POLICY "Admin manages field permissions" ON public.field_permissions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view permissions" ON public.field_permissions
  FOR SELECT TO authenticated
  USING (true);

-- AI Configuration: Admin manages, users view enabled features
CREATE POLICY "Admin manages AI config" ON public.ai_configuration
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view AI config" ON public.ai_configuration
  FOR SELECT TO authenticated
  USING (is_enabled = true);

-- AI Insights: Admin full access, users see based on role visibility
CREATE POLICY "Admin full AI insights" ON public.ai_insights
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view relevant insights" ON public.ai_insights
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_configuration ac
      WHERE ac.feature_key = insight_type::text
      AND ac.is_enabled = true
      AND (SELECT role FROM public.user_roles WHERE user_id = auth.uid()) = ANY(ac.visible_to_roles)
    )
  );

-- AI Action Log: Admin only (immutable)
CREATE POLICY "Admin view AI action log" ON public.ai_action_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated insert AI action log" ON public.ai_action_log
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Field change log: Admin only
CREATE POLICY "Admin view field change log" ON public.field_change_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Update triggers
CREATE TRIGGER update_custom_field_definitions_updated_at
  BEFORE UPDATE ON public.custom_field_definitions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_custom_field_values_updated_at
  BEFORE UPDATE ON public.custom_field_values
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_field_permissions_updated_at
  BEFORE UPDATE ON public.field_permissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_configuration_updated_at
  BEFORE UPDATE ON public.ai_configuration
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_insights_updated_at
  BEFORE UPDATE ON public.ai_insights
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default AI configuration
INSERT INTO public.ai_configuration (feature_key, feature_name, description, is_enabled, confidence_threshold, visible_to_roles) VALUES
  ('sales_performance', 'Sales Performance Insights', 'AI analysis of top/bottom performers, declining trends, and corrective actions', true, 0.60, ARRAY['admin']::public.app_role[]),
  ('service_profitability', 'Service Profitability Analysis', 'Revenue vs salary vs effort analysis with kill/scale/maintain recommendations', true, 0.60, ARRAY['admin']::public.app_role[]),
  ('weekly_summary', 'Weekly Review Summary', 'Auto-generated key insights and Founder Focus for weekly reviews', true, 0.60, ARRAY['admin']::public.app_role[]),
  ('pipeline_risk', 'Pipeline Risk Prediction', 'Deal slippage prediction and weak pipeline detection', true, 0.70, ARRAY['admin']::public.app_role[]),
  ('exit_risk', 'Exit Risk Indicator', 'Employee exit probability based on performance trends', true, 0.70, ARRAY['admin']::public.app_role[]);

-- Function to log field changes
CREATE OR REPLACE FUNCTION public.log_field_definition_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.field_change_log (field_definition_id, change_type, changed_by, new_values)
    VALUES (NEW.id, 'created', auth.uid(), to_jsonb(NEW));
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.field_change_log (field_definition_id, change_type, changed_by, old_values, new_values)
    VALUES (NEW.id, 'updated', auth.uid(), to_jsonb(OLD), to_jsonb(NEW));
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.field_change_log (field_definition_id, change_type, changed_by, old_values)
    VALUES (OLD.id, 'deleted', auth.uid(), to_jsonb(OLD));
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER log_field_definition_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.custom_field_definitions
  FOR EACH ROW EXECUTE FUNCTION public.log_field_definition_change();