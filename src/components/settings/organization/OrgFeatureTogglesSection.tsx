import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Zap, Brain, Webhook, Bell, Users, Lock } from 'lucide-react';
import { OrgSettings } from '@/hooks/useOrganizationProfile';

interface ToggleItem {
  key: keyof OrgSettings;
  label: string;
  desc: string;
  icon: React.ReactNode;
  requiredPlan?: string;
}

const TOGGLES: ToggleItem[] = [
  { key: 'enable_workflows', label: 'Workflow Engine', desc: 'Automate actions based on CRM triggers and conditions', icon: <Zap className="h-4 w-4 text-amber-500" />, requiredPlan: 'growth' },
  { key: 'enable_ai', label: 'AI Features', desc: 'Deal coach, lead scoring, revenue forecasting, and more', icon: <Brain className="h-4 w-4 text-purple-500" />, requiredPlan: 'growth' },
  { key: 'enable_integrations', label: 'Integrations', desc: 'Zoho, QuickBooks, Razorpay, Gmail, and third-party apps', icon: <Webhook className="h-4 w-4 text-blue-500" />, requiredPlan: 'starter' },
  { key: 'enable_notifications', label: 'Notifications', desc: 'Email, SMS, WhatsApp, and in-app notification delivery', icon: <Bell className="h-4 w-4 text-green-500" />, requiredPlan: 'starter' },
  { key: 'enable_partner_portal', label: 'Partner Portal', desc: 'Allow lead partners to submit and track their leads', icon: <Users className="h-4 w-4 text-rose-500" />, requiredPlan: 'enterprise' },
];

const PLAN_HIERARCHY = { starter: 0, growth: 1, enterprise: 2 };

interface Props {
  settings: Partial<OrgSettings>;
  onChange: (data: Partial<OrgSettings>) => void;
  onSave: () => void;
  isSaving: boolean;
  isAdmin: boolean;
  plan: string;
}

export const OrgFeatureTogglesSection: React.FC<Props> = ({
  settings, onChange, onSave, isSaving, isAdmin, plan,
}) => {
  const planLevel = PLAN_HIERARCHY[plan as keyof typeof PLAN_HIERARCHY] ?? 0;

  const isFeatureAllowed = (requiredPlan?: string) => {
    if (!requiredPlan) return true;
    return planLevel >= (PLAN_HIERARCHY[requiredPlan as keyof typeof PLAN_HIERARCHY] ?? 0);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Feature Toggles
          </CardTitle>
          <CardDescription>Enable or disable platform features for your organisation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {TOGGLES.map(toggle => {
            const allowed = isFeatureAllowed(toggle.requiredPlan);
            const checked = allowed ? (settings[toggle.key] as boolean ?? true) : false;

            return (
              <div key={toggle.key} className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${!allowed ? 'opacity-60 bg-muted/30' : 'hover:bg-muted/20'}`}>
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{toggle.icon}</div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Label className="font-medium cursor-pointer">{toggle.label}</Label>
                      {toggle.requiredPlan && (
                        <Badge variant={allowed ? 'secondary' : 'outline'} className="text-xs capitalize">
                          {allowed ? toggle.requiredPlan : <><Lock className="h-2.5 w-2.5 mr-1" />{toggle.requiredPlan}</>}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{toggle.desc}</p>
                  </div>
                </div>
                <Switch
                  checked={checked}
                  disabled={!isAdmin || !allowed}
                  onCheckedChange={val => onChange({ [toggle.key]: val })}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Feature Toggles
          </Button>
        </div>
      )}
    </div>
  );
};
