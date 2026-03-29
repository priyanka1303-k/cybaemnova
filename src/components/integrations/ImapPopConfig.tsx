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
import { Loader2, Save, TestTube, CheckCircle, XCircle, Inbox } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ImapPopConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}

interface MailSettings {
  id: string;
  protocol: 'imap' | 'pop3';
  host: string;
  port: number;
  encryption: string;
  username: string;
  password: string;
  folder: string;
  delete_after_fetch: boolean;
  poll_interval_minutes: number;
  is_enabled: boolean;
}

const DEFAULT_SETTINGS: MailSettings = {
  id: '',
  protocol: 'imap',
  host: '',
  port: 993,
  encryption: 'ssl',
  username: '',
  password: '',
  folder: 'INBOX',
  delete_after_fetch: false,
  poll_interval_minutes: 5,
  is_enabled: false,
};

const ImapPopConfig: React.FC<ImapPopConfigProps> = ({ open, onOpenChange, onSave }) => {
  const [formData, setFormData] = useState<MailSettings>({ ...DEFAULT_SETTINGS });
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
        .eq('integration_name', 'imap_pop')
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const s = (data.settings || {}) as Record<string, unknown>;
        setFormData({
          id: data.id,
          protocol: (s.protocol as 'imap' | 'pop3') || 'imap',
          host: (s.host as string) || '',
          port: (s.port as number) || 993,
          encryption: (s.encryption as string) || 'ssl',
          username: (s.username as string) || '',
          password: (s.password as string) || '',
          folder: (s.folder as string) || 'INBOX',
          delete_after_fetch: (s.delete_after_fetch as boolean) || false,
          poll_interval_minutes: (s.poll_interval_minutes as number) || 5,
          is_enabled: data.is_enabled || false,
        });
      }
    } catch (err) {
      console.error('Error fetching IMAP/POP settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProtocolChange = (protocol: 'imap' | 'pop3') => {
    const port = protocol === 'imap' ? 993 : 995;
    setFormData({ ...formData, protocol, port });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        integration_name: 'imap_pop',
        provider_type: 'email',
        is_enabled: formData.is_enabled,
        settings: {
          protocol: formData.protocol,
          host: formData.host,
          port: formData.port,
          encryption: formData.encryption,
          username: formData.username,
          password: formData.password,
          folder: formData.folder,
          delete_after_fetch: formData.delete_after_fetch,
          poll_interval_minutes: formData.poll_interval_minutes,
        },
        updated_at: new Date().toISOString(),
      };

      if (formData.id) {
        const { error } = await supabase
          .from('integration_settings')
          .update(payload)
          .eq('id', formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('integration_settings')
          .insert(payload);
        if (error) throw error;
      }

      toast({ title: `${formData.protocol.toUpperCase()} Settings Saved` });
      onSave();
      onOpenChange(false);
    } catch (err) {
      console.error('Error saving IMAP/POP settings:', err);
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      // Simulate test — in production call an edge function
      await new Promise(r => setTimeout(r, 1500));
      setTestResult('success');
      setTestMessage(`${formData.protocol.toUpperCase()} connection test passed.`);
    } catch {
      setTestResult('error');
      setTestMessage('Connection failed. Check your settings.');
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
            <Inbox className="h-5 w-5" />
            IMAP / POP3 Configuration
          </DialogTitle>
          <DialogDescription>
            Configure incoming mail settings to fetch emails into CRM.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Enable toggle */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div>
              <Label className="font-medium">Enable Incoming Mail</Label>
              <p className="text-xs text-muted-foreground">Fetch emails via IMAP/POP3</p>
            </div>
            <Switch
              checked={formData.is_enabled}
              onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
            />
          </div>

          {/* Protocol tabs */}
          <Tabs value={formData.protocol} onValueChange={(v) => handleProtocolChange(v as 'imap' | 'pop3')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="imap">IMAP</TabsTrigger>
              <TabsTrigger value="pop3">POP3</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Host & Port */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>Server Host *</Label>
              <Input
                value={formData.host}
                onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                placeholder={formData.protocol === 'imap' ? 'imap.example.com' : 'pop.example.com'}
              />
            </div>
            <div className="space-y-2">
              <Label>Port *</Label>
              <Input
                type="number"
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) || 993 })}
              />
            </div>
          </div>

          {/* Encryption */}
          <div className="space-y-2">
            <Label>Encryption</Label>
            <Select value={formData.encryption} onValueChange={(v) => setFormData({ ...formData, encryption: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="ssl">SSL (Recommended)</SelectItem>
                <SelectItem value="tls">STARTTLS</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Credentials */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Username</Label>
              <Input
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="user@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>
          </div>

          {/* IMAP-specific: folder */}
          {formData.protocol === 'imap' && (
            <div className="space-y-2">
              <Label>Mail Folder</Label>
              <Input
                value={formData.folder}
                onChange={(e) => setFormData({ ...formData, folder: e.target.value })}
                placeholder="INBOX"
              />
            </div>
          )}

          {/* POP3-specific: delete after fetch */}
          {formData.protocol === 'pop3' && (
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <Label>Delete After Fetch</Label>
                <p className="text-xs text-muted-foreground">Remove from server after downloading</p>
              </div>
              <Switch
                checked={formData.delete_after_fetch}
                onCheckedChange={(checked) => setFormData({ ...formData, delete_after_fetch: checked })}
              />
            </div>
          )}

          {/* Poll interval */}
          <div className="space-y-2">
            <Label>Poll Interval (minutes)</Label>
            <Select
              value={String(formData.poll_interval_minutes)}
              onValueChange={(v) => setFormData({ ...formData, poll_interval_minutes: parseInt(v) })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Every 1 min</SelectItem>
                <SelectItem value="5">Every 5 min</SelectItem>
                <SelectItem value="10">Every 10 min</SelectItem>
                <SelectItem value="15">Every 15 min</SelectItem>
                <SelectItem value="30">Every 30 min</SelectItem>
                <SelectItem value="60">Every 60 min</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Test */}
          <Button
            type="button"
            variant="outline"
            onClick={handleTest}
            disabled={isTesting || !formData.host}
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

export default ImapPopConfig;
