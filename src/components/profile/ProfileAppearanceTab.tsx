import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Sun, Moon, Monitor, PanelLeft, PanelLeftClose, RotateCcw, Palette,
  Maximize, Minimize, Eye, Sparkles, Accessibility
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

  const updatePref = useCallback(<K extends keyof UserThemePreferences>(key: K, value: UserThemePreferences[K]) => {
    if (isPreviewMode && previewPreferences) {
      setPreviewPreferences({ ...previewPreferences, [key]: value });
    }
  }, [isPreviewMode, previewPreferences, setPreviewPreferences]);

  const modes: { value: ThemeMode; label: string; icon: React.ReactNode; desc: string }[] = [
    { value: 'light', label: 'Light', icon: <Sun className="h-5 w-5" />, desc: 'Bright & clean' },
    { value: 'dark', label: 'Dark', icon: <Moon className="h-5 w-5" />, desc: 'Easy on eyes' },
    { value: 'system', label: 'Auto', icon: <Monitor className="h-5 w-5" />, desc: 'Follow OS' },
  ];

  const fontSizes: { value: FontSize; label: string; sample: string }[] = [
    { value: 'small', label: 'Small', sample: 'Aa' },
    { value: 'medium', label: 'Medium', sample: 'Aa' },
    { value: 'large', label: 'Large', sample: 'Aa' },
  ];

  const sidebarStyles: { value: SidebarStyle; label: string; desc: string }[] = [
    { value: 'solid', label: 'Solid', desc: 'Classic dark' },
    { value: 'glass', label: 'Glass', desc: 'Frosted effect' },
    { value: 'minimal', label: 'Minimal', desc: 'Light & clean' },
  ];

  const borderRadii: { value: BorderRadiusSize; label: string; radius: string }[] = [
    { value: 'small', label: 'Sharp', radius: '2px' },
    { value: 'medium', label: 'Rounded', radius: '6px' },
    { value: 'large', label: 'Pill', radius: '14px' },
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
    <div className="space-y-6 max-w-4xl">
      {/* Preview Mode Banner */}
      {isPreviewMode && (
        <Card className="border-primary/50 bg-primary/5 shadow-sm">
          <CardContent className="flex items-center justify-between py-3 px-4">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Live Preview Mode — Changes are temporary until saved</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={cancelPreview}>Cancel</Button>
              <Button size="sm" onClick={confirmPreview}>
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Apply Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Theme Mode */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Palette className="h-5 w-5 text-primary" />
                Theme & Colors
              </CardTitle>
              <CardDescription className="mt-1">
                Personalize how the app looks. All changes persist across sessions.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {!isPreviewMode && (
                <Button variant="outline" size="sm" onClick={startPreview} className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Preview
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Theme Mode Cards */}
          {permissions.can_change_theme_mode && (
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Mode</Label>
              <div className="grid grid-cols-3 gap-3">
                {modes.map((mode) => (
                  <button
                    key={mode.value}
                    onClick={() => {
                      if (isPreviewMode) updatePref('theme_mode', mode.value);
                      else setThemeMode(mode.value);
                    }}
                    className={cn(
                      'flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all duration-200',
                      currentPrefs.theme_mode === mode.value
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border hover:border-primary/40 hover:bg-muted/30'
                    )}
                  >
                    <div className={cn(
                      'p-2.5 rounded-full transition-colors',
                      currentPrefs.theme_mode === mode.value ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                    )}>
                      {mode.icon}
                    </div>
                    <span className="text-sm font-medium">{mode.label}</span>
                    <span className="text-[10px] text-muted-foreground">{mode.desc}</span>
                  </button>
                ))}
              </div>
              {currentPrefs.theme_mode === 'system' && (
                <p className="text-xs text-muted-foreground">
                  Currently using: <span className="font-medium">{resolvedTheme === 'dark' ? 'Dark' : 'Light'}</span> mode
                </p>
              )}
            </div>
          )}

          <Separator />

          {/* Primary Color */}
          {permissions.can_change_accent && (
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Brand Color</Label>
              <p className="text-xs text-muted-foreground">Controls buttons, links, active states, and sidebar</p>
              <div className="flex flex-wrap gap-2.5">
                {PRIMARY_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => {
                      if (isPreviewMode) updatePref('primary_color', color.value);
                      else setPrimaryColor(color.value);
                    }}
                    className={cn(
                      'w-10 h-10 rounded-full border-2 transition-all duration-200 relative group',
                      currentPrefs.primary_color === color.value
                        ? 'border-foreground scale-110 ring-2 ring-foreground/20'
                        : 'border-transparent hover:scale-110 hover:border-foreground/30'
                    )}
                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                    title={color.name}
                  >
                    {currentPrefs.primary_color === color.value && (
                      <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-bold drop-shadow">✓</span>
                    )}
                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {color.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Accent Color */}
          {permissions.can_change_accent && (
            <div className="space-y-3 pt-2">
              <Label className="text-sm font-semibold">Accent Color</Label>
              <p className="text-xs text-muted-foreground">Controls hover backgrounds and highlights</p>
              <div className="flex flex-wrap gap-2.5">
                {ACCENT_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => {
                      if (isPreviewMode) updatePref('accent_color', color.value);
                      else setAccentColor(color.value);
                    }}
                    className={cn(
                      'w-9 h-9 rounded-full border-2 transition-all duration-200',
                      currentPrefs.accent_color === color.value
                        ? 'border-foreground scale-110 ring-2 ring-foreground/20'
                        : 'border-transparent hover:scale-110 hover:border-foreground/30'
                    )}
                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Layout & Sidebar */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <PanelLeft className="h-5 w-5 text-primary" />
            Layout & Sidebar
          </CardTitle>
          <CardDescription>Configure sidebar style, density, and layout preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sidebar Style */}
          {permissions.can_change_sidebar && (
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Sidebar Style</Label>
              <div className="grid grid-cols-3 gap-3">
                {sidebarStyles.map((style) => (
                  <button
                    key={style.value}
                    onClick={() => {
                      if (isPreviewMode) updatePref('sidebar_style', style.value);
                      else setSidebarStyle(style.value);
                    }}
                    className={cn(
                      'p-3 rounded-lg border-2 text-left transition-all duration-200',
                      currentPrefs.sidebar_style === style.value
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    <span className="text-sm font-medium">{style.label}</span>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{style.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sidebar Layout */}
          {permissions.can_change_sidebar && (
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Sidebar Layout</Label>
              <div className="flex gap-3">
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

          {/* UI Density & Corner Rounding side by side */}
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Density */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold">UI Density</Label>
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

            {/* Corner Rounding */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Corner Rounding</Label>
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
                    style={{ borderRadius: r.radius }}
                  >
                    {r.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <Separator />

          {/* Font Size & UI Scale side by side */}
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Font Size */}
            {permissions.can_change_font_size && (
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Font Size</Label>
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
                      <span style={{ fontSize: size.value === 'small' ? '12px' : size.value === 'large' ? '16px' : '14px' }}>
                        {size.label}
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* UI Scale */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold">UI Scale</Label>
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
          </div>
        </CardContent>
      </Card>

      {/* Accessibility */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Accessibility className="h-5 w-5 text-primary" />
            Accessibility
          </CardTitle>
          <CardDescription>Settings to improve usability and comfort</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-1">
            <div>
              <Label className="text-sm font-medium">Reduced Motion</Label>
              <p className="text-xs text-muted-foreground mt-0.5">Disable animations and transitions</p>
            </div>
            <Switch
              checked={currentPrefs.reduced_motion}
              onCheckedChange={(v) => {
                if (isPreviewMode) updatePref('reduced_motion', v);
                else setReducedMotion(v);
              }}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between py-1">
            <div>
              <Label className="text-sm font-medium">High Contrast</Label>
              <p className="text-xs text-muted-foreground mt-0.5">Increase contrast for better visibility</p>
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
      <div className="flex justify-end pb-4">
        <Button variant="outline" size="sm" onClick={resetToDefaults} className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4" />
          Reset All to Defaults
        </Button>
      </div>
    </div>
  );
};

export default ProfileAppearanceTab;
