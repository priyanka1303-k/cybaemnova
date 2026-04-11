import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Loader2, Save, Key, Clock, Filter, Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { ProspectConnector, ConnectorType } from '@/hooks/useProspectConnectors';

interface Props {
  connector: ProspectConnector | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CONNECTOR_CONFIG_HINTS: Record<ConnectorType, { apiKeyLabel: string; apiKeyPlaceholder: string; keywordHint: string }> = {
  indiamart: {
    apiKeyLabel: 'IndiaMART CRM API Key',
    apiKeyPlaceholder: 'Enter your IndiaMART API key (from IndiaMART Seller Panel)',
    keywordHint: 'e.g. IT services, cloud hosting, web development',
  },
  justdial: {
    apiKeyLabel: 'Justdial API Key',
    apiKeyPlaceholder: 'Enter your Justdial Business API key',
    keywordHint: 'e.g. IT support, digital marketing, network services',
  },
  sulekha: {
    apiKeyLabel: 'Sulekha Partner API Key',
    apiKeyPlaceholder: 'Enter your Sulekha service provider API key',
    keywordHint: 'e.g. web development, server maintenance, staffing',
  },
  linkedin: {
    apiKeyLabel: 'LinkedIn Sales Navigator API Key',
    apiKeyPlaceholder: 'Enter your LinkedIn API key or Sales Navigator token',
    keywordHint: 'e.g. hiring cloud engineer, digital transformation, cybersecurity',
  },
  job_portals: {
    apiKeyLabel: 'Job Portal API Key (Naukri/Indeed)',
    apiKeyPlaceholder: 'Enter your job portal API key',
    keywordHint: 'e.g. cloud architect, security analyst, devops engineer',
  },
};

const ConnectorConfigDialog: React.FC<Props> = ({ connector, open, onOpenChange }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const [apiKey, setApiKey] = useState('');
  const [fetchInterval, setFetchInterval] = useState('30');
  const [keywordFilters, setKeywordFilters] = useState('');
  const [autoFetch, setAutoFetch] = useState(true);
  const [maxPerFetch, setMaxPerFetch] = useState('5');

  useEffect(() => {
    if (connector) {
      const settings = (connector.settings || {}) as Record<string, unknown>;
      setApiKey((settings.api_key as string) || '');
      setFetchInterval(String(connector.fetch_interval_minutes || 30));
      setKeywordFilters(
        Array.isArray(connector.keyword_filters) ? connector.keyword_filters.join(', ') : ''
      );
      setAutoFetch((settings.auto_fetch as boolean) ?? true);
      setMaxPerFetch(String((settings.max_per_fetch as number) || 5));
    }
  }, [connector]);

  if (!connector) return null;

  const hints = CONNECTOR_CONFIG_HINTS[connector.connector_type];

  const handleSave = async () => {
    setSaving(true);
    try {
      const keywords = keywordFilters
        .split(',')
        .map(k => k.trim())
        .filter(Boolean);

      const { error } = await supabase
        .from('prospect_connectors')
        .update({
          fetch_interval_minutes: parseInt(fetchInterval) || 30,
          keyword_filters: keywords as any,
          credentials_configured: !!apiKey.trim(),
          settings: {
            api_key: apiKey.trim() || null,
            auto_fetch: autoFetch,
            max_per_fetch: parseInt(maxPerFetch) || 5,
          } as any,
        } as any)
        .eq('id', connector.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['prospect-connectors'] });
      toast({ title: '✅ Configuration saved', description: `${hints.apiKeyLabel.split(' ')[0]} connector updated.` });
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: 'Failed to save', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Configure {connector.display_name || connector.connector_type}
          </DialogTitle>
          <DialogDescription>
            Set up API credentials and fetch preferences for this connector.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* API Key */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-medium">
              <Key className="w-3.5 h-3.5" />
              {hints.apiKeyLabel}
            </Label>
            <Input
              type="password"
              placeholder={hints.apiKeyPlaceholder}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">
              {apiKey.trim() ? (
                <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-200 text-[10px]">
                  ✓ API Key configured
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-200 text-[10px]">
                  ⚠ No API Key — will use demo/mock data
                </Badge>
              )}
            </p>
          </div>

          {/* Fetch Interval */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-medium">
              <Clock className="w-3.5 h-3.5" />
              Fetch Interval
            </Label>
            <Select value={fetchInterval} onValueChange={setFetchInterval}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15">Every 15 minutes</SelectItem>
                <SelectItem value="30">Every 30 minutes</SelectItem>
                <SelectItem value="60">Every 1 hour</SelectItem>
                <SelectItem value="120">Every 2 hours</SelectItem>
                <SelectItem value="360">Every 6 hours</SelectItem>
                <SelectItem value="720">Every 12 hours</SelectItem>
                <SelectItem value="1440">Every 24 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Max per fetch */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Max Prospects Per Fetch</Label>
            <Select value={maxPerFetch} onValueChange={setMaxPerFetch}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3</SelectItem>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Keyword Filters */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-medium">
              <Filter className="w-3.5 h-3.5" />
              Keyword Filters
            </Label>
            <Textarea
              placeholder={hints.keywordHint}
              value={keywordFilters}
              onChange={(e) => setKeywordFilters(e.target.value)}
              rows={2}
            />
            <p className="text-[11px] text-muted-foreground">Comma-separated keywords to filter incoming prospects.</p>
          </div>

          {/* Auto Fetch Toggle */}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Auto Fetch</p>
              <p className="text-xs text-muted-foreground">Automatically fetch at set interval</p>
            </div>
            <Switch checked={autoFetch} onCheckedChange={setAutoFetch} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-1" />Save Configuration</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConnectorConfigDialog;
