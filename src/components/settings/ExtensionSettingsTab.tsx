import React, { useState, useEffect } from 'react';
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
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { 
  Chrome, 
  Download, 
  Settings2, 
  Users, 
  BarChart3, 
  Shield,
  Loader2,
  ExternalLink,
  Check,
  AlertTriangle
} from 'lucide-react';
import { TENANT_ROLE_LABELS, AppRole } from '@/types/crm';

const roleOptions = Object.entries(TENANT_ROLE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

interface ExtensionSettings {
  id?: string;
  is_enabled: boolean;
  allowed_roles: string[];
  daily_capture_limit: number;
  ai_enabled: boolean;
}

interface ExtensionLog {
  id: string;
  action: string;
  created_at: string;
  metadata: Record<string, any>;
  user_id: string;
  profiles?: { full_name: string };
}

interface UsageStats {
  total_captures: number;
  total_ai_queries: number;
  total_logins: number;
  active_users: number;
}

const ExtensionSettingsTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<ExtensionSettings>({
    is_enabled: true,
    allowed_roles: ['admin', 'sales_executive', 'branch_manager'],
    daily_capture_limit: 50,
    ai_enabled: true,
  });
  const [logs, setLogs] = useState<ExtensionLog[]>([]);
  const [stats, setStats] = useState<UsageStats>({
    total_captures: 0,
    total_ai_queries: 0,
    total_logins: 0,
    active_users: 0,
  });

  useEffect(() => {
    fetchSettings();
    fetchLogs();
    fetchStats();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      if (profile?.tenant_id) {
        const { data } = await supabase
          .from('chrome_extension_settings')
          .select('*')
          .eq('tenant_id', profile.tenant_id)
          .single();

        if (data) {
          setSettings({
            id: data.id,
            is_enabled: data.is_enabled ?? true,
            allowed_roles: data.allowed_roles ?? ['admin', 'sales_executive', 'branch_manager'],
            daily_capture_limit: data.daily_capture_limit ?? 50,
            ai_enabled: data.ai_enabled ?? true,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching extension settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const { data } = await supabase
        .from('chrome_extension_logs')
        .select('*, profiles:user_id(full_name)')
        .order('created_at', { ascending: false })
        .limit(50);

      if (data) {
        setLogs(data as any);
      }
    } catch (error) {
      console.error('Error fetching extension logs:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Get counts for different actions
      const { count: captures } = await supabase
        .from('chrome_extension_logs')
        .select('*', { count: 'exact', head: false })
        .eq('action', 'capture')
        .gte('created_at', `${today}T00:00:00`);

      const { count: aiQueries } = await supabase
        .from('chrome_extension_logs')
        .select('*', { count: 'exact', head: false })
        .eq('action', 'ai_query')
        .gte('created_at', `${today}T00:00:00`);

      const { count: logins } = await supabase
        .from('chrome_extension_logs')
        .select('*', { count: 'exact', head: false })
        .eq('action', 'login')
        .gte('created_at', `${today}T00:00:00`);

      // Get unique active users today
      const { data: activeData } = await supabase
        .from('chrome_extension_logs')
        .select('user_id')
        .gte('created_at', `${today}T00:00:00`);

      const uniqueUsers = new Set(activeData?.map(d => d.user_id) || []);

      setStats({
        total_captures: captures || 0,
        total_ai_queries: aiQueries || 0,
        total_logins: logins || 0,
        active_users: uniqueUsers.size,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.tenant_id) {
        throw new Error('Tenant not found');
      }

      const settingsData = {
        tenant_id: profile.tenant_id,
        is_enabled: settings.is_enabled,
        allowed_roles: settings.allowed_roles,
        daily_capture_limit: settings.daily_capture_limit,
        ai_enabled: settings.ai_enabled,
        updated_at: new Date().toISOString(),
      };

      if (settings.id) {
        await supabase
          .from('chrome_extension_settings')
          .update(settingsData)
          .eq('id', settings.id);
      } else {
        await supabase
          .from('chrome_extension_settings')
          .insert(settingsData);
      }

      toast({ title: 'Extension settings saved' });
      fetchSettings();
    } catch (error) {
      toast({ 
        title: 'Failed to save settings', 
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive' 
      });
    } finally {
      setSaving(false);
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'capture':
        return <Badge className="bg-green-500/20 text-green-600">Capture</Badge>;
      case 'login':
        return <Badge className="bg-blue-500/20 text-blue-600">Login</Badge>;
      case 'ai_query':
        return <Badge className="bg-purple-500/20 text-purple-600">AI Query</Badge>;
      case 'capture_duplicate':
        return <Badge className="bg-yellow-500/20 text-yellow-600">Duplicate</Badge>;
      default:
        return <Badge variant="secondary">{action}</Badge>;
    }
  };

  if (loading) {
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
            <Chrome className="w-5 h-5" />
            Chrome Extension
          </h3>
          <p className="text-sm text-muted-foreground">
            Manage prospect capture extension settings and monitor usage
          </p>
        </div>
        <Button
          variant="default"
          size="sm"
          className="gap-2"
          onClick={() => {
            fetch('/crm-nova-extension.zip')
              .then((res) => {
                if (!res.ok) throw new Error(`Download failed (${res.status})`);
                return res.blob();
              })
              .then((blob) => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'crm-nova-extension.zip';
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(a.href);
                toast({
                  title: 'Extension downloaded',
                  description: 'Unzip and load the folder in chrome://extensions (Developer mode → Load unpacked).',
                });
              })
              .catch((err) => {
                toast({
                  title: 'Download failed',
                  description: err.message,
                  variant: 'destructive',
                });
              });
          }}
        >
          <Download className="w-4 h-4" />
          Download Extension (.zip)
        </Button>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Chrome className="w-4 h-4" />
            Install in 4 steps
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-1.5">
          <p>1. Click <strong>Download Extension (.zip)</strong> above and unzip the file.</p>
          <p>2. Open <code className="px-1.5 py-0.5 rounded bg-muted text-foreground">chrome://extensions</code> in Chrome / Edge / Brave.</p>
          <p>3. Toggle <strong>Developer mode</strong> (top-right), then click <strong>Load unpacked</strong>.</p>
          <p>4. Select the unzipped <code className="px-1.5 py-0.5 rounded bg-muted text-foreground">extension</code> folder, then sign in with your CRM Nova account.</p>
        </CardContent>
      </Card>

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList>
          <TabsTrigger value="settings" className="gap-1">
            <Settings2 className="w-3 h-3" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="usage" className="gap-1">
            <BarChart3 className="w-3 h-3" />
            Usage
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-1">
            <Shield className="w-3 h-3" />
            Audit Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Extension Configuration</CardTitle>
              <CardDescription>
                Control who can use the Chrome extension and set usage limits
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">Enable Extension</p>
                  <p className="text-xs text-muted-foreground">
                    Allow users to capture prospects via Chrome extension
                  </p>
                </div>
                <Switch
                  checked={settings.is_enabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, is_enabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium text-sm">AI Assist in Extension</p>
                  <p className="text-xs text-muted-foreground">
                    Allow AI queries directly from the extension popup
                  </p>
                </div>
                <Switch
                  checked={settings.ai_enabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, ai_enabled: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label>Allowed Roles</Label>
                <MultiSelect
                  options={roleOptions}
                  selected={settings.allowed_roles}
                  onChange={(vals) => setSettings({ ...settings, allowed_roles: vals })}
                  placeholder="Select roles that can use extension"
                />
                <p className="text-xs text-muted-foreground">
                  Only users with these roles can log into the extension
                </p>
              </div>

              <div className="space-y-2">
                <Label>Daily Capture Limit (per user)</Label>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  value={settings.daily_capture_limit}
                  onChange={(e) => setSettings({ ...settings, daily_capture_limit: parseInt(e.target.value) || 50 })}
                />
                <p className="text-xs text-muted-foreground">
                  Maximum prospects a user can capture per day (1-500)
                </p>
              </div>

              <Button onClick={handleSave} disabled={saving} className="w-full">
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                Save Settings
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" />
                Compliance & Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                Manual capture only – no automated scraping
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                Public data only – no credential access
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                User confirmation required before save
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                All actions audit logged
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Check className="w-4 h-4 text-green-500" />
                Tenant-isolated data access
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage" className="space-y-4">
          <div className="grid sm:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Captures Today</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.total_captures}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">AI Queries Today</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.total_ai_queries}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Logins Today</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.total_logins}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Active Users</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.active_users}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">User Activity</CardTitle>
              <CardDescription>Extension usage by team members</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground text-center py-8">
                Detailed user activity analytics coming soon
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Activity</CardTitle>
              <CardDescription>
                Audit trail of all extension actions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No extension activity yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs">
                          {format(new Date(log.created_at), 'MMM d, HH:mm')}
                        </TableCell>
                        <TableCell className="text-sm">
                          {(log.profiles as any)?.full_name || 'Unknown'}
                        </TableCell>
                        <TableCell>{getActionBadge(log.action)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-48 truncate">
                          {log.metadata?.company_name || log.metadata?.source_url || '-'}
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

export default ExtensionSettingsTab;
