import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Settings2, Save, Shield, Clock, Users, Zap, AlertTriangle, KeyRound } from 'lucide-react';

interface PlatformSettings {
  trial_duration_days: number;
  grace_period_days: number;
  max_users_per_plan: number;
  maintenance_mode: boolean;
  default_addon_visibility: boolean;
  max_ai_credits_per_tenant: number;
  auto_suspend_after_days: number;
  allow_public_signup: boolean;
}

const defaults: PlatformSettings = {
  trial_duration_days: 7,
  grace_period_days: 3,
  max_users_per_plan: 100,
  maintenance_mode: false,
  default_addon_visibility: true,
  max_ai_credits_per_tenant: 1000,
  auto_suspend_after_days: 7,
  allow_public_signup: true,
};

interface SocialProvider {
  id: string;
  provider: string;
  is_enabled: boolean;
  display_name: string;
  display_order: number;
}

const SAPlatformSettings: React.FC = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<PlatformSettings>(defaults);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [socialProviders, setSocialProviders] = useState<SocialProvider[]>([]);
  const [savingProviders, setSavingProviders] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      // Fetch platform settings
      const { data } = await (supabase as any)
        .from('platform_settings')
        .select('*')
        .limit(1)
        .maybeSingle();
      if (data) {
        const d = data as any;
        setSettings({
          trial_duration_days: d.trial_duration_days ?? defaults.trial_duration_days,
          grace_period_days: d.grace_period_days ?? defaults.grace_period_days,
          max_users_per_plan: d.max_users_per_plan ?? defaults.max_users_per_plan,
          maintenance_mode: d.maintenance_mode ?? defaults.maintenance_mode,
          default_addon_visibility: d.default_addon_visibility ?? defaults.default_addon_visibility,
          max_ai_credits_per_tenant: d.max_ai_credits_per_tenant ?? defaults.max_ai_credits_per_tenant,
          auto_suspend_after_days: d.auto_suspend_after_days ?? defaults.auto_suspend_after_days,
          allow_public_signup: d.allow_public_signup ?? defaults.allow_public_signup,
        });
      }

      // Fetch social provider settings
      const { data: provData } = await (supabase as any)
        .from('social_provider_settings')
        .select('*')
        .order('display_order');
      if (provData) {
        setSocialProviders(provData);
      }

      setLoaded(true);
    };
    fetchAll();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    // Upsert into platform_settings
    const { error } = await (supabase as any)
      .from('platform_settings')
      .upsert({
        id: 'global',
        ...settings,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Platform settings saved' });
    }
    setSaving(false);
  };

  const toggleProvider = async (providerId: string, enabled: boolean) => {
    setSavingProviders(true);
    const { error } = await (supabase as any)
      .from('social_provider_settings')
      .update({ is_enabled: enabled, updated_at: new Date().toISOString() })
      .eq('id', providerId);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setSocialProviders(prev =>
        prev.map(p => p.id === providerId ? { ...p, is_enabled: enabled } : p)
      );
      toast({ title: `${enabled ? 'Enabled' : 'Disabled'} provider` });
    }
    setSavingProviders(false);
  };

  const update = (key: keyof PlatformSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings2 className="h-6 w-6" /> Platform Settings
          </h1>
          <p className="text-muted-foreground text-sm">Global platform controls and configurations</p>
        </div>

        {/* Maintenance Mode Warning */}
        {settings.maintenance_mode && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <div>
                  <p className="font-medium text-sm text-destructive">Maintenance Mode is ON</p>
                  <p className="text-xs text-muted-foreground">All tenant users will see a maintenance notice. Only Super Admin can access the platform.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Trial & Billing */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4" /> Trial & Billing</CardTitle>
            <CardDescription>Configure trial and payment grace periods</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Trial Duration (days)</Label>
                <Input type="number" value={settings.trial_duration_days} onChange={e => update('trial_duration_days', Number(e.target.value))} className="mt-1" min={1} max={90} />
              </div>
              <div>
                <Label>Grace Period After Payment Failure (days)</Label>
                <Input type="number" value={settings.grace_period_days} onChange={e => update('grace_period_days', Number(e.target.value))} className="mt-1" min={0} max={30} />
              </div>
            </div>
            <div>
              <Label>Auto-Suspend After (days past due)</Label>
              <Input type="number" value={settings.auto_suspend_after_days} onChange={e => update('auto_suspend_after_days', Number(e.target.value))} className="mt-1 max-w-xs" min={1} max={90} />
              <p className="text-xs text-muted-foreground mt-1">Tenants will be suspended automatically after this many days without payment.</p>
            </div>
          </CardContent>
        </Card>

        {/* User Limits */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> User Limits</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Max Users Per Tenant</Label>
              <Input type="number" value={settings.max_users_per_plan} onChange={e => update('max_users_per_plan', Number(e.target.value))} className="mt-1 max-w-xs" min={1} max={1000} />
            </div>
            <div>
              <Label>Max AI Credits Per Tenant / Month</Label>
              <Input type="number" value={settings.max_ai_credits_per_tenant} onChange={e => update('max_ai_credits_per_tenant', Number(e.target.value))} className="mt-1 max-w-xs" min={0} />
            </div>
          </CardContent>
        </Card>

        {/* Feature Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4" /> Feature Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Show Add-ons by Default</p>
                <p className="text-xs text-muted-foreground">Display all add-on modules in tenant billing view</p>
              </div>
              <Switch checked={settings.default_addon_visibility} onCheckedChange={v => update('default_addon_visibility', v)} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Allow Public Signups</p>
                <p className="text-xs text-muted-foreground">Enable self-service registration on the public website</p>
              </div>
              <Switch checked={settings.allow_public_signup} onCheckedChange={v => update('allow_public_signup', v)} />
            </div>
          </CardContent>
        </Card>

        {/* Maintenance */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Shield className="h-4 w-4" /> Maintenance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Maintenance Mode</p>
                <p className="text-xs text-muted-foreground">When enabled, all tenants see a maintenance page. Super Admin retains access.</p>
              </div>
              <Switch checked={settings.maintenance_mode} onCheckedChange={v => update('maintenance_mode', v)} />
            </div>
          </CardContent>
        </Card>

        {/* Social Login Providers */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><KeyRound className="h-4 w-4" /> Social Login Providers</CardTitle>
            <CardDescription>Enable or disable OAuth login providers globally across the platform</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {socialProviders.map((p, i) => (
              <React.Fragment key={p.id}>
                {i > 0 && <Separator />}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{p.display_name || p.provider}</p>
                    <p className="text-xs text-muted-foreground">
                      Allow users to sign in with {p.display_name || p.provider}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={p.is_enabled ? 'default' : 'secondary'} className="text-xs">
                      {p.is_enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                    <Switch
                      checked={p.is_enabled}
                      onCheckedChange={v => toggleProvider(p.id, v)}
                      disabled={savingProviders}
                    />
                  </div>
                </div>
              </React.Fragment>
            ))}
            {socialProviders.length === 0 && (
              <p className="text-sm text-muted-foreground">No social login providers configured.</p>
            )}
          </CardContent>
        </Card>

        {/* Save */}
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" /> {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </SuperAdminLayout>
  );
};

export default SAPlatformSettings;
