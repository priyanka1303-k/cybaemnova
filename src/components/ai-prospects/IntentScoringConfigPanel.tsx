import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Settings2,
  Linkedin,
  Briefcase,
  Globe,
  Save,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { useUnifiedIntent, IntentScoringConfig } from '@/hooks/useUnifiedIntent';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

const IntentScoringConfigPanel: React.FC = () => {
  const { toast } = useToast();
  const { scoringConfig, isLoadingConfig, updateConfig, isUpdatingConfig } = useUnifiedIntent();
  
  const [localConfig, setLocalConfig] = useState<Partial<IntentScoringConfig>>({});
  const [hasChanges, setHasChanges] = useState(false);

  const config = { ...scoringConfig, ...localConfig };

  const handleWeightChange = (key: keyof IntentScoringConfig, value: number) => {
    // Ensure weights sum to 100 for main categories
    const mainWeights = ['linkedin_weight', 'job_portal_weight', 'website_weight'];
    
    if (mainWeights.includes(key)) {
      const otherKeys = mainWeights.filter(k => k !== key) as (keyof IntentScoringConfig)[];
      const currentTotal = otherKeys.reduce((sum, k) => sum + (config[k] as number || 0), 0);
      const maxValue = 100 - currentTotal;
      value = Math.min(value, maxValue);
    }

    setLocalConfig(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    updateConfig(localConfig);
    setHasChanges(false);
  };

  const handleReset = () => {
    setLocalConfig({});
    setHasChanges(false);
  };

  if (isLoadingConfig) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-primary" />
              Intent Scoring Configuration
            </CardTitle>
            <CardDescription className="mt-1">
              Configure signal weights and thresholds
            </CardDescription>
          </div>
          {hasChanges && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleReset} disabled={isUpdatingConfig}>
                <RotateCcw className="w-3 h-3 mr-1" />
                Reset
              </Button>
              <Button size="sm" onClick={handleSave} disabled={isUpdatingConfig}>
                <Save className="w-3 h-3 mr-1" />
                Save
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main Signal Weights */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Signal Category Weights</p>
            <Badge variant="outline" className="text-xs">
              Total: {(config.linkedin_weight || 40) + (config.job_portal_weight || 35) + (config.website_weight || 25)}%
            </Badge>
          </div>
          
          {/* LinkedIn Weight */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-[#0A66C2]" />
                <Label className="text-sm">LinkedIn Signals</Label>
              </div>
              <span className="text-sm font-medium">{config.linkedin_weight || 40}%</span>
            </div>
            <Slider
              value={[config.linkedin_weight || 40]}
              onValueChange={([v]) => handleWeightChange('linkedin_weight', v)}
              max={100}
              step={5}
              className="w-full"
            />
          </div>

          {/* Job Portal Weight */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-purple-600" />
                <Label className="text-sm">Job Portal Signals</Label>
              </div>
              <span className="text-sm font-medium">{config.job_portal_weight || 35}%</span>
            </div>
            <Slider
              value={[config.job_portal_weight || 35]}
              onValueChange={([v]) => handleWeightChange('job_portal_weight', v)}
              max={100}
              step={5}
              className="w-full"
            />
          </div>

          {/* Website Weight */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-green-600" />
                <Label className="text-sm">Website Signals</Label>
              </div>
              <span className="text-sm font-medium">{config.website_weight || 25}%</span>
            </div>
            <Slider
              value={[config.website_weight || 25]}
              onValueChange={([v]) => handleWeightChange('website_weight', v)}
              max={100}
              step={5}
              className="w-full"
            />
          </div>
        </div>

        <Separator />

        {/* Intent Thresholds */}
        <div className="space-y-4">
          <p className="text-sm font-medium">Intent Level Thresholds</p>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs flex items-center gap-1">
                🔥 HOT Threshold
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={config.hot_threshold || 80}
                  onChange={(e) => handleWeightChange('hot_threshold', parseInt(e.target.value) || 80)}
                  min={50}
                  max={100}
                  className="w-20"
                />
                <span className="text-xs text-muted-foreground">and above</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs flex items-center gap-1">
                🌡️ WARM Threshold
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={config.warm_threshold || 50}
                  onChange={(e) => handleWeightChange('warm_threshold', parseInt(e.target.value) || 50)}
                  min={20}
                  max={79}
                  className="w-20"
                />
                <span className="text-xs text-muted-foreground">to {(config.hot_threshold || 80) - 1}</span>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Sub-signal Weights */}
        <div className="space-y-4">
          <p className="text-sm font-medium">LinkedIn Sub-signals</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'linkedin_hiring_weight' as const, label: 'Hiring Activity', default: 40 },
              { key: 'linkedin_growth_weight' as const, label: 'Employee Growth', default: 25 },
              { key: 'linkedin_role_change_weight' as const, label: 'Role Changes', default: 20 },
              { key: 'linkedin_activity_weight' as const, label: 'Company Activity', default: 15 },
            ].map(item => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">{item.label}</Label>
                  <span className="text-xs font-medium">{config[item.key] || item.default}%</span>
                </div>
                <Slider
                  value={[config[item.key] || item.default]}
                  onValueChange={([v]) => handleWeightChange(item.key, v)}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-medium">Job Portal Sub-signals</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'job_it_manager_weight' as const, label: 'IT Manager Roles', default: 30 },
              { key: 'job_devops_weight' as const, label: 'DevOps Roles', default: 25 },
              { key: 'job_cloud_weight' as const, label: 'Cloud Roles', default: 25 },
              { key: 'job_security_weight' as const, label: 'Security Roles', default: 20 },
            ].map(item => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">{item.label}</Label>
                  <span className="text-xs font-medium">{config[item.key] || item.default}%</span>
                </div>
                <Slider
                  value={[config[item.key] || item.default]}
                  onValueChange={([v]) => handleWeightChange(item.key, v)}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-medium">Website Sub-signals</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'website_service_page_weight' as const, label: 'Service Page Views', default: 30 },
              { key: 'website_pricing_weight' as const, label: 'Pricing Page Views', default: 35 },
              { key: 'website_frequency_weight' as const, label: 'Visit Frequency', default: 20 },
              { key: 'website_form_abandon_weight' as const, label: 'Form Abandonment', default: 15 },
            ].map(item => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">{item.label}</Label>
                  <span className="text-xs font-medium">{config[item.key] || item.default}%</span>
                </div>
                <Slider
                  value={[config[item.key] || item.default]}
                  onValueChange={([v]) => handleWeightChange(item.key, v)}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default IntentScoringConfigPanel;
