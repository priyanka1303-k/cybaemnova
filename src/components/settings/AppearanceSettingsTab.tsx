import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, ThemeMode, SidebarMode, FontSize, DashboardLayout } from '@/contexts/ThemeContext';
import { 
  useGlobalTheme, 
  useThemePresets, 
  useRoleThemePermissions,
  useUpdateGlobalTheme,
  useUpdatePreset,
  useUpdateRolePermissions,
  useCreatePreset
} from '@/hooks/useThemeSettings';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Sun, 
  Moon, 
  Monitor, 
  PanelLeftClose, 
  PanelLeft, 
  Type, 
  Layout, 
  Palette, 
  RotateCcw,
  Shield,
  Plus,
  Eye,
  Sparkles,
  Accessibility
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ThemeModeSelector: React.FC = () => {
  const { preferences, permissions, setThemeMode, resolvedTheme } = useTheme();
  
  if (!permissions.can_change_theme_mode) return null;
  
  const modes: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <Sun className="h-4 w-4" /> },
    { value: 'dark', label: 'Dark', icon: <Moon className="h-4 w-4" /> },
    { value: 'system', label: 'System', icon: <Monitor className="h-4 w-4" /> },
  ];

  return (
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
  );
};

const SidebarModeSelector: React.FC = () => {
  const { preferences, permissions, setSidebarMode } = useTheme();
  
  if (!permissions.can_change_sidebar) return null;

  return (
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
  );
};

const FontSizeSelector: React.FC = () => {
  const { preferences, permissions, setFontSize } = useTheme();
  
  if (!permissions.can_change_font_size) return null;

  const sizes: { value: FontSize; label: string }[] = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ];

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">Font Size</Label>
      <div className="flex gap-2">
        {sizes.map((size) => (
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
  );
};

const DashboardLayoutSelector: React.FC = () => {
  const { preferences, permissions, setDashboardLayout } = useTheme();
  
  if (!permissions.can_change_dashboard_layout) return null;

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">Dashboard Layout</Label>
      <div className="flex gap-2">
        <Button
          variant={preferences.dashboard_layout === 'visual' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setDashboardLayout('visual')}
          className="flex items-center gap-2"
        >
          <Layout className="h-4 w-4" />
          Visual
        </Button>
        <Button
          variant={preferences.dashboard_layout === 'dense' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setDashboardLayout('dense')}
          className="flex items-center gap-2"
        >
          <Layout className="h-4 w-4 rotate-90" />
          Dense
        </Button>
      </div>
    </div>
  );
};

const AccessibilityOptions: React.FC = () => {
  const { preferences, setReducedMotion, setHighContrast } = useTheme();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm font-medium">Reduced Motion</Label>
          <p className="text-xs text-muted-foreground">Disable animations for accessibility</p>
        </div>
        <Switch
          checked={preferences.reduced_motion}
          onCheckedChange={setReducedMotion}
        />
      </div>
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm font-medium">High Contrast</Label>
          <p className="text-xs text-muted-foreground">Increase contrast for better visibility</p>
        </div>
        <Switch
          checked={preferences.high_contrast}
          onCheckedChange={setHighContrast}
        />
      </div>
    </div>
  );
};

const AccentColorPicker: React.FC = () => {
  const { preferences, permissions, setAccentColor } = useTheme();
  
  if (!permissions.can_change_accent) return null;

  const presetColors = [
    { name: 'Default', value: null, hsl: '264 24.3% 48.8%' },
    { name: 'Blue', value: '210 100% 50%', hsl: '210 100% 50%' },
    { name: 'Green', value: '142 71% 45%', hsl: '142 71% 45%' },
    { name: 'Orange', value: '32 95% 44%', hsl: '32 95% 44%' },
    { name: 'Purple', value: '270 70% 50%', hsl: '270 70% 50%' },
    { name: 'Red', value: '0 84% 60%', hsl: '0 84% 60%' },
  ];

  return (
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
  );
};

