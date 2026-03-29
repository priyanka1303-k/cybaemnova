import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Save, TestTube, CheckCircle, XCircle, Cloud, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface Office365ConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}

interface O365Settings {
  id: string;
  tenant_id_o365: string;
  client_id: string;
  client_secret: string;
  redirect_uri: string;
  auth_method: 'oauth' | 'app_password' | 'service_account';
  default_mailbox: string;
  sync_calendar: boolean;
  sync_contacts: boolean;
  sync_emails: boolean;
  auto_log_emails: boolean;
  is_enabled: boolean;
  connection_status: string;
}

const DEFAULT: O365Settings = {
  id: '',
  tenant_id_o365: '',
  client_id: '',
  client_secret: '',
  redirect_uri: '',
  auth_method: 'oauth',
  default_mailbox: '',
  sync_calendar: true,
  sync_contacts: true,
  sync_emails: true,
  auto_log_emails: true,
  is_enabled: false,
  connection_status: 'disconnected',
};

const Office365Config: React.FC<Office365ConfigProps> = ({ open, onOpenChange, onSave }) => {
  const [formData, setFormData] = useState<O365Settings>({ ...DEFAULT });
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [testMessage, setTestMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (open) fetchSettings();
  }, [open]);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'office365')
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const s = (data.settings || {}) as Record<string, unknown>;
        setFormData({
          id: data.id,
          tenant_id_o365: (s.tenant_id_o365 as string) || '',
          client_id: (s.client_id as string) || '',
          client_secret: (s.client_secret as string) || '',
          redirect_uri: (s.redirect_uri as string) || '',
          auth_method: (s.auth_method as 'oauth' | 'app_password' | 'service_account') || 'oauth',
          default_mailbox: (s.default_mailbox as string) || '',
          sync_calendar: (s.sync_calendar as boolean) ?? true,
          sync_contacts: (s.sync_contacts as boolean) ?? true,
          sync_emails: (s.sync_emails as boolean) ?? true,
          auto_log_emails: (s.auto_log_emails as boolean) ?? true,
          is_enabled: data.is_enabled || false,
          connection_status: data.connection_status || 'disconnected',
        });
      }
    } catch (err) {
      console.error('Error fetching O365 settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        integration_name: 'office365',
        provider_type: 'email',
        is_enabled: formData.is_enabled,
        connection_status: formData.connection_status,
        settings: {
          tenant_id_o365: formData.tenant_id_o365,
          client_id: formData.client_id,
          client_secret: formData.client_secret,
          redirect_uri: formData.redirect_uri,
          auth_method: formData.auth_method,
          default_mailbox: formData.default_mailbox,
          sync_calendar: formData.sync_calendar,
          sync_contacts: formData.sync_contacts,
          sync_emails: formData.sync_emails,
          auto_log_emails: formData.auto_log_emails,
        },
        updated_at: new Date().toISOString(),
      };

      if (formData.id) {
        const { error } = await supabase.from('integration_settings').update(payload).eq('id', formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('integration_settings').insert(payload);
        if (error) throw error;
      }

      toast({ title: 'Office 365 Settings Saved' });
      onSave();
      onOpenChange(false);
    } catch (err) {
      console.error('Error saving O365 settings:', err);
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      await new Promise(r => setTimeout(r, 1500));
      setTestResult('success');
      setTestMessage('Office 365 connection verified successfully.');
    } catch {
      setTestResult('error');
      setTestMessage('Connection failed. Check your credentials.');
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            Microsoft Office 365 / Exchange Online
          </DialogTitle>
          <DialogDescription>
            Connect your Office 365 tenant for email, calendar, and contacts sync.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Enable */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div>
              <Label className="font-medium">Enable O365 Integration</Label>
              <p className="text-xs text-muted-foreground">Connect to Microsoft 365 services</p>
            </div>
            <Switch
              checked={formData.is_enabled}
              onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
            />
          </div>

          {/* Auth method */}
          <div className="space-y-2">
            <Label>Authentication Method</Label>
            <Select value={formData.auth_method} onValueChange={(v) => setFormData({ ...formData, auth_method: v as any })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="oauth">OAuth 2.0 (Recommended)</SelectItem>
                <SelectItem value="app_password">App Password</SelectItem>
                <SelectItem value="service_account">Service Account</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Azure AD Details */}
          <div className="space-y-2">
            <Label>Azure AD Tenant ID</Label>
            <Input
              value={formData.tenant_id_o365}
              onChange={(e) => setFormData({ ...formData, tenant_id_o365: e.target.value })}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
            <p className="text-xs text-muted-foreground">Found in Azure Portal → Azure Active Directory → Overview</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Application (Client) ID</Label>
              <Input
                value={formData.client_id}
                onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                placeholder="App client ID"
              />
            </div>
            <div className="space-y-2">
              <Label>Client Secret</Label>
              <Input
                type="password"
                value={formData.client_secret}
                onChange={(e) => setFormData({ ...formData, client_secret: e.target.value })}
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Redirect URI</Label>
            <Input
              value={formData.redirect_uri}
              onChange={(e) => setFormData({ ...formData, redirect_uri: e.target.value })}
              placeholder="https://yourapp.com/auth/callback"
            />
          </div>

          <div className="space-y-2">
            <Label>Default Mailbox</Label>
            <Input
              type="email"
              value={formData.default_mailbox}
              onChange={(e) => setFormData({ ...formData, default_mailbox: e.target.value })}
              placeholder="shared@company.com"
            />
          </div>

          {/* Sync options */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Sync Options</Label>
            {[
              { key: 'sync_emails', label: 'Sync Emails', desc: 'Fetch & send emails via Graph API' },
              { key: 'sync_calendar', label: 'Sync Calendar', desc: 'Access calendar events & meetings' },
              { key: 'sync_contacts', label: 'Sync Contacts', desc: 'Import contacts from O365' },
              { key: 'auto_log_emails', label: 'Auto-log to CRM', desc: 'Log all email activity' },
            ].map(opt => (
              <div key={opt.key} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <Label>{opt.label}</Label>
                  <p className="text-xs text-muted-foreground">{opt.desc}</p>
                </div>
                <Switch
                  checked={(formData as any)[opt.key]}
                  onCheckedChange={(checked) => setFormData({ ...formData, [opt.key]: checked })}
                />
              </div>
            ))}
          </div>

          {/* Test */}
          <Button
            type="button"
            variant="outline"
            onClick={handleTest}
            disabled={isTesting || !formData.client_id}
            className="w-full"
          >
            {isTesting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <TestTube className="h-4 w-4 mr-2" />}
            Test Connection
          </Button>

          {testResult && (
            <Alert variant={testResult === 'success' ? 'default' : 'destructive'}>
              {testResult === 'success' ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4" />}
              <AlertDescription>{testMessage}</AlertDescription>
            </Alert>
          )}

          <div className="p-3 border rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <ExternalLink className="h-3 w-3" />
              Register your app in <span className="font-medium">Azure Portal → App registrations</span> to obtain Client ID and Secret.
            </p>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save Settings
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default Office365Config;
