import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useAdvancedIncentives } from '@/hooks/useAdvancedIncentives';
import { Settings, Shield, Calculator, Clock, AlertTriangle, Loader2, Save } from 'lucide-react';

export const GlobalIncentiveSettings: React.FC = () => {
  const { globalConfig, updateGlobalConfig, isAdmin, isLoading } = useAdvancedIncentives();
  const [editedConfigs, setEditedConfigs] = useState<Record<string, Record<string, unknown>>>({});
  const [saving, setSaving] = useState(false);

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Admin access required to manage global settings</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const getConfigValue = (key: string): Record<string, unknown> => {
    if (editedConfigs[key]) return editedConfigs[key];
    const config = globalConfig.find(c => c.config_key === key);
    return (config?.config_value as Record<string, unknown>) || {};
  };

  const updateLocalConfig = (key: string, field: string, value: unknown) => {
    const current = getConfigValue(key);
    setEditedConfigs(prev => ({
      ...prev,
      [key]: { ...current, [field]: value }
    }));
  };

  const handleSave = async (configKey: string) => {
    if (!editedConfigs[configKey]) return;
    setSaving(true);
    try {
      await updateGlobalConfig.mutateAsync({
        configKey,
        configValue: editedConfigs[configKey]
      });
      setEditedConfigs(prev => {
        const next = { ...prev };
        delete next[configKey];
        return next;
      });
    } finally {
      setSaving(false);
    }
  };

  const approvalFlow = getConfigValue('approval_flow') as { enabled?: boolean; require_branch_manager?: boolean; require_admin?: boolean };
  const eligibilityRules = getConfigValue('eligibility_rules') as { require_active_status?: boolean; require_payment_received?: boolean; exclude_cancelled?: boolean; exclude_refunded?: boolean };
  const calculationTiming = getConfigValue('calculation_timing') as { auto_calculate?: boolean; calculate_on_closure?: boolean; recalculate_on_payment?: boolean };
  const maxLimits = getConfigValue('max_incentive_limits') as { max_percentage?: number; max_monthly_cap?: number };

  return (
    <div className="space-y-6">
      {/* Approval Flow */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Approval Workflow
          </CardTitle>
          <CardDescription>Configure incentive approval process</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Enable Approval Workflow</Label>
              <p className="text-sm text-muted-foreground">Require approvals before payout</p>
            </div>
            <Switch
              checked={approvalFlow.enabled ?? true}
              onCheckedChange={(checked) => updateLocalConfig('approval_flow', 'enabled', checked)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Require Branch Manager Approval</Label>
              <p className="text-sm text-muted-foreground">First level approval</p>
            </div>
            <Switch
              checked={approvalFlow.require_branch_manager ?? true}
              onCheckedChange={(checked) => updateLocalConfig('approval_flow', 'require_branch_manager', checked)}
              disabled={!approvalFlow.enabled}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>Require Admin Final Approval</Label>
              <p className="text-sm text-muted-foreground">Final approval before payout</p>
            </div>
            <Switch
              checked={approvalFlow.require_admin ?? true}
              onCheckedChange={(checked) => updateLocalConfig('approval_flow', 'require_admin', checked)}
              disabled={!approvalFlow.enabled}
            />
          </div>
          {editedConfigs['approval_flow'] && (
            <Button onClick={() => handleSave('approval_flow')} disabled={saving} size="sm">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Eligibility Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Eligibility Rules
          </CardTitle>
          <CardDescription>Global rules for incentive eligibility</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Require Active Employment Status</Label>
              <p className="text-sm text-muted-foreground">Only active employees earn incentives</p>
            </div>
            <Switch
              checked={eligibilityRules.require_active_status ?? true}
              onCheckedChange={(checked) => updateLocalConfig('eligibility_rules', 'require_active_status', checked)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Require Payment Received</Label>
              <p className="text-sm text-muted-foreground">Count only paid deals for incentives</p>
            </div>
            <Switch
              checked={eligibilityRules.require_payment_received ?? true}
              onCheckedChange={(checked) => updateLocalConfig('eligibility_rules', 'require_payment_received', checked)}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>Exclude Cancelled Deals</Label>
              <p className="text-sm text-muted-foreground">Cancelled deals don't count</p>
            </div>
            <Switch
              checked={eligibilityRules.exclude_cancelled ?? true}
              onCheckedChange={(checked) => updateLocalConfig('eligibility_rules', 'exclude_cancelled', checked)}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>Exclude Refunded Deals</Label>
              <p className="text-sm text-muted-foreground">Refunded deals are deducted</p>
            </div>
            <Switch
              checked={eligibilityRules.exclude_refunded ?? true}
              onCheckedChange={(checked) => updateLocalConfig('eligibility_rules', 'exclude_refunded', checked)}
            />
          </div>
          {editedConfigs['eligibility_rules'] && (
            <Button onClick={() => handleSave('eligibility_rules')} disabled={saving} size="sm">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Calculation Timing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Calculation Timing
          </CardTitle>
          <CardDescription>When incentives are calculated</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Auto-Calculate Incentives</Label>
              <p className="text-sm text-muted-foreground">Automatically calculate on triggers</p>
            </div>
            <Switch
              checked={calculationTiming.auto_calculate ?? true}
              onCheckedChange={(checked) => updateLocalConfig('calculation_timing', 'auto_calculate', checked)}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>Calculate on Deal Closure</Label>
              <p className="text-sm text-muted-foreground">Trigger when deal is closed</p>
            </div>
            <Switch
              checked={calculationTiming.calculate_on_closure ?? true}
              onCheckedChange={(checked) => updateLocalConfig('calculation_timing', 'calculate_on_closure', checked)}
              disabled={!calculationTiming.auto_calculate}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>Recalculate on Payment</Label>
              <p className="text-sm text-muted-foreground">Update when payment is received</p>
            </div>
            <Switch
              checked={calculationTiming.recalculate_on_payment ?? true}
              onCheckedChange={(checked) => updateLocalConfig('calculation_timing', 'recalculate_on_payment', checked)}
              disabled={!calculationTiming.auto_calculate}
            />
          </div>
          {editedConfigs['calculation_timing'] && (
            <Button onClick={() => handleSave('calculation_timing')} disabled={saving} size="sm">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Maximum Limits */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Maximum Limits
            <Badge variant="outline" className="ml-2">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Safety
            </Badge>
          </CardTitle>
          <CardDescription>Set maximum incentive caps</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Max Incentive Percentage</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  type="number"
                  value={maxLimits.max_percentage ?? 25}
                  onChange={(e) => updateLocalConfig('max_incentive_limits', 'max_percentage', Number(e.target.value))}
                  className="w-24"
                />
                <span className="text-muted-foreground">%</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Branch cannot exceed this</p>
            </div>
            <div>
              <Label>Max Monthly Cap</Label>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-muted-foreground">₹</span>
                <Input
                  type="number"
                  value={maxLimits.max_monthly_cap ?? 100000}
                  onChange={(e) => updateLocalConfig('max_incentive_limits', 'max_monthly_cap', Number(e.target.value))}
                  className="w-32"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">Per user per month</p>
            </div>
          </div>
          {editedConfigs['max_incentive_limits'] && (
            <Button onClick={() => handleSave('max_incentive_limits')} disabled={saving} size="sm">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default GlobalIncentiveSettings;
