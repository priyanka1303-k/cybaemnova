import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Loader2, Save, TestTube, CheckCircle, XCircle, Server, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useNotificationDispatch } from '@/hooks/useNotificationDispatch';

interface SmtpConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}

interface SmtpSettings {
  id: string;
  smtp_host: string;
  smtp_port: number;
  smtp_encryption: string;
  smtp_username: string;
  smtp_password_encrypted: string;
  smtp_from_name: string;
  from_email: string;
  is_enabled: boolean;
  email_priority: string;
}

const SmtpConfig: React.FC<SmtpConfigProps> = ({ open, onOpenChange, onSave }) => {
  const { sendTestEmail } = useNotificationDispatch();
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [formData, setFormData] = useState<SmtpSettings>({
    id: '',
    smtp_host: '',
    smtp_port: 587,
    smtp_encryption: 'tls',
    smtp_username: '',
    smtp_password_encrypted: '',
    smtp_from_name: '',
    from_email: '',
    is_enabled: false,
    email_priority: 'smtp',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [testMessage, setTestMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (open) {
      fetchSmtpSettings();
    }
  }, [open]);

  const fetchSmtpSettings = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'smtp')
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setFormData({
          id: data.id,
          smtp_host: data.smtp_host || '',
          smtp_port: data.smtp_port || 587,
          smtp_encryption: data.smtp_encryption || 'tls',
          smtp_username: data.smtp_username || '',
          smtp_password_encrypted: data.smtp_password_encrypted || '',
          smtp_from_name: data.smtp_from_name || '',
          from_email: data.from_email || '',
          is_enabled: data.is_enabled || false,
          email_priority: data.email_priority || 'smtp',
        });
        setTestEmailAddress(data.from_email || '');
      }
    } catch (error) {
      console.error('Error fetching SMTP settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updateData = {
        smtp_host: formData.smtp_host,
        smtp_port: formData.smtp_port,
        smtp_encryption: formData.smtp_encryption,
        smtp_username: formData.smtp_username,
        smtp_password_encrypted: formData.smtp_password_encrypted,
        smtp_from_name: formData.smtp_from_name,
        from_email: formData.from_email,
        is_enabled: formData.is_enabled,
        email_priority: formData.email_priority,
        updated_at: new Date().toISOString(),
      };

      if (formData.id) {
        const { error } = await supabase
          .from('integration_settings')
          .update(updateData)
          .eq('id', formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('integration_settings')
          .insert({
            ...updateData,
            integration_name: 'smtp',
            provider_type: 'email',
          });
        if (error) throw error;
      }

      toast({ title: 'SMTP Settings Saved', description: 'Your email configuration has been updated.' });
      onSave();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving SMTP settings:', error);
      toast({ title: 'Error', description: 'Failed to save SMTP settings.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    setTestMessage('');

    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: formData.from_email,
          subject: 'SMTP Test - CRM',
          html: '<h1>Test Email</h1><p>If you received this email, your SMTP configuration is working correctly.</p>',
          test_mode: true,
          smtp_config: {
            host: formData.smtp_host,
            port: formData.smtp_port,
            encryption: formData.smtp_encryption,
            username: formData.smtp_username,
            password: formData.smtp_password_encrypted,
            from_name: formData.smtp_from_name,
            from_email: formData.from_email,
          },
        },
      });

      if (error) throw error;

      if (data?.success) {
        setTestResult('success');
        setTestMessage(data.demo
          ? 'Email logged in demo mode. Configure SMTP to send real emails.'
          : 'Test email sent successfully! Check your inbox.');
      } else {
        setTestResult('error');
        setTestMessage(data?.message || data?.error || 'Failed to send test email.');
      }
    } catch (error: any) {
      setTestResult('error');
      setTestMessage(error.message || 'Failed to test SMTP connection.');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSendTestEmail = () => {
    if (!testEmailAddress) return;
    sendTestEmail.mutate({
      to: testEmailAddress,
      smtpConfig: formData.smtp_host ? {
        host: formData.smtp_host,
        port: formData.smtp_port,
        encryption: formData.smtp_encryption,
        username: formData.smtp_username,
        password: formData.smtp_password_encrypted,
        from_name: formData.smtp_from_name,
        from_email: formData.from_email,
      } : undefined,
    });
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
            <Server className="h-5 w-5" />
            SMTP Email Configuration
          </DialogTitle>
          <DialogDescription>
            Configure SMTP settings for sending emails from the CRM.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Enable/Disable Toggle */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div>
              <Label className="font-medium">Enable SMTP</Label>
              <p className="text-xs text-muted-foreground">Use SMTP for all outgoing emails</p>
            </div>
            <Switch
              checked={formData.is_enabled}
              onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
            />
          </div>

          {/* SMTP Host & Port */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>SMTP Host *</Label>
              <Input
                value={formData.smtp_host}
                onChange={(e) => setFormData({ ...formData, smtp_host: e.target.value })}
                placeholder="smtp.example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Port *</Label>
              <Input
                type="number"
                value={formData.smtp_port}
                onChange={(e) => setFormData({ ...formData, smtp_port: parseInt(e.target.value) || 587 })}
                placeholder="587"
              />
            </div>
          </div>

          {/* Encryption */}
          <div className="space-y-2">
            <Label>Encryption</Label>
            <Select 
              value={formData.smtp_encryption} 
              onValueChange={(val) => setFormData({ ...formData, smtp_encryption: val })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="ssl">SSL</SelectItem>
                <SelectItem value="tls">TLS (Recommended)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Username & Password */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Username</Label>
              <Input
                value={formData.smtp_username}
                onChange={(e) => setFormData({ ...formData, smtp_username: e.target.value })}
                placeholder="user@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                value={formData.smtp_password_encrypted}
                onChange={(e) => setFormData({ ...formData, smtp_password_encrypted: e.target.value })}
                placeholder="••••••••"
              />
            </div>
          </div>

          {/* From Name & Email */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>From Name *</Label>
              <Input
                value={formData.smtp_from_name}
                onChange={(e) => setFormData({ ...formData, smtp_from_name: e.target.value })}
                placeholder="CRM System"
              />
            </div>
            <div className="space-y-2">
              <Label>From Email *</Label>
              <Input
                type="email"
                value={formData.from_email}
                onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                placeholder="noreply@example.com"
              />
            </div>
          </div>

          {/* Email Priority */}
          <div className="space-y-2">
            <Label>Email Routing Priority</Label>
            <Select 
              value={formData.email_priority} 
              onValueChange={(val) => setFormData({ ...formData, email_priority: val })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="smtp">SMTP (Primary)</SelectItem>
                <SelectItem value="oauth">OAuth (Gmail/Outlook)</SelectItem>
                <SelectItem value="fallback">SMTP with OAuth Fallback</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Choose how emails should be routed when SMTP is enabled.
            </p>
          </div>

          <Separator />

          {/* Test SMTP Connection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Test Connection</Label>
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleTestConnection}
              disabled={isTesting || !formData.smtp_host || !formData.from_email}
              className="w-full"
            >
              {isTesting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4 mr-2" />
              )}
              Test SMTP Connection
            </Button>
          </div>

          {/* Send Test Email */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Send Test Email</Label>
            <div className="flex gap-2">
              <Input
                type="email"
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                placeholder="recipient@example.com"
                className="flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleSendTestEmail}
                disabled={sendTestEmail.isPending || !testEmailAddress}
              >
                {sendTestEmail.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Send Test
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Send a branded test email to verify the complete email pipeline.
            </p>
          </div>

          {/* Test Result */}
          {testResult && (
            <Alert variant={testResult === 'success' ? 'default' : 'destructive'}>
              {testResult === 'success' ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertDescription>{testMessage}</AlertDescription>
            </Alert>
          )}

          {/* Submit */}
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Settings
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SmtpConfig;
