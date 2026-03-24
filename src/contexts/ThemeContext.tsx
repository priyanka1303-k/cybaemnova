import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

export type ThemeMode = 'light' | 'dark' | 'system';
export type SidebarMode = 'compact' | 'expanded';
export type SidebarStyle = 'solid' | 'glass' | 'minimal';
export type FontSize = 'small' | 'medium' | 'large';
export type DashboardLayout = 'dense' | 'visual';
export type DensityMode = 'compact' | 'comfortable';
export type BorderRadiusSize = 'small' | 'medium' | 'large';
export type UIScale = '90' | '100' | '110';

export interface UserThemePreferences {
  id?: string;
  user_id?: string;
  theme_mode: ThemeMode;
  accent_color: string | null;
  primary_color: string | null;
  sidebar_mode: SidebarMode;
  sidebar_style: SidebarStyle;
  font_size: FontSize;
  dashboard_layout: DashboardLayout;
  density_mode: DensityMode;
  border_radius: BorderRadiusSize;
  ui_scale: UIScale;
  reduced_motion: boolean;
  high_contrast: boolean;
}

export interface RoleThemePermissions {
  can_change_theme_mode: boolean;
  can_change_accent: boolean;
  can_change_sidebar: boolean;
  can_change_font_size: boolean;
  can_change_dashboard_layout: boolean;
  can_use_presets: boolean;
}

interface ThemeContextType {
  preferences: UserThemePreferences;
  permissions: RoleThemePermissions;
  resolvedTheme: 'light' | 'dark';
  isLoading: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setAccentColor: (color: string | null) => Promise<void>;
  setPrimaryColor: (color: string | null) => Promise<void>;
  setSidebarMode: (mode: SidebarMode) => Promise<void>;
  setSidebarStyle: (style: SidebarStyle) => Promise<void>;
  setFontSize: (size: FontSize) => Promise<void>;
  setDashboardLayout: (layout: DashboardLayout) => Promise<void>;
  setDensityMode: (mode: DensityMode) => Promise<void>;
  setBorderRadius: (size: BorderRadiusSize) => Promise<void>;
  setUIScale: (scale: UIScale) => Promise<void>;
  setReducedMotion: (enabled: boolean) => Promise<void>;
  setHighContrast: (enabled: boolean) => Promise<void>;
  updatePreferences: (prefs: Partial<UserThemePreferences>) => Promise<void>;
  resetToDefaults: () => Promise<void>;
  // Preview mode (for live preview without saving)
  previewPreferences: UserThemePreferences | null;
  setPreviewPreferences: (prefs: UserThemePreferences | null) => void;
}

const defaultPreferences: UserThemePreferences = {
  theme_mode: 'system',
  accent_color: null,
  primary_color: null,
  sidebar_mode: 'expanded',
  sidebar_style: 'solid',
  font_size: 'medium',
  dashboard_layout: 'visual',
  density_mode: 'comfortable',
  border_radius: 'medium',
  ui_scale: '100',
  reduced_motion: false,
  high_contrast: false,
};

const defaultPermissions: RoleThemePermissions = {
  can_change_theme_mode: true,
  can_change_accent: true,
  can_change_sidebar: true,
  can_change_font_size: true,
  can_change_dashboard_layout: true,
  can_use_presets: true,
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY_PREFIX = 'cybaem-theme-';
const getStorageKey = (userId?: string) => userId ? `${STORAGE_KEY_PREFIX}${userId}` : null;

const loadFromStorage = (userId?: string): UserThemePreferences => {
  const key = getStorageKey(userId);
  if (!key) return defaultPreferences;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return { ...defaultPreferences, ...JSON.parse(stored) };
    } catch {
      return defaultPreferences;
    }
  }
  return defaultPreferences;
};

/** Generate derived HSL values from a primary color */
const generateColorVariants = (hsl: string) => {
  // Parse "H S% L%" format
  const parts = hsl.match(/([\d.]+)\s+([\d.]+)%?\s+([\d.]+)%?/);
  if (!parts) return null;
  const h = parseFloat(parts[1]);
  const s = parseFloat(parts[2]);
  const l = parseFloat(parts[3]);
  return { h, s, l };
};