const ThemePresetsSection: React.FC = () => {
  const { permissions, updatePreferences } = useTheme();
  const { data: presets, isLoading } = useThemePresets();

  if (!permissions.can_use_presets) return null;

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-32" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  const applyPreset = (preset: typeof presets[number]) => {
    updatePreferences({
      theme_mode: preset.is_dark ? 'dark' : 'light',
      accent_color: preset.accent_color,
    });
  };

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">Quick Presets</Label>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {presets?.filter(p => p.is_enabled).map((preset) => (
          <Card 
            key={preset.id} 
            className="cursor-pointer hover:border-primary transition-colors"
            onClick={() => applyPreset(preset)}
          >
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <div 
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: `hsl(${preset.accent_color})` }}
                />
                <span className="text-sm font-medium">{preset.name}</span>
                {preset.is_system_preset && (
                  <Badge variant="secondary" className="text-xs">Built-in</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{preset.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// Admin-only: Global Theme Settings
const GlobalThemeAdmin: React.FC = () => {
  const { role } = useAuth();
  const { data: globalTheme, isLoading } = useGlobalTheme();
  const updateGlobalTheme = useUpdateGlobalTheme();

  if (role !== 'admin') return null;

  if (isLoading) {
    return <Skeleton className="h-48" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" />
          Global Theme (Admin)
        </CardTitle>
        <CardDescription>
          Configure the default theme applied to all users
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Font Family</Label>
            <Select 
              value={globalTheme?.font_family || 'Inter'}
              onValueChange={(value) => updateGlobalTheme.mutate({ font_family: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Inter">Inter</SelectItem>
                <SelectItem value="Lora">Lora</SelectItem>
                <SelectItem value="Space Mono">Space Mono</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Button Style</Label>
            <Select 
              value={globalTheme?.button_style || 'rounded'}
              onValueChange={(value) => updateGlobalTheme.mutate({ button_style: value as 'rounded' | 'sharp' })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rounded">Rounded</SelectItem>
                <SelectItem value="sharp">Sharp</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Card Style</Label>
            <Select 
              value={globalTheme?.card_style || 'elevated'}
              onValueChange={(value) => updateGlobalTheme.mutate({ card_style: value as 'flat' | 'elevated' })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="elevated">Elevated (Shadows)</SelectItem>
                <SelectItem value="flat">Flat</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>UI Density</Label>
            <Select 
              value={globalTheme?.density || 'comfortable'}
              onValueChange={(value) => updateGlobalTheme.mutate({ density: value as 'compact' | 'comfortable' })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="comfortable">Comfortable</SelectItem>
                <SelectItem value="compact">Compact</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Admin-only: Role Permissions
const RolePermissionsAdmin: React.FC = () => {
  const { role } = useAuth();
  const { data: rolePermissions, isLoading } = useRoleThemePermissions();
  const updatePermissions = useUpdateRolePermissions();

  if (role !== 'admin') return null;

  if (isLoading) {
    return <Skeleton className="h-48" />;
  }

  const roleLabels: Record<string, string> = {
    admin: 'Admin',
    sales_executive: 'Sales Executive',
    delivery: 'Delivery',
    branch_manager: 'Branch Manager',
    client: 'Client',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Role-Based Theme Permissions
        </CardTitle>
        <CardDescription>
          Control what each role can customize
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Role</th>
                <th className="text-center p-2">Theme Mode</th>
                <th className="text-center p-2">Accent Color</th>
                <th className="text-center p-2">Sidebar</th>
                <th className="text-center p-2">Font Size</th>
                <th className="text-center p-2">Dashboard</th>
                <th className="text-center p-2">Presets</th>
              </tr>
            </thead>
            <tbody>
              {rolePermissions?.map((perm) => (
                <tr key={perm.id} className="border-b">
                  <td className="p-2 font-medium">{roleLabels[perm.role] || perm.role}</td>
                  <td className="text-center p-2">
                    <Switch
                      checked={perm.can_change_theme_mode}
                      onCheckedChange={(checked) => 
                        updatePermissions.mutate({ id: perm.id, can_change_theme_mode: checked })
                      }
                    />
                  </td>
                  <td className="text-center p-2">
                    <Switch
                      checked={perm.can_change_accent}
                      onCheckedChange={(checked) => 
                        updatePermissions.mutate({ id: perm.id, can_change_accent: checked })
                      }
                    />
                  </td>
                  <td className="text-center p-2">
                    <Switch
                      checked={perm.can_change_sidebar}
                      onCheckedChange={(checked) => 
                        updatePermissions.mutate({ id: perm.id, can_change_sidebar: checked })
                      }
                    />
                  </td>
                  <td className="text-center p-2">
                    <Switch
                      checked={perm.can_change_font_size}
                      onCheckedChange={(checked) => 
                        updatePermissions.mutate({ id: perm.id, can_change_font_size: checked })
                      }
                    />
                  </td>
                  <td className="text-center p-2">
                    <Switch
                      checked={perm.can_change_dashboard_layout}
                      onCheckedChange={(checked) => 
                        updatePermissions.mutate({ id: perm.id, can_change_dashboard_layout: checked })
                      }
                    />
                  </td>
                  <td className="text-center p-2">
                    <Switch
                      checked={perm.can_use_presets}
                      onCheckedChange={(checked) => 
                        updatePermissions.mutate({ id: perm.id, can_use_presets: checked })
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

// Admin-only: Manage Presets
const ManagePresetsAdmin: React.FC = () => {
  const { role } = useAuth();
  const { data: presets, isLoading } = useThemePresets();
  const updatePreset = useUpdatePreset();
  const createPreset = useCreatePreset();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newPreset, setNewPreset] = useState({
    name: '',
    description: '',
    preset_key: '',
    primary_color: '266 4% 20.8%',
    secondary_color: '248 0.7% 96.8%',
    accent_color: '264 24.3% 48.8%',
    is_dark: false,
  });

  if (role !== 'admin') return null;

  if (isLoading) {
    return <Skeleton className="h-48" />;
  }

  const handleCreate = () => {
    createPreset.mutate({
      ...newPreset,
      font_family: 'Inter',
      is_system_preset: false,
      is_enabled: true,
      created_by: null,
    });
    setIsCreateOpen(false);
    setNewPreset({
      name: '',
      description: '',
      preset_key: '',
      primary_color: '266 4% 20.8%',
      secondary_color: '248 0.7% 96.8%',
      accent_color: '264 24.3% 48.8%',
      is_dark: false,
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Theme Presets
            </CardTitle>
            <CardDescription>
              Manage available theme presets
            </CardDescription>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Preset
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Theme Preset</DialogTitle>
                <DialogDescription>Add a new theme preset for users</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input 
                    value={newPreset.name}
                    onChange={(e) => setNewPreset({ ...newPreset, name: e.target.value })}
                    placeholder="My Custom Theme"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Key (unique identifier)</Label>
                  <Input 
                    value={newPreset.preset_key}
                    onChange={(e) => setNewPreset({ ...newPreset, preset_key: e.target.value.toLowerCase().replace(/\s/g, '-') })}
                    placeholder="my-custom-theme"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input 
                    value={newPreset.description}
                    onChange={(e) => setNewPreset({ ...newPreset, description: e.target.value })}
                    placeholder="A beautiful custom theme"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={newPreset.is_dark}
                    onCheckedChange={(checked) => setNewPreset({ ...newPreset, is_dark: checked })}
                  />
                  <Label>Dark Mode Preset</Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button onClick={handleCreate}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {presets?.map((preset) => (
            <div key={preset.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div 
                  className="w-6 h-6 rounded-full"
                  style={{ backgroundColor: `hsl(${preset.accent_color})` }}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{preset.name}</span>
                    {preset.is_system_preset && (
                      <Badge variant="secondary" className="text-xs">System</Badge>
                    )}
                    {preset.is_dark && (
                      <Badge variant="outline" className="text-xs">Dark</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{preset.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={preset.is_enabled}
                  onCheckedChange={(checked) => 
                    updatePreset.mutate({ id: preset.id, is_enabled: checked })
                  }
                  disabled={preset.is_system_preset}
                />
                <span className="text-xs text-muted-foreground">
                  {preset.is_enabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const AppearanceSettingsTab: React.FC = () => {
  const { role } = useAuth();
  const { resetToDefaults, isLoading } = useTheme();
  const isAdmin = role === 'admin';

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="personal">
        <TabsList>
          <TabsTrigger value="personal" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            My Preferences
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="global" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Global Settings
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="permissions" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Role Permissions
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="personal" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Personal Preferences</CardTitle>
                  <CardDescription>
                    Customize how the app looks and feels for you
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={resetToDefaults}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset to Defaults
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ThemeModeSelector />
              <AccentColorPicker />
              <div className="grid gap-6 md:grid-cols-2">
                <SidebarModeSelector />
                <FontSizeSelector />
              </div>
              <DashboardLayoutSelector />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Accessibility className="h-5 w-5" />
                Accessibility
              </CardTitle>
              <CardDescription>
                Settings to improve usability
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AccessibilityOptions />
            </CardContent>
          </Card>

          <ThemePresetsSection />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="global" className="space-y-6 mt-6">
            <GlobalThemeAdmin />
            <ManagePresetsAdmin />
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="permissions" className="space-y-6 mt-6">
            <RolePermissionsAdmin />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AppearanceSettingsTab;
