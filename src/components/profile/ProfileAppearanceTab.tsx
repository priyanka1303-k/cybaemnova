import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Sun, Moon, Monitor, PanelLeft, PanelLeftClose, RotateCcw, Palette } from 'lucide-react';
import { useTheme, ThemeMode, FontSize } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

const ProfileAppearanceTab = () => {
  const {
    preferences,
    permissions,
    resolvedTheme,
    setThemeMode,
    setAccentColor,
    setSidebarMode,
    setFontSize,
    setReducedMotion,
    setHighContrast,
    resetToDefaults,
  } = useTheme();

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

  const presetColors = [
    { name: 'Default', value: null, hsl: '264 24.3% 48.8%' },
    { name: 'Blue', value: '210 100% 50%', hsl: '210 100% 50%' },
    { name: 'Green', value: '142 71% 45%', hsl: '142 71% 45%' },
    { name: 'Orange', value: '32 95% 44%', hsl: '32 95% 44%' },
    { name: 'Purple', value: '270 70% 50%', hsl: '270 70% 50%' },
    { name: 'Red', value: '0 84% 60%', hsl: '0 84% 60%' },
  ];

  return (
    <div className="space-y-6">
      {/* Theme Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Theme & Appearance
          </CardTitle>
          <CardDescription>
            Personalize how the CRM looks for you. Changes are saved automatically and persist across sessions.
          </CardDescription>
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
                    variant={preferences.theme_mode === mode.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setThemeMode(mode.value)}
                    className="flex items-center gap-2"
                  >
                    {mode.icon}
                    {mode.label}
                  </Button>
                ))}
              </div>
              {preferences.theme_mode === 'system' && (
                <p className="text-xs text-muted-foreground">
                  Currently using: {resolvedTheme === 'dark' ? 'Dark' : 'Light'} mode
                </p>
              )}
            </div>
          )}

          {/* Accent Color */}
          {permissions.can_change_accent && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Accent Color</Label>
              <div className="flex flex-wrap gap-2">
                {presetColors.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setAccentColor(color.value)}
                    className={cn(
                      'w-8 h-8 rounded-full border-2 transition-all',
                      preferences.accent_color === color.value
                        ? 'border-foreground scale-110'
                        : 'border-transparent hover:scale-105'
                    )}
                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Font Size */}
          {permissions.can_change_font_size && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Font Size</Label>
              <div className="flex gap-2">
                {fontSizes.map((size) => (
                  <Button
                    key={size.value}
                    variant={preferences.font_size === size.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFontSize(size.value)}
                    className={cn(
                      size.value === 'small' && 'text-sm',
                      size.value === 'medium' && 'text-base',
                      size.value === 'large' && 'text-lg'
                    )}
                  >
                    {size.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Sidebar */}
          {permissions.can_change_sidebar && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Sidebar Style</Label>
              <div className="flex gap-2">
                <Button
                  variant={preferences.sidebar_mode === 'expanded' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSidebarMode('expanded')}
                  className="flex items-center gap-2"
                >
                  <PanelLeft className="h-4 w-4" />
                  Expanded
                </Button>
                <Button
                  variant={preferences.sidebar_mode === 'compact' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSidebarMode('compact')}
                  className="flex items-center gap-2"
                >
                  <PanelLeftClose className="h-4 w-4" />
                  Compact
                </Button>
              </div>
            </div>
          )}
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
              checked={preferences.reduced_motion}
              onCheckedChange={setReducedMotion}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">High Contrast</Label>
              <p className="text-xs text-muted-foreground">Increase contrast for visibility</p>
            </div>
            <Switch
              checked={preferences.high_contrast}
              onCheckedChange={setHighContrast}
            />
          </div>
        </CardContent>
      </Card>

      {/* Reset */}
      <div className="flex justify-end">
        <Button variant="outline" onClick={resetToDefaults} className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4" />
          Reset to Defaults
        </Button>
      </div>
    </div>
  );
};

export default ProfileAppearanceTab;