/** Apply all CSS variables based on preferences */
const applyThemeVariables = (prefs: UserThemePreferences, isDark: boolean) => {
  const root = document.documentElement;

  // Primary color override
  if (prefs.primary_color) {
    const parsed = generateColorVariants(prefs.primary_color);
    if (parsed) {
      const { h, s, l } = parsed;
      if (isDark) {
        // In dark mode, use lighter version for primary
        root.style.setProperty('--primary', `${h} ${s}% ${Math.min(l + 30, 92)}%`);
        root.style.setProperty('--primary-foreground', `${h} ${s}% ${Math.max(l - 10, 15)}%`);
        root.style.setProperty('--ring', `${h} ${Math.max(s - 10, 5)}% ${l + 10}%`);
      } else {
        root.style.setProperty('--primary', `${h} ${s}% ${l}%`);
        root.style.setProperty('--primary-foreground', `${h} ${Math.max(s - 60, 0)}% 98%`);
        root.style.setProperty('--ring', `${h} ${Math.max(s - 20, 5)}% ${l + 20}%`);
      }
      // Sidebar accent follows primary
      root.style.setProperty('--sidebar-primary', `${h} ${s}% ${isDark ? l + 5 : l}%`);
      root.style.setProperty('--sidebar-primary-foreground', `${h} ${Math.max(s - 60, 0)}% 98%`);
    }
  } else {
    // Reset to defaults
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-foreground');
    root.style.removeProperty('--ring');
    root.style.removeProperty('--sidebar-primary');
    root.style.removeProperty('--sidebar-primary-foreground');
  }

  // Accent color override
  if (prefs.accent_color) {
    const parsed = generateColorVariants(prefs.accent_color);
    if (parsed) {
      const { h, s, l } = parsed;
      if (isDark) {
        root.style.setProperty('--accent', `${h} ${Math.max(s - 5, 5)}% ${Math.max(l - 15, 20)}%`);
        root.style.setProperty('--accent-foreground', `${h} ${s}% 95%`);
      } else {
        root.style.setProperty('--accent', `${h} ${Math.max(s - 20, 10)}% 95%`);
        root.style.setProperty('--accent-foreground', `${h} ${s}% ${l}%`);
      }
    }
  } else {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-foreground');
  }

  // Border radius
  const radiusMap: Record<BorderRadiusSize, string> = {
    small: '0.25rem',
    medium: '0.375rem',
    large: '0.75rem',
  };
  root.style.setProperty('--radius', radiusMap[prefs.border_radius]);

  // Font size
  const fontSizeMap: Record<FontSize, string> = {
    small: '14px',
    medium: '16px',
    large: '18px',
  };
  root.style.fontSize = fontSizeMap[prefs.font_size];

  // UI Scale
  const scaleMap: Record<UIScale, string> = {
    '90': '0.9',
    '100': '1',
    '110': '1.1',
  };
  if (prefs.ui_scale !== '100') {
    root.style.setProperty('--ui-scale', scaleMap[prefs.ui_scale]);
    document.body.style.transform = `scale(${scaleMap[prefs.ui_scale]})`;
    document.body.style.transformOrigin = 'top left';
    document.body.style.width = `${100 / parseFloat(scaleMap[prefs.ui_scale])}%`;
  } else {
    root.style.removeProperty('--ui-scale');
    document.body.style.transform = '';
    document.body.style.transformOrigin = '';
    document.body.style.width = '';
  }

  // Density mode
  if (prefs.density_mode === 'compact') {
    root.classList.add('density-compact');
  } else {
    root.classList.remove('density-compact');
  }

  // Sidebar style
  root.dataset.sidebarStyle = prefs.sidebar_style;

  // Reduced motion
  root.classList.toggle('reduce-motion', prefs.reduced_motion);

  // High contrast
  root.classList.toggle('high-contrast', prefs.high_contrast);

  // Dark mode
  root.classList.toggle('dark', isDark);
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  
  const [preferences, setPreferences] = useState<UserThemePreferences>(defaultPreferences);
  const [permissions, setPermissions] = useState<RoleThemePermissions>(defaultPermissions);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
  const [previewPreferences, setPreviewPreferences] = useState<UserThemePreferences | null>(null);

  // The active prefs (preview overrides real)
  const activePrefs = previewPreferences || preferences;

  // Resolve system theme
  useEffect(() => {
    const updateResolvedTheme = () => {
      if (activePrefs.theme_mode === 'system') {
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setResolvedTheme(systemDark ? 'dark' : 'light');
      } else {
        setResolvedTheme(activePrefs.theme_mode);
      }
    };
    updateResolvedTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', updateResolvedTheme);
    return () => mediaQuery.removeEventListener('change', updateResolvedTheme);
  }, [activePrefs.theme_mode]);

  // Apply theme to DOM
  useEffect(() => {
    applyThemeVariables(activePrefs, resolvedTheme === 'dark');
  }, [resolvedTheme, activePrefs]);

  // Persist to localStorage
  useEffect(() => {
    const key = getStorageKey(user?.id);
    if (key) {
      localStorage.setItem(key, JSON.stringify(preferences));
    }
  }, [preferences, user?.id]);

  // Load from localStorage on user change
  useEffect(() => {
    if (user?.id) {
      const cached = loadFromStorage(user.id);
      setPreferences(cached);
    } else {
      setPreferences(defaultPreferences);
    }
  }, [user?.id]);

  // Fetch from DB
  useEffect(() => {
    const fetchPreferences = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }
      try {
        const { data: userPrefs } = await supabase
          .from('user_theme_preferences')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (userPrefs) {
          const prefs: UserThemePreferences = {
            id: userPrefs.id,
            user_id: userPrefs.user_id,
            theme_mode: userPrefs.theme_mode as ThemeMode,
            accent_color: userPrefs.accent_color,
            primary_color: (userPrefs as any).primary_color ?? null,
            sidebar_mode: userPrefs.sidebar_mode as SidebarMode,
            sidebar_style: ((userPrefs as any).sidebar_style as SidebarStyle) ?? 'solid',
            font_size: userPrefs.font_size as FontSize,
            dashboard_layout: userPrefs.dashboard_layout as DashboardLayout,
            density_mode: ((userPrefs as any).density_mode as DensityMode) ?? 'comfortable',
            border_radius: ((userPrefs as any).border_radius as BorderRadiusSize) ?? 'medium',
            ui_scale: ((userPrefs as any).ui_scale as UIScale) ?? '100',
            reduced_motion: userPrefs.reduced_motion,
            high_contrast: userPrefs.high_contrast,
          };
          setPreferences(prefs);
        }

        if (role) {
          const { data: rolePerms } = await supabase
            .from('role_theme_permissions')
            .select('*')
            .eq('role', role as any)
            .maybeSingle();

          if (rolePerms) {
            setPermissions({
              can_change_theme_mode: rolePerms.can_change_theme_mode,
              can_change_accent: rolePerms.can_change_accent,
              can_change_sidebar: rolePerms.can_change_sidebar,
              can_change_font_size: rolePerms.can_change_font_size,
              can_change_dashboard_layout: rolePerms.can_change_dashboard_layout,
              can_use_presets: rolePerms.can_use_presets,
            });
          } else if (role === 'admin') {
            setPermissions(defaultPermissions);
          }
        }
      } catch (error) {
        console.error('Error fetching theme preferences:', error);
        if (role === 'admin') setPermissions(defaultPermissions);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPreferences();
  }, [user, role]);

  const savePreferences = useCallback(async (newPrefs: Partial<UserThemePreferences>) => {
    if (!user) return;
    const updatedPrefs = { ...preferences, ...newPrefs };
    setPreferences(updatedPrefs);

    try {
      const { error } = await (supabase as any)
        .from('user_theme_preferences')
        .upsert({
          user_id: user.id,
          theme_mode: updatedPrefs.theme_mode,
          accent_color: updatedPrefs.accent_color,
          primary_color: updatedPrefs.primary_color,
          sidebar_mode: updatedPrefs.sidebar_mode,
          sidebar_style: updatedPrefs.sidebar_style,
          font_size: updatedPrefs.font_size,
          dashboard_layout: updatedPrefs.dashboard_layout,
          density_mode: updatedPrefs.density_mode,
          border_radius: updatedPrefs.border_radius,
          ui_scale: updatedPrefs.ui_scale,
          reduced_motion: updatedPrefs.reduced_motion,
          high_contrast: updatedPrefs.high_contrast,
        }, { onConflict: 'user_id' });
      if (error) throw error;
    } catch (error) {
      console.error('Error saving theme preferences:', error);
    }
  }, [user, preferences]);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    if (!permissions.can_change_theme_mode) return;
    await savePreferences({ theme_mode: mode });
  }, [permissions.can_change_theme_mode, savePreferences]);

  const setAccentColor = useCallback(async (color: string | null) => {
    if (!permissions.can_change_accent) return;
    await savePreferences({ accent_color: color });
  }, [permissions.can_change_accent, savePreferences]);

  const setPrimaryColor = useCallback(async (color: string | null) => {
    if (!permissions.can_change_accent) return;
    await savePreferences({ primary_color: color });
  }, [permissions.can_change_accent, savePreferences]);

  const setSidebarMode = useCallback(async (mode: SidebarMode) => {
    if (!permissions.can_change_sidebar) return;
    await savePreferences({ sidebar_mode: mode });
  }, [permissions.can_change_sidebar, savePreferences]);

  const setSidebarStyle = useCallback(async (style: SidebarStyle) => {
    if (!permissions.can_change_sidebar) return;
    await savePreferences({ sidebar_style: style });
  }, [permissions.can_change_sidebar, savePreferences]);

  const setFontSize = useCallback(async (size: FontSize) => {
    if (!permissions.can_change_font_size) return;
    await savePreferences({ font_size: size });
  }, [permissions.can_change_font_size, savePreferences]);

  const setDashboardLayout = useCallback(async (layout: DashboardLayout) => {
    if (!permissions.can_change_dashboard_layout) return;
    await savePreferences({ dashboard_layout: layout });
  }, [permissions.can_change_dashboard_layout, savePreferences]);

  const setDensityMode = useCallback(async (mode: DensityMode) => {
    await savePreferences({ density_mode: mode });
  }, [savePreferences]);

  const setBorderRadius = useCallback(async (size: BorderRadiusSize) => {
    await savePreferences({ border_radius: size });
  }, [savePreferences]);

  const setUIScale = useCallback(async (scale: UIScale) => {
    await savePreferences({ ui_scale: scale });
  }, [savePreferences]);

  const setReducedMotion = useCallback(async (enabled: boolean) => {
    await savePreferences({ reduced_motion: enabled });
  }, [savePreferences]);

  const setHighContrast = useCallback(async (enabled: boolean) => {
    await savePreferences({ high_contrast: enabled });
  }, [savePreferences]);

  const updatePreferences = useCallback(async (prefs: Partial<UserThemePreferences>) => {
    await savePreferences(prefs);
  }, [savePreferences]);

  const resetToDefaults = useCallback(async () => {
    await savePreferences(defaultPreferences);
  }, [savePreferences]);

  return (
    <ThemeContext.Provider value={{
      preferences,
      permissions,
      resolvedTheme,
      isLoading,
      setThemeMode,
      setAccentColor,
      setPrimaryColor,
      setSidebarMode,
      setSidebarStyle,
      setFontSize,
      setDashboardLayout,
      setDensityMode,
      setBorderRadius,
      setUIScale,
      setReducedMotion,
      setHighContrast,
      updatePreferences,
      resetToDefaults,
      previewPreferences,
      setPreviewPreferences,
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
