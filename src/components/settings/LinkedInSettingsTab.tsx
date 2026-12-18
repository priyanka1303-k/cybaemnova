import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MultiSelect } from '@/components/ui/multi-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useLinkedInIntegration } from '@/hooks/useLinkedInIntegration';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { 
  Linkedin, 
  Settings2, 
  BarChart3, 
  Shield,
  Loader2,
  Check,
  AlertTriangle,
  Building2,
  Briefcase,
  Users,
  TrendingUp,
  Clock
} from 'lucide-react';
import { TENANT_ROLE_LABELS } from '@/types/crm';
import IntentScoringConfigPanel from '@/components/ai-prospects/IntentScoringConfigPanel';
import LinkedInComplianceNote from '@/components/ai-prospects/LinkedInComplianceNote';

const roleOptions = Object.entries(TENANT_ROLE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const LinkedInSettingsTab: React.FC = () => {
  const { user } = useAuth();
  const { 
    settings, 
    settingsLoading, 
    saveSettings, 
    isSaving,
    usageStats,
  } = useLinkedInIntegration();

  const [localSettings, setLocalSettings] = React.useState({
    is_enabled: true,
    company_fetch_enabled: true,
    job_signal_enabled: true,
    decision_maker_fetch_enabled: true,
    job_change_detection: true,
    daily_request_limit: 100,
    requests_per_minute: 10,
    allowed_roles: ['admin', 'sales_executive', 'branch_manager'],
    compliance_disclaimer: 'Futura-IT uses publicly available LinkedIn data. No private data is accessed.',
  });

  React.useEffect(() => {
    if (settings) {
      setLocalSettings({
        is_enabled: settings.is_enabled ?? true,
        company_fetch_enabled: settings.company_fetch_enabled ?? true,
        job_signal_enabled: settings.job_signal_enabled ?? true,
        decision_maker_fetch_enabled: settings.decision_maker_fetch_enabled ?? true,
        job_change_detection: settings.job_change_detection ?? true,
        daily_request_limit: settings.daily_request_limit ?? 100,
        requests_per_minute: settings.requests_per_minute ?? 10,
        allowed_roles: settings.allowed_roles ?? ['admin', 'sales_executive', 'branch_manager'],
        compliance_disclaimer: settings.compliance_disclaimer ?? 'Futura-IT uses publicly available LinkedIn data. No private data is accessed.',
      });
    }
  }, [settings]);

  // Fetch usage logs
  const { data: usageLogs } = useQuery({
    queryKey: ['linkedin-usage-logs'],
    queryFn: async () => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.tenant_id) return [];

      const { data, error } = await supabase
        .from('linkedin_usage_logs')
        .select('*, profiles:user_id(full_name)')
        .eq('tenant_id', profile.tenant_id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const handleSave = () => {
    saveSettings(localSettings);
  };

  const getActionBadge = (actionType: string) => {
    switch (actionType) {
      case 'enrich_company':
        return <Badge className="bg-blue-500/20 text-blue-600"><Building2 className="w-3 h-3 mr-1" />Company</Badge>;
      case 'add_job_signal':
        return <Badge className="bg-green-500/20 text-green-600"><Briefcase className="w-3 h-3 mr-1" />Job Signal</Badge>;
      case 'add_decision_maker':
        return <Badge className="bg-purple-500/20 text-purple-600"><Users className="w-3 h-3 mr-1" />Decision Maker</Badge>;
      case 'check_job_change':
        return <Badge className="bg-orange-500/20 text-orange-600"><TrendingUp className="w-3 h-3 mr-1" />Job Change</Badge>;
      default:
        return <Badge variant="secondary">{actionType}</Badge>;
    }
  };

  if (settingsLoading) {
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
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Linkedin className="w-5 h-5 text-[#0A66C2]" />
            LinkedIn Integration
          </h3>
          <p className="text-sm text-muted-foreground">
            Configure LinkedIn data enrichment for prospect intelligence
          </p>
        </div>
        <Badge variant={localSettings.is_enabled ? "default" : "secondary"}>
          {localSettings.is_enabled ? "Enabled" : "Disabled"}
        </Badge>
      </div>

      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          {localSettings.compliance_disclaimer}
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="settings" className="gap-1">
            <Settings2 className="w-3 h-3" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="scoring" className="gap-1">
            <TrendingUp className="w-3 h-3" />
            Intent Scoring
          </TabsTrigger>
          <TabsTrigger value="usage" className="gap-1">
            <BarChart3 className="w-3 h-3" />
            Usage & Limits
          </TabsTrigger>
          <TabsTrigger value="compliance" className="gap-1">
            <Shield className="w-3 h-3" />
            Compliance
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-1">
            <Clock className="w-3 h-3" />
            Activity Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Integration Controls</CardTitle>
              <CardDescription>
                Enable or disable specific LinkedIn data features
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">Enable LinkedIn Integration</p>
                  <p className="text-xs text-muted-foreground">
                    Master switch for all LinkedIn features
                  </p>
                </div>
                <Switch
                  checked={localSettings.is_enabled}
                  onCheckedChange={(checked) => setLocalSettings({ ...localSettings, is_enabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Company Data Fetch</p>
                    <p className="text-xs text-muted-foreground">
                      Enrich prospects with LinkedIn company data
                    </p>
                  </div>
                </div>
                <Switch
                  checked={localSettings.company_fetch_enabled}
                  onCheckedChange={(checked) => setLocalSettings({ ...localSettings, company_fetch_enabled: checked })}
                  disabled={!localSettings.is_enabled}
                />
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Job Signal Detection</p>
                    <p className="text-xs text-muted-foreground">
                      Track IT hiring intent from job postings
                    </p>
                  </div>
                </div>
                <Switch
                  checked={localSettings.job_signal_enabled}
                  onCheckedChange={(checked) => setLocalSettings({ ...localSettings, job_signal_enabled: checked })}
                  disabled={!localSettings.is_enabled}
                />
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Decision Maker Identification</p>
                    <p className="text-xs text-muted-foreground">
                      Identify and track C-level and IT leaders
                    </p>
                  </div>
                </div>
                <Switch
                  checked={localSettings.decision_maker_fetch_enabled}
                  onCheckedChange={(checked) => setLocalSettings({ ...localSettings, decision_maker_fetch_enabled: checked })}
                  disabled={!localSettings.is_enabled}
                />
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Job Change Detection</p>
                    <p className="text-xs text-muted-foreground">
                      Alert when decision-makers change companies
                    </p>
                  </div>
                </div>
                <Switch
                  checked={localSettings.job_change_detection}
                  onCheckedChange={(checked) => setLocalSettings({ ...localSettings, job_change_detection: checked })}
                  disabled={!localSettings.is_enabled}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Access Control</CardTitle>
              <CardDescription>
                Control who can use LinkedIn features
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Allowed Roles</Label>
                <MultiSelect
                  options={roleOptions}
                  selected={localSettings.allowed_roles}
                  onChange={(vals) => setLocalSettings({ ...localSettings, allowed_roles: vals })}
                  placeholder="Select roles that can use LinkedIn features"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rate Limiting</CardTitle>
              <CardDescription>
                Protect against overuse and ensure compliance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Daily Request Limit (per user)</Label>
                  <Input
                    type="number"
                    min={10}
                    max={500}
                    value={localSettings.daily_request_limit}
                    onChange={(e) => setLocalSettings({ 
                      ...localSettings, 
                      daily_request_limit: parseInt(e.target.value) || 100 
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximum LinkedIn requests per user per day
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Requests Per Minute</Label>
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={localSettings.requests_per_minute}
                    onChange={(e) => setLocalSettings({ 
                      ...localSettings, 
                      requests_per_minute: parseInt(e.target.value) || 10 
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Rate limit to prevent throttling
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button onClick={handleSave} disabled={isSaving} className="w-full">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
            Save LinkedIn Settings
          </Button>
        </TabsContent>

        <TabsContent value="scoring" className="space-y-4">
          <IntentScoringConfigPanel />
        </TabsContent>

        <TabsContent value="usage" className="space-y-4">
          <div className="grid sm:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Today's Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{usageStats?.total_requests || 0}</p>
                <Progress 
                  value={((usageStats?.rate_limit?.daily_used || 0) / (usageStats?.rate_limit?.daily_limit || 100)) * 100} 
                  className="mt-2 h-1"
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Company Fetches</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{usageStats?.company_fetches || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Job Signals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{usageStats?.job_signals_added || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Success Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{usageStats?.success_rate || 100}%</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rate Limit Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Daily Limit</span>
                <span className="text-sm font-medium">
                  {usageStats?.rate_limit?.daily_used || 0} / {usageStats?.rate_limit?.daily_limit || localSettings.daily_request_limit}
                </span>
              </div>
              <Progress 
                value={((usageStats?.rate_limit?.daily_used || 0) / (usageStats?.rate_limit?.daily_limit || localSettings.daily_request_limit)) * 100} 
                className="h-2"
              />
              
              <div className="flex items-center justify-between mt-4">
                <span className="text-sm">Per-Minute Limit</span>
                <span className="text-sm font-medium">
                  {usageStats?.rate_limit?.minute_used || 0} / {usageStats?.rate_limit?.minute_limit || localSettings.requests_per_minute}
                </span>
              </div>
              <Progress 
                value={((usageStats?.rate_limit?.minute_used || 0) / (usageStats?.rate_limit?.minute_limit || localSettings.requests_per_minute)) * 100} 
                className="h-2"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" />
                Compliance Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                User-triggered capture only (no automation)
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                Public profile data only
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                No LinkedIn credentials stored
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                Rate-limited requests
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                Full audit logging enabled
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <LinkedInComplianceNote />
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent LinkedIn Activity</CardTitle>
              <CardDescription>
                Audit trail of all LinkedIn data requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!usageLogs || usageLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No LinkedIn activity yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usageLogs.map((log: any) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs">
                          {format(new Date(log.created_at), 'MMM d, HH:mm')}
                        </TableCell>
                        <TableCell className="text-sm">
                          {log.profiles?.full_name || 'Unknown'}
                        </TableCell>
                        <TableCell>{getActionBadge(log.action_type)}</TableCell>
                        <TableCell className="text-sm max-w-32 truncate">
                          {log.company_name || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={log.success ? "default" : "destructive"} className="text-xs">
                            {log.success ? 'Success' : 'Failed'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LinkedInSettingsTab;
