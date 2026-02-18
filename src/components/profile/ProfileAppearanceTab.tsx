import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Sun, Moon, Monitor, PanelLeft, PanelLeftClose, RotateCcw, Palette,
  Maximize, Minimize, Square, Circle, RectangleHorizontal,
  Layers, Eye, Sparkles, GalleryVerticalEnd
} from 'lucide-react';
import {
  useTheme,
  ThemeMode,
  FontSize,
  SidebarStyle,
  DensityMode,
  BorderRadiusSize,
  UIScale,
  UserThemePreferences
} from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

const PRIMARY_COLORS = [
  { name: 'Default', value: null, hsl: '266 4% 20.8%' },
  { name: 'Blue', value: '220 90% 45%', hsl: '220 90% 45%' },
  { name: 'Indigo', value: '240 70% 50%', hsl: '240 70% 50%' },
  { name: 'Violet', value: '264 80% 50%', hsl: '264 80% 50%' },
  { name: 'Emerald', value: '160 84% 39%', hsl: '160 84% 39%' },
  { name: 'Rose', value: '350 80% 55%', hsl: '350 80% 55%' },
  { name: 'Amber', value: '38 92% 50%', hsl: '38 92% 50%' },
  { name: 'Teal', value: '174 72% 40%', hsl: '174 72% 40%' },
  { name: 'Cyan', value: '192 91% 36%', hsl: '192 91% 36%' },
  { name: 'Slate', value: '215 20% 45%', hsl: '215 20% 45%' },
];

const ACCENT_COLORS = [
  { name: 'Default', value: null, hsl: '248 0.7% 96.8%' },
  { name: 'Blue', value: '210 100% 50%', hsl: '210 100% 50%' },
  { name: 'Green', value: '142 71% 45%', hsl: '142 71% 45%' },
  { name: 'Orange', value: '32 95% 44%', hsl: '32 95% 44%' },
  { name: 'Purple', value: '270 70% 50%', hsl: '270 70% 50%' },
  { name: 'Red', value: '0 84% 60%', hsl: '0 84% 60%' },
];

