import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface GlobalThemeSettings {
  id: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  button_style: 'rounded' | 'sharp';
  card_style: 'flat' | 'elevated';
  density: 'compact' | 'comfortable';
  is_active: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string | null;
  preset_key: string;
  is_system_preset: boolean;
  is_enabled: boolean;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  is_dark: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export type AppRoleType = 'admin' | 'sales_executive' | 'delivery' | 'branch_manager' | 'client' | 'super_admin' | 'founder' | 'accounts';

export interface RoleThemePermission {
  id: string;
  role: AppRoleType;
  can_change_theme_mode: boolean;
  can_change_accent: boolean;
  can_change_sidebar: boolean;
  can_change_font_size: boolean;
  can_change_dashboard_layout: boolean;
  can_use_presets: boolean;
  created_at: string;
  updated_at: string;
}

export const useGlobalTheme = () => {
  return useQuery({
    queryKey: ['global-theme-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('global_theme_settings')
        .select('*')
        .eq('is_active', true)
        .single();

      if (error) throw error;
      return data as GlobalThemeSettings;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useThemePresets = () => {
  return useQuery({
    queryKey: ['theme-presets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('theme_presets')
        .select('*')
        .order('is_system_preset', { ascending: false })
        .order('name');

      if (error) throw error;
      return data as ThemePreset[];
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useRoleThemePermissions = () => {
  return useQuery({
    queryKey: ['role-theme-permissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('role_theme_permissions')
        .select('*')
        .order('role');

      if (error) throw error;
      return data as RoleThemePermission[];
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useUpdateGlobalTheme = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (settings: Partial<GlobalThemeSettings>) => {
      const { data: current } = await supabase
        .from('global_theme_settings')
        .select('id')
        .eq('is_active', true)
        .single();

      if (!current) throw new Error('No active theme found');

      const { error } = await supabase
        .from('global_theme_settings')
        .update(settings)
        .eq('id', current.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['global-theme-settings'] });
      toast({
        title: 'Theme Updated',
        description: 'Global theme settings have been saved.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update theme settings.',
        variant: 'destructive',
      });
      console.error('Update global theme error:', error);
    },
  });
};

export const useCreatePreset = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (preset: Omit<ThemePreset, 'id' | 'created_at' | 'updated_at'>) => {
      const { error } = await supabase
        .from('theme_presets')
        .insert(preset);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theme-presets'] });
      toast({
        title: 'Preset Created',
        description: 'New theme preset has been saved.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create preset.',
        variant: 'destructive',
      });
      console.error('Create preset error:', error);
    },
  });
};

export const useUpdatePreset = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ThemePreset> & { id: string }) => {
      const { error } = await supabase
        .from('theme_presets')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theme-presets'] });
      toast({
        title: 'Preset Updated',
        description: 'Theme preset has been saved.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update preset.',
        variant: 'destructive',
      });
      console.error('Update preset error:', error);
    },
  });
};

export const useUpdateRolePermissions = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<RoleThemePermission> & { id: string }) => {
      const { error } = await supabase
        .from('role_theme_permissions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-theme-permissions'] });
      toast({
        title: 'Permissions Updated',
        description: 'Role theme permissions have been saved.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update permissions.',
        variant: 'destructive',
      });
      console.error('Update role permissions error:', error);
    },
  });
};
