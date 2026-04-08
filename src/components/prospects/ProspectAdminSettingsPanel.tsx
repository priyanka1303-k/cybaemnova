import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProspectAdminSettings } from '@/hooks/useProspectAdminSettings';
import { Save, Plus, Trash2, Loader2, Settings, Tag, BarChart3, Zap, Globe } from 'lucide-react';

const SIGNAL_LABELS: Record<string, string> = {
  requirement_posted: 'Requirement Posted',
  hiring_signal: 'Hiring Signal',
  running_ads: 'Running Ads',
  weak_online_presence: 'Weak Online Presence',
  website_visit: 'Website Visit',
  social_engagement: 'Social Engagement',
  form_submission: 'Form Submission',
};

const SOURCE_LABELS: Record<string, { name: string; icon: string }> = {
  indiamart: { name: 'IndiaMART', icon: '🏪' },
  justdial: { name: 'Justdial', icon: '📞' },
  sulekha: { name: 'Sulekha', icon: '📋' },
  linkedin: { name: 'LinkedIn', icon: '💼' },
  job_portals: { name: 'Job Portals', icon: '👥' },
};

const ProspectAdminSettingsPanel: React.FC = () => {
  const { settings, isLoading, upsertSettings, isSaving } = useProspectAdminSettings();

  const [keywordMappings, setKeywordMappings] = useState<Record<string, string>>({});
  const [scoringRules, setScoringRules] = useState<Record<string, number>>({});
  const [intentThresholds, setIntentThresholds] = useState({ hot: 80, warm: 50, cold: 0 });
  const [autoConversionEnabled, setAutoConversionEnabled] = useState(false);
  const [autoConversionThreshold, setAutoConversionThreshold] = useState(80);
  const [enabledSources, setEnabledSources] = useState<string[]>([]);
  const [newKeywords, setNewKeywords] = useState('');
  const [newServiceType, setNewServiceType] = useState('');

  useEffect(() => {
    if (settings) {
      setKeywordMappings(settings.keyword_mappings || {});
      setScoringRules(settings.scoring_rules || {});
      setIntentThresholds(settings.intent_thresholds || { hot: 80, warm: 50, cold: 0 });
      setAutoConversionEnabled(settings.auto_conversion_enabled || false);
      setAutoConversionThreshold(settings.auto_conversion_threshold || 80);
      setEnabledSources(settings.enabled_sources || []);
    }
  }, [settings]);

  const handleSave = () => {
    upsertSettings({
      keyword_mappings: keywordMappings,
      scoring_rules: scoringRules,
      intent_thresholds: intentThresholds,
      auto_conversion_enabled: autoConversionEnabled,
      auto_conversion_threshold: autoConversionThreshold,
      enabled_sources: enabledSources,
    });
  };

  const addKeywordMapping = () => {
    if (newKeywords.trim() && newServiceType.trim()) {
      setKeywordMappings(prev => ({ ...prev, [newKeywords.trim()]: newServiceType.trim() }));
      setNewKeywords('');
      setNewServiceType('');
    }
  };

  const removeKeywordMapping = (key: string) => {
    setKeywordMappings(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleSource = (source: string) => {
    setEnabledSources(prev =>
      prev.includes(source) ? prev.filter(s => s !== source) : [...prev, source]
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold">Prospect Admin Settings</h2>
        </div>
        <Button onClick={handleSave} disabled={isSaving} size="sm">
          {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save All Settings
        </Button>
      </div>

      <Tabs defaultValue="keywords" className="space-y-4">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="keywords"><Tag className="w-4 h-4 mr-1" />Keyword Mapping</TabsTrigger>
          <TabsTrigger value="scoring"><BarChart3 className="w-4 h-4 mr-1" />Scoring Rules</TabsTrigger>
          <TabsTrigger value="conversion"><Zap className="w-4 h-4 mr-1" />Auto-Conversion</TabsTrigger>
          <TabsTrigger value="sources"><Globe className="w-4 h-4 mr-1" />Sources</TabsTrigger>
        </TabsList>

        {/* Keyword Mapping */}
        <TabsContent value="keywords" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Keyword → Service Type Mapping</CardTitle>
              <p className="text-xs text-muted-foreground">Map keywords to auto-detect service types from prospect data.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(keywordMappings).map(([keywords, serviceType]) => (
                <div key={keywords} className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 border border-border/50">
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap gap-1">
                      {keywords.split(',').map(k => (
                        <Badge key={k} variant="secondary" className="text-[10px]">{k.trim()}</Badge>
                      ))}
                    </div>
                    <p className="text-sm font-medium text-foreground">→ {serviceType}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => removeKeywordMapping(keywords)}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              ))}

              <div className="flex gap-2 pt-2 border-t border-border">
                <Input placeholder="Keywords (comma separated)" value={newKeywords} onChange={e => setNewKeywords(e.target.value)} className="flex-1" />
                <Input placeholder="Service Type" value={newServiceType} onChange={e => setNewServiceType(e.target.value)} className="w-48" />
                <Button size="sm" variant="outline" onClick={addKeywordMapping} disabled={!newKeywords.trim() || !newServiceType.trim()}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scoring Rules */}
        <TabsContent value="scoring" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Lead Scoring Rules</CardTitle>
              <p className="text-xs text-muted-foreground">Assign point values for each signal type detected in prospects.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(scoringRules).map(([signal, points]) => (
                <div key={signal} className="flex items-center justify-between gap-3 p-2 rounded-lg bg-muted/30">
                  <Label className="text-sm font-medium">{SIGNAL_LABELS[signal] || signal}</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">+</span>
                    <Input
                      type="number"
                      value={points}
                      onChange={e => setScoringRules(prev => ({ ...prev, [signal]: parseInt(e.target.value) || 0 }))}
                      className="w-20 h-8 text-center"
                    />
                    <span className="text-xs text-muted-foreground">pts</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Intent Thresholds</CardTitle>
              <p className="text-xs text-muted-foreground">Define score boundaries for HOT / WARM / COLD classification.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { key: 'hot' as const, label: '🔥 HOT', color: 'text-red-500' },
                { key: 'warm' as const, label: '🟡 WARM', color: 'text-amber-500' },
                { key: 'cold' as const, label: '❄️ COLD', color: 'text-blue-500' },
              ].map(({ key, label, color }) => (
                <div key={key} className="flex items-center justify-between gap-3 p-2 rounded-lg bg-muted/30">
                  <Label className={`text-sm font-semibold ${color}`}>{label}</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Score ≥</span>
                    <Input
                      type="number"
                      value={intentThresholds[key]}
                      onChange={e => setIntentThresholds(prev => ({ ...prev, [key]: parseInt(e.target.value) || 0 }))}
                      className="w-20 h-8 text-center"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Auto-Conversion */}
        <TabsContent value="conversion" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Auto-Conversion Settings</CardTitle>
              <p className="text-xs text-muted-foreground">Automatically convert high-scoring prospects into Leads.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div>
                  <p className="text-sm font-medium">Enable Auto-Conversion</p>
                  <p className="text-xs text-muted-foreground">Prospects with a score at or above the threshold will be automatically converted to Leads.</p>
                </div>
                <Switch checked={autoConversionEnabled} onCheckedChange={setAutoConversionEnabled} />
              </div>

              {autoConversionEnabled && (
                <div className="flex items-center justify-between p-3 rounded-lg border border-primary/20 bg-primary/5">
                  <div>
                    <p className="text-sm font-medium">Conversion Threshold</p>
                    <p className="text-xs text-muted-foreground">Minimum lead score required for auto-conversion</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={autoConversionThreshold}
                      onChange={e => setAutoConversionThreshold(parseInt(e.target.value) || 0)}
                      className="w-20 h-8 text-center"
                      min={0}
                      max={100}
                    />
                    <span className="text-xs text-muted-foreground">pts</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sources */}
        <TabsContent value="sources" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Enabled Data Sources</CardTitle>
              <p className="text-xs text-muted-foreground">Enable or disable connector sources for prospect ingestion.</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(SOURCE_LABELS).map(([key, { name, icon }]) => (
                <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{icon}</span>
                    <div>
                      <p className="text-sm font-medium">{name}</p>
                      <p className="text-xs text-muted-foreground">{key}</p>
                    </div>
                  </div>
                  <Switch checked={enabledSources.includes(key)} onCheckedChange={() => toggleSource(key)} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProspectAdminSettingsPanel;
