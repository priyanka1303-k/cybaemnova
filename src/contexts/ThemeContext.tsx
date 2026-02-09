import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

export type ThemeMode = 'light' | 'dark' | 'system';
export type SidebarMode = 'compact' | 'expanded';
export type FontSize = 'small' | 'medium' | 'large';
export type DashboardLayout = 'dense' | 'visual';

export interface UserThemePreferences {
  id?: string;
  user_id?: string;
  theme_mode: ThemeMode;
  accent_color: string | null;
  sidebar_mode: SidebarMode;
  font_size: FontSize;
  dashboard_layout: DashboardLayout;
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
  // Current preferences
  preferences: UserThemePreferences;
  permissions: RoleThemePermissions;
  
  // Resolved theme (after system preference)
  resolvedTheme: 'light' | 'dark';
  
  // Loading state
  isLoading: boolean;
  
  // Update functions
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setAccentColor: (color: string | null) => Promise<void>;
  setSidebarMode: (mode: SidebarMode) => Promise<void>;
  setFontSize: (size: FontSize) => Promise<void>;
  setDashboardLayout: (layout: DashboardLayout) => Promise<void>;
  setReducedMotion: (enabled: boolean) => Promise<void>;
  setHighContrast: (enabled: boolean) => Promise<void>;
  
  // Bulk update
  updatePreferences: (prefs: Partial<UserThemePreferences>) => Promise<void>;
  
  // Reset to defaults
  resetToDefaults: () => Promise<void>;
}

const defaultPreferences: UserThemePreferences = {
  theme_mode: 'system',
  accent_color: null,
  sidebar_mode: 'expanded',
  font_size: 'medium',
  dashboard_layout: 'visual',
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

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  
  const [preferences, setPreferences] = useState<UserThemePreferences>(() => {
    // On initial load, try to read from any cached user key
    // The correct user-scoped key will be applied once auth resolves
    return defaultPreferences;
  });
  
  const [permissions, setPermissions] = useState<RoleThemePermissions>(defaultPermissions);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  // Resolve system theme
  useEffect(() => {
    const updateResolvedTheme = () => {
      if (preferences.theme_mode === 'system') {
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setResolvedTheme(systemDark ? 'dark' : 'light');
      } else {
        setResolvedTheme(preferences.theme_mode);
      }
    };

    updateResolvedTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', updateResolvedTheme);
    return () => mediaQuery.removeEventListener('change', updateResolvedTheme);
  }, [preferences.theme_mode]);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    
    // Apply dark/light mode
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Apply font size
    root.style.fontSize = preferences.font_size === 'small' ? '14px' : 
                          preferences.font_size === 'large' ? '18px' : '16px';

    // Apply reduced motion
    if (preferences.reduced_motion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    // Apply high contrast
    if (preferences.high_contrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    // Apply accent color if set
    if (preferences.accent_color) {
      root.style.setProperty('--accent-user', preferences.accent_color);
    }
  }, [resolvedTheme, preferences]);

  // Persist to user-scoped localStorage
  useEffect(() => {
    const key = getStorageKey(user?.id);
    if (key) {
      localStorage.setItem(key, JSON.stringify(preferences));
    }
  }, [preferences, user?.id]);

  // Load user-scoped preferences from localStorage when user changes
  useEffect(() => {
    if (user?.id) {
      const cached = loadFromStorage(user.id);
      setPreferences(cached);
    } else {
      // User logged out — reset to defaults
      setPreferences(defaultPreferences);
    }
  }, [user?.id]);

  // Fetch preferences from database
  useEffect(() => {
    const fetchPreferences = async () => {
      // Only proceed if we have user data (wait for auth to resolve)
      if (!user) {
        setIsLoading(false);
        return;
      }

      try {
        // Fetch user preferences
        const { data: userPrefs, error: prefsError } = await supabase
          .from('user_theme_preferences')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (prefsError) {
          console.error('Error fetching user theme prefs:', prefsError);
        } else if (userPrefs) {
          const prefs: UserThemePreferences = {
            id: userPrefs.id,
            user_id: userPrefs.user_id,
            theme_mode: userPrefs.theme_mode as ThemeMode,
            accent_color: userPrefs.accent_color,
            sidebar_mode: userPrefs.sidebar_mode as SidebarMode,
            font_size: userPrefs.font_size as FontSize,
            dashboard_layout: userPrefs.dashboard_layout as DashboardLayout,
            reduced_motion: userPrefs.reduced_motion,
            high_contrast: userPrefs.high_contrast,
          };
          setPreferences(prefs);
        }

        // Fetch role permissions - IMPORTANT: wait for role to be available
        if (role) {
          const { data: rolePerms, error: roleError } = await supabase
            .from('role_theme_permissions')
            .select('*')
            .eq('role', role)
            .maybeSingle();

          if (roleError) {
            console.error('Error fetching role theme permissions:', roleError);
            // For admin role, ensure full permissions even if DB query fails
            if (role === 'admin') {
              setPermissions(defaultPermissions);
            }
          } else if (rolePerms) {
            setPermissions({
              can_change_theme_mode: rolePerms.can_change_theme_mode,
              can_change_accent: rolePerms.can_change_accent,
              can_change_sidebar: rolePerms.can_change_sidebar,
              can_change_font_size: rolePerms.can_change_font_size,
              can_change_dashboard_layout: rolePerms.can_change_dashboard_layout,
              can_use_presets: rolePerms.can_use_presets,
            });
          } else {
            // No permissions found for role - use defaults for admin, restrictive for others
            if (role === 'admin') {
              setPermissions(defaultPermissions);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching theme preferences:', error);
        // Ensure admin always has permissions
        if (role === 'admin') {
          setPermissions(defaultPermissions);
        }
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
      const { error } = await supabase
        .from('user_theme_preferences')
        .upsert({
          user_id: user.id,
          theme_mode: updatedPrefs.theme_mode,
          accent_color: updatedPrefs.accent_color,
          sidebar_mode: updatedPrefs.sidebar_mode,
          font_size: updatedPrefs.font_size,
          dashboard_layout: updatedPrefs.dashboard_layout,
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

  const setSidebarMode = useCallback(async (mode: SidebarMode) => {
    if (!permissions.can_change_sidebar) return;
    await savePreferences({ sidebar_mode: mode });
  }, [permissions.can_change_sidebar, savePreferences]);

  const setFontSize = useCallback(async (size: FontSize) => {
    if (!permissions.can_change_font_size) return;
    await savePreferences({ font_size: size });
  }, [permissions.can_change_font_size, savePreferences]);

  const setDashboardLayout = useCallback(async (layout: DashboardLayout) => {
    if (!permissions.can_change_dashboard_layout) return;
    await savePreferences({ dashboard_layout: layout });
  }, [permissions.can_change_dashboard_layout, savePreferences]);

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
      setSidebarMode,
      setFontSize,
      setDashboardLayout,
      setReducedMotion,
      setHighContrast,
      updatePreferences,
      resetToDefaults,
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
