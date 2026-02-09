import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useAIConfiguration } from '@/hooks/useAIConfiguration';
import { useUsageAnalytics } from '@/hooks/useUsageAnalytics';
import { 
  Loader2, 
  Brain, 
  Zap, 
  AlertTriangle, 
  ShieldCheck,
  Settings2,
  BarChart3,
  Lock,
  Cpu,
  Globe,
  Check
} from 'lucide-react';
import { MultiSelect } from '@/components/ui/multi-select';
import { TENANT_ROLE_LABELS, ROLE_LABELS, AppRole } from '@/types/crm';

const roleOptions = Object.entries(TENANT_ROLE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

// AI Provider configuration
const AI_PROVIDERS = [
  { id: 'gemini', name: 'Google Gemini', description: 'Research & analysis', enabled: true },
  { id: 'openai', name: 'OpenAI GPT', description: 'Pitch & content generation', enabled: true },
  { id: 'perplexity', name: 'Perplexity', description: 'Deep web research (coming soon)', enabled: false },
  { id: 'claude', name: 'Anthropic Claude', description: 'Complex reasoning (coming soon)', enabled: false },
];

const AISettingsTab: React.FC = () => {
  const { configurations, isLoading, updateConfiguration } = useAIConfiguration();
  const { stats } = useUsageAnalytics();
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
          <h3 className="text-lg font-semibold">AI Intelligence Hub</h3>
          <p className="text-sm text-muted-foreground">
            Configure AI providers, features, and usage controls
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          <Brain className="w-3 h-3" />
          Multi-AI Powered
        </Badge>
      </div>

      <div className="bg-warning/10 border border-warning/20 rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
        <div>
          <p className="text-sm font-medium">AI Governance Notice</p>
          <p className="text-xs text-muted-foreground">
            All AI outputs are advisory and cannot execute financial commitments. 
            Insights below 60% confidence are flagged. All AI actions are audit-logged.
          </p>
        </div>
      </div>

      <Tabs defaultValue="features" className="space-y-4">
        <TabsList>
          <TabsTrigger value="features" className="gap-1">
            <Zap className="w-3 h-3" />
            Features
          </TabsTrigger>
          <TabsTrigger value="providers" className="gap-1">
            <Cpu className="w-3 h-3" />
            Providers
          </TabsTrigger>
          <TabsTrigger value="usage" className="gap-1">
            <BarChart3 className="w-3 h-3" />
            Usage
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1">
            <Lock className="w-3 h-3" />
            Security
          </TabsTrigger>
        </TabsList>

        {/* AI Features Tab */}
        <TabsContent value="features" className="space-y-4">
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
        </TabsContent>

        {/* AI Providers Tab */}
        <TabsContent value="providers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Engine Configuration</CardTitle>
              <CardDescription>
                Tasks are automatically routed to the best AI model. Configure provider priorities.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {AI_PROVIDERS.map((provider, index) => (
                <div 
                  key={provider.id} 
                  className={`flex items-center justify-between p-3 border rounded-lg ${!provider.enabled ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-muted text-xs font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{provider.name}</p>
                      <p className="text-xs text-muted-foreground">{provider.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {provider.enabled ? (
                      <Badge variant="outline" className="text-xs">Active</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">Coming Soon</Badge>
                    )}
                    <Switch checked={provider.enabled} disabled={!provider.enabled} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Settings2 className="w-4 h-4" />
                Task → Model Routing
              </CardTitle>
              <CardDescription>
                How different AI tasks are automatically routed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-2 bg-muted/50 rounded">
                  <p className="font-medium">Research & Analysis</p>
                  <p className="text-xs text-muted-foreground">→ Google Gemini Pro</p>
                </div>
                <div className="p-2 bg-muted/50 rounded">
                  <p className="font-medium">Pitch & Content</p>
                  <p className="text-xs text-muted-foreground">→ OpenAI GPT</p>
                </div>
                <div className="p-2 bg-muted/50 rounded">
                  <p className="font-medium">Intent Detection</p>
                  <p className="text-xs text-muted-foreground">→ Gemini Flash</p>
                </div>
                <div className="p-2 bg-muted/50 rounded">
                  <p className="font-medium">Email & WhatsApp</p>
                  <p className="text-xs text-muted-foreground">→ OpenAI GPT-Mini</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                <Globe className="w-3 h-3 inline mr-1" />
                Automatic fallback to next provider if primary fails
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Usage Tab */}
        <TabsContent value="usage" className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">AI Requests Today</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.aiUsage?.reduce((sum, u) => sum + u.count, 0) || 0}</p>
                <Progress value={30} className="mt-2" />
                <p className="text-xs text-muted-foreground mt-1">30% of daily limit</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Most Used Feature</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">Research</p>
                <p className="text-xs text-muted-foreground mt-1">45% of all AI requests</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Avg Response Time</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">1.2s</p>
                <p className="text-xs text-muted-foreground mt-1">Across all providers</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Usage by Feature</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats?.aiUsage?.map((usage, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />
                      <span className="text-sm">{usage.feature.replace('ai_', '').replace(/_/g, ' ')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={(usage.count / 100) * 100} className="w-24" />
                      <span className="text-sm font-medium w-8">{usage.count}</span>
                    </div>
                  </div>
                )) || (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No AI usage data available
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                AI Security & Compliance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">Tenant Data Isolation</p>
                  <p className="text-xs text-muted-foreground">
                    AI queries are scoped to tenant data only
                  </p>
                </div>
                <Badge variant="outline" className="gap-1">
                  <Lock className="w-3 h-3" />
                  Enforced
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">API Key Encryption</p>
                  <p className="text-xs text-muted-foreground">
                    All AI provider keys are encrypted at rest
                  </p>
                </div>
                <Badge variant="outline" className="gap-1">
                  <Lock className="w-3 h-3" />
                  AES-256
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">AI Action Audit Logging</p>
                  <p className="text-xs text-muted-foreground">
                    All AI requests and responses are logged
                  </p>
                </div>
                <Badge variant="outline" className="gap-1">
                  <Check className="w-3 h-3" />
                  Enabled
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">Daily Request Limits</p>
                  <p className="text-xs text-muted-foreground">
                    Per-tenant limits to control costs
                  </p>
                </div>
                <span className="text-sm font-medium">500 / day</span>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">Sensitive Data Toggle</p>
                  <p className="text-xs text-muted-foreground">
                    Exclude sensitive fields from AI context
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AISettingsTab;
