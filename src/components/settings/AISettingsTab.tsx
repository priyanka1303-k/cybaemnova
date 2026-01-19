import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAIConfiguration } from '@/hooks/useAIConfiguration';
import { Loader2, Brain, Zap, AlertTriangle, ShieldCheck } from 'lucide-react';
import { MultiSelect } from '@/components/ui/multi-select';
import { ROLE_LABELS, AppRole } from '@/types/crm';

const roleOptions = Object.entries(ROLE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const AISettingsTab: React.FC = () => {
  const { configurations, isLoading, updateConfiguration } = useAIConfiguration();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{
    confidence_threshold: number;
    visible_to_roles: string[];
  }>({ confidence_threshold: 0.6, visible_to_roles: [] });

  const handleToggle = (id: string, currentValue: boolean) => {
    updateConfiguration.mutate({ id, is_enabled: !currentValue });
  };

  const handleEdit = (config: typeof configurations[0]) => {
    setEditingId(config.id);
    setEditValues({
      confidence_threshold: config.confidence_threshold,
      visible_to_roles: config.visible_to_roles,
    });
  };

  const handleSave = (id: string) => {
    updateConfiguration.mutate({
      id,
      confidence_threshold: editValues.confidence_threshold,
      visible_to_roles: editValues.visible_to_roles as AppRole[],
    });
    setEditingId(null);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">AI Intelligence Configuration</h3>
          <p className="text-sm text-muted-foreground">
            Control AI features, confidence thresholds, and visibility
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          <Brain className="w-3 h-3" />
          Advisory Only
        </Badge>
      </div>

      <div className="bg-warning/10 border border-warning/20 rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
        <div>
          <p className="text-sm font-medium">AI Governance Notice</p>
          <p className="text-xs text-muted-foreground">
            All AI outputs are advisory and cannot execute financial commitments. 
            Insights below 60% confidence are flagged as "Low Confidence".
            All AI actions are audit-logged.
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {configurations.map((config) => (
          <Card key={config.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${config.is_enabled ? 'bg-primary/10' : 'bg-muted'}`}>
                    <Zap className={`w-5 h-5 ${config.is_enabled ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>
                  <div>
                    <CardTitle className="text-base">{config.feature_name}</CardTitle>
                    <CardDescription className="text-xs">{config.description}</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={config.is_enabled}
                  onCheckedChange={() => handleToggle(config.id, config.is_enabled)}
                />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {editingId === config.id ? (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label className="text-xs">
                      Confidence Threshold: {(editValues.confidence_threshold * 100).toFixed(0)}%
                    </Label>
                    <Slider
                      value={[editValues.confidence_threshold * 100]}
                      onValueChange={([v]) => setEditValues({ ...editValues, confidence_threshold: v / 100 })}
                      min={30}
                      max={90}
                      step={5}
                    />
                    <p className="text-xs text-muted-foreground">
                      Insights below this threshold will show a "Low Confidence" warning
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">Visible to Roles</Label>
                    <MultiSelect
                      options={roleOptions}
                      selected={editValues.visible_to_roles}
                      onChange={(vals) => setEditValues({ ...editValues, visible_to_roles: vals })}
                      placeholder="Select roles"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleSave(config.id)}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      Threshold: {(config.confidence_threshold * 100).toFixed(0)}%
                    </span>
                    <span>
                      Visible to: {config.visible_to_roles.map(r => ROLE_LABELS[r as AppRole] || r).join(', ')}
                    </span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => handleEdit(config)}>
                    Configure
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AISettingsTab;