const ProfileAppearanceTab = () => {
  const {
    preferences,
    permissions,
    resolvedTheme,
    setThemeMode,
    setAccentColor,
    setPrimaryColor,
    setSidebarMode,
    setSidebarStyle,
    setFontSize,
    setDensityMode,
    setBorderRadius,
    setUIScale,
    setReducedMotion,
    setHighContrast,
    resetToDefaults,
    previewPreferences,
    setPreviewPreferences,
  } = useTheme();

  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const startPreview = useCallback(() => {
    setPreviewPreferences({ ...preferences });
    setIsPreviewMode(true);
  }, [preferences, setPreviewPreferences]);

  const cancelPreview = useCallback(() => {
    setPreviewPreferences(null);
    setIsPreviewMode(false);
  }, [setPreviewPreferences]);

  const confirmPreview = useCallback(async () => {
    if (previewPreferences) {
      // Save all preview preferences
      await setPrimaryColor(previewPreferences.primary_color);
      await setAccentColor(previewPreferences.accent_color);
      await setThemeMode(previewPreferences.theme_mode);
      await setSidebarStyle(previewPreferences.sidebar_style);
      await setBorderRadius(previewPreferences.border_radius);
      await setDensityMode(previewPreferences.density_mode);
      await setUIScale(previewPreferences.ui_scale);
      await setFontSize(previewPreferences.font_size);
    }
    setPreviewPreferences(null);
    setIsPreviewMode(false);
  }, [previewPreferences, setPrimaryColor, setAccentColor, setThemeMode, setSidebarStyle, setBorderRadius, setDensityMode, setUIScale, setFontSize, setPreviewPreferences]);

  // Update preview or live depending on mode
  const updatePref = useCallback(<K extends keyof UserThemePreferences>(key: K, value: UserThemePreferences[K]) => {
    if (isPreviewMode && previewPreferences) {
      setPreviewPreferences({ ...previewPreferences, [key]: value });
    }
  }, [isPreviewMode, previewPreferences, setPreviewPreferences]);

  const modes: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <Sun className="h-4 w-4" /> },
    { value: 'dark', label: 'Dark', icon: <Moon className="h-4 w-4" /> },
    { value: 'system', label: 'System', icon: <Monitor className="h-4 w-4" /> },
  ];

  const fontSizes: { value: FontSize; label: string }[] = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ];

  const sidebarStyles: { value: SidebarStyle; label: string; desc: string }[] = [
    { value: 'solid', label: 'Solid', desc: 'Classic dark sidebar' },
    { value: 'glass', label: 'Glass', desc: 'Frosted glass effect' },
    { value: 'minimal', label: 'Minimal', desc: 'Light & clean' },
  ];

  const borderRadii: { value: BorderRadiusSize; label: string }[] = [
    { value: 'small', label: 'Sharp' },
    { value: 'medium', label: 'Rounded' },
    { value: 'large', label: 'Pill' },
  ];

  const densityModes: { value: DensityMode; label: string; icon: React.ReactNode }[] = [
    { value: 'compact', label: 'Compact', icon: <Minimize className="h-4 w-4" /> },
    { value: 'comfortable', label: 'Comfortable', icon: <Maximize className="h-4 w-4" /> },
  ];

  const uiScales: { value: UIScale; label: string }[] = [
    { value: '90', label: '90%' },
    { value: '100', label: '100%' },
    { value: '110', label: '110%' },
  ];

  const currentPrefs = isPreviewMode && previewPreferences ? previewPreferences : preferences;

  return (
    <div className="space-y-6">
      {/* Preview Mode Banner */}
      {isPreviewMode && (
        <Card className="border-primary bg-primary/5">
          <CardContent className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Live Preview Mode — Changes are temporary</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={cancelPreview}>Cancel</Button>
              <Button size="sm" onClick={confirmPreview}>Save Changes</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Theme Mode */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Theme & Appearance
              </CardTitle>
              <CardDescription>
                Personalize how the CRM looks. Changes persist across sessions.
              </CardDescription>
            </div>
            {!isPreviewMode && (
              <Button variant="outline" size="sm" onClick={startPreview} className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Live Preview
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Theme Mode */}
          {permissions.can_change_theme_mode && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Theme Mode</Label>
              <div className="flex gap-2">
                {modes.map((mode) => (
                  <Button
                    key={mode.value}
                    variant={currentPrefs.theme_mode === mode.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      if (isPreviewMode) updatePref('theme_mode', mode.value);
                      else setThemeMode(mode.value);
                    }}
                    className="flex items-center gap-2"
                  >
                    {mode.icon}
                    {mode.label}
                  </Button>
                ))}
              </div>
              {currentPrefs.theme_mode === 'system' && (
                <p className="text-xs text-muted-foreground">
                  Currently using: {resolvedTheme === 'dark' ? 'Dark' : 'Light'} mode
                </p>
              )}
            </div>
          )}

          <Separator />

          {/* Primary Color */}
          {permissions.can_change_accent && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Primary Brand Color</Label>
              <p className="text-xs text-muted-foreground">Controls buttons, links, active states, and sidebar accents</p>
              <div className="flex flex-wrap gap-2">
                {PRIMARY_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => {
                      if (isPreviewMode) updatePref('primary_color', color.value);
                      else setPrimaryColor(color.value);
                    }}
                    className={cn(
                      'w-9 h-9 rounded-full border-2 transition-all relative',
                      currentPrefs.primary_color === color.value
                        ? 'border-foreground scale-110 ring-2 ring-foreground/20'
                        : 'border-muted hover:scale-105'
                    )}
                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                    title={color.name}
                  >
                    {currentPrefs.primary_color === color.value && (
                      <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-bold">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Accent Color */}
          {permissions.can_change_accent && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Accent Color</Label>
              <p className="text-xs text-muted-foreground">Controls hover backgrounds and highlights</p>
              <div className="flex flex-wrap gap-2">
                {ACCENT_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => {
                      if (isPreviewMode) updatePref('accent_color', color.value);
                      else setAccentColor(color.value);
                    }}
                    className={cn(
                      'w-8 h-8 rounded-full border-2 transition-all',
                      currentPrefs.accent_color === color.value
                        ? 'border-foreground scale-110'
                        : 'border-muted hover:scale-105'
                    )}
                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Sidebar Style */}
          {permissions.can_change_sidebar && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Sidebar Style</Label>
              <div className="grid grid-cols-3 gap-2">
                {sidebarStyles.map((style) => (
                  <button
                    key={style.value}
                    onClick={() => {
                      if (isPreviewMode) updatePref('sidebar_style', style.value);
                      else setSidebarStyle(style.value);
                    }}
                    className={cn(
                      'p-3 rounded-lg border-2 text-left transition-all',
                      currentPrefs.sidebar_style === style.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    <span className="text-sm font-medium">{style.label}</span>
                    <p className="text-xs text-muted-foreground mt-0.5">{style.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sidebar Layout */}
          {permissions.can_change_sidebar && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Sidebar Layout</Label>
              <div className="flex gap-2">
                <Button
                  variant={currentPrefs.sidebar_mode === 'expanded' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (isPreviewMode) updatePref('sidebar_mode', 'expanded');
                    else setSidebarMode('expanded');
                  }}
                  className="flex items-center gap-2"
                >
                  <PanelLeft className="h-4 w-4" />
                  Expanded
                </Button>
                <Button
                  variant={currentPrefs.sidebar_mode === 'compact' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (isPreviewMode) updatePref('sidebar_mode', 'compact');
                    else setSidebarMode('compact');
                  }}
                  className="flex items-center gap-2"
                >
                  <PanelLeftClose className="h-4 w-4" />
                  Compact
                </Button>
              </div>
            </div>
          )}

          <Separator />

          {/* Border Radius */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Corner Rounding</Label>
            <div className="flex gap-2">
              {borderRadii.map((r) => (
                <Button
                  key={r.value}
                  variant={currentPrefs.border_radius === r.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (isPreviewMode) updatePref('border_radius', r.value);
                    else setBorderRadius(r.value);
                  }}
                  style={{
                    borderRadius: r.value === 'small' ? '4px' : r.value === 'medium' ? '6px' : '12px',
                  }}
                >
                  {r.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Density Mode */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">UI Density</Label>
            <div className="flex gap-2">
              {densityModes.map((d) => (
                <Button
                  key={d.value}
                  variant={currentPrefs.density_mode === d.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (isPreviewMode) updatePref('density_mode', d.value);
                    else setDensityMode(d.value);
                  }}
                  className="flex items-center gap-2"
                >
                  {d.icon}
                  {d.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          {permissions.can_change_font_size && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Font Size</Label>
              <div className="flex gap-2">
                {fontSizes.map((size) => (
                  <Button
                    key={size.value}
                    variant={currentPrefs.font_size === size.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      if (isPreviewMode) updatePref('font_size', size.value);
                      else setFontSize(size.value);
                    }}
                  >
                    {size.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* UI Scale */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">UI Scale</Label>
            <div className="flex gap-2">
              {uiScales.map((s) => (
                <Button
                  key={s.value}
                  variant={currentPrefs.ui_scale === s.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (isPreviewMode) updatePref('ui_scale', s.value);
                    else setUIScale(s.value);
                  }}
                >
                  {s.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle>Accessibility</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Reduced Motion</Label>
              <p className="text-xs text-muted-foreground">Disable animations</p>
            </div>
            <Switch
              checked={currentPrefs.reduced_motion}
              onCheckedChange={(v) => {
                if (isPreviewMode) updatePref('reduced_motion', v);
                else setReducedMotion(v);
              }}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">High Contrast</Label>
              <p className="text-xs text-muted-foreground">Increase contrast for visibility</p>
            </div>
            <Switch
              checked={currentPrefs.high_contrast}
              onCheckedChange={(v) => {
                if (isPreviewMode) updatePref('high_contrast', v);
                else setHighContrast(v);
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Reset */}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={resetToDefaults} className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4" />
          Reset to Defaults
        </Button>
      </div>
    </div>
  );
};

export default ProfileAppearanceTab;
