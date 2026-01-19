-- Create theme_mode enum
CREATE TYPE public.theme_mode AS ENUM ('light', 'dark', 'system');

-- Create sidebar_mode enum
CREATE TYPE public.sidebar_mode AS ENUM ('compact', 'expanded');

-- Create font_size enum
CREATE TYPE public.font_size AS ENUM ('small', 'medium', 'large');

-- Create dashboard_layout enum
CREATE TYPE public.dashboard_layout AS ENUM ('dense', 'visual');

-- Create button_style enum
CREATE TYPE public.button_style AS ENUM ('rounded', 'sharp');

-- Create card_style enum
CREATE TYPE public.card_style AS ENUM ('flat', 'elevated');

-- Create density_mode enum
CREATE TYPE public.density_mode AS ENUM ('compact', 'comfortable');

-- Global theme settings (Admin controlled)
CREATE TABLE public.global_theme_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    primary_color TEXT NOT NULL DEFAULT '266 4% 20.8%',
    secondary_color TEXT NOT NULL DEFAULT '248 0.7% 96.8%',
    accent_color TEXT NOT NULL DEFAULT '264 24.3% 48.8%',
    font_family TEXT NOT NULL DEFAULT 'Inter',
    button_style public.button_style NOT NULL DEFAULT 'rounded',
    card_style public.card_style NOT NULL DEFAULT 'elevated',
    density public.density_mode NOT NULL DEFAULT 'comfortable',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES auth.users(id)
);

-- User theme preferences (per-user override)
CREATE TABLE public.user_theme_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    theme_mode public.theme_mode NOT NULL DEFAULT 'system',
    accent_color TEXT,
    sidebar_mode public.sidebar_mode NOT NULL DEFAULT 'expanded',
    font_size public.font_size NOT NULL DEFAULT 'medium',
    dashboard_layout public.dashboard_layout NOT NULL DEFAULT 'visual',
    reduced_motion BOOLEAN NOT NULL DEFAULT false,
    high_contrast BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Theme presets (built-in and custom)
CREATE TABLE public.theme_presets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    preset_key TEXT NOT NULL UNIQUE,
    is_system_preset BOOLEAN NOT NULL DEFAULT false,
    is_enabled BOOLEAN NOT NULL DEFAULT true,
    primary_color TEXT NOT NULL,
    secondary_color TEXT NOT NULL,
    accent_color TEXT NOT NULL,
    font_family TEXT NOT NULL DEFAULT 'Inter',
    is_dark BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    created_by UUID REFERENCES auth.users(id)
);

-- Role-based theme permissions
CREATE TABLE public.role_theme_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role public.app_role NOT NULL UNIQUE,
    can_change_theme_mode BOOLEAN NOT NULL DEFAULT true,
    can_change_accent BOOLEAN NOT NULL DEFAULT true,
    can_change_sidebar BOOLEAN NOT NULL DEFAULT true,
    can_change_font_size BOOLEAN NOT NULL DEFAULT true,
    can_change_dashboard_layout BOOLEAN NOT NULL DEFAULT true,
    can_use_presets BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Dashboard widget layout (per-user)
CREATE TABLE public.user_dashboard_widgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    widget_key TEXT NOT NULL,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    display_order INTEGER NOT NULL DEFAULT 0,
    widget_size TEXT DEFAULT 'medium',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(user_id, widget_key)
);

-- Enable RLS
ALTER TABLE public.global_theme_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_theme_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_theme_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_dashboard_widgets ENABLE ROW LEVEL SECURITY;

-- Global theme settings policies (Admin only for write, all authenticated for read)
CREATE POLICY "All authenticated users can view global theme"
ON public.global_theme_settings FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can update global theme"
ON public.global_theme_settings FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert global theme"
ON public.global_theme_settings FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- User theme preferences policies
CREATE POLICY "Users can view own theme preferences"
ON public.user_theme_preferences FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own theme preferences"
ON public.user_theme_preferences FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own theme preferences"
ON public.user_theme_preferences FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Theme presets policies
CREATE POLICY "All authenticated users can view enabled presets"
ON public.theme_presets FOR SELECT
TO authenticated
USING (is_enabled = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage presets"
ON public.theme_presets FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Role theme permissions policies
CREATE POLICY "All authenticated users can view role permissions"
ON public.role_theme_permissions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage role permissions"
ON public.role_theme_permissions FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- User dashboard widgets policies
CREATE POLICY "Users can view own widgets"
ON public.user_dashboard_widgets FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own widgets"
ON public.user_dashboard_widgets FOR ALL
TO authenticated
USING (auth.uid() = user_id);

-- Insert default global theme
INSERT INTO public.global_theme_settings (id, primary_color, secondary_color, accent_color)
VALUES (gen_random_uuid(), '266 4% 20.8%', '248 0.7% 96.8%', '264 24.3% 48.8%');

-- Insert default presets
INSERT INTO public.theme_presets (name, description, preset_key, is_system_preset, primary_color, secondary_color, accent_color, is_dark) VALUES
('Default Cybaem Tech', 'Standard professional theme', 'default', true, '266 4% 20.8%', '248 0.7% 96.8%', '264 24.3% 48.8%', false),
('Dark Pro', 'Dark mode optimized for productivity', 'dark-pro', true, '0 0% 15%', '260 4.1% 27.9%', '264 24.3% 48.8%', true),
('High Contrast', 'Enhanced visibility and accessibility', 'high-contrast', true, '0 0% 0%', '0 0% 100%', '210 100% 50%', false),
('Minimal', 'Clean and distraction-free', 'minimal', true, '0 0% 20%', '0 0% 96%', '0 0% 50%', false),
('Executive', 'Founder-focused premium theme', 'executive', true, '220 20% 18%', '220 10% 95%', '210 80% 45%', false);

-- Insert default role permissions (using correct app_role values)
INSERT INTO public.role_theme_permissions (role, can_change_theme_mode, can_change_accent, can_change_sidebar, can_change_font_size, can_change_dashboard_layout, can_use_presets) VALUES
('admin', true, true, true, true, true, true),
('sales_executive', true, true, true, true, true, true),
('delivery', true, true, true, true, false, true),
('branch_manager', true, true, true, true, true, true),
('client', false, false, false, false, false, false);

-- Trigger for updated_at on global_theme_settings
CREATE TRIGGER update_global_theme_settings_updated_at
BEFORE UPDATE ON public.global_theme_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for updated_at on user_theme_preferences
CREATE TRIGGER update_user_theme_preferences_updated_at
BEFORE UPDATE ON public.user_theme_preferences
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for updated_at on theme_presets
CREATE TRIGGER update_theme_presets_updated_at
BEFORE UPDATE ON public.theme_presets
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();