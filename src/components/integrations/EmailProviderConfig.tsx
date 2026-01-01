import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, Save, Mail, ExternalLink } from 'lucide-react';
import { IntegrationSetting } from '@/hooks/useIntegrationSettings';

interface EmailProviderConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integration: IntegrationSetting | null;
  onSave: (data: Partial<IntegrationSetting>) => void;
  isSaving: boolean;
}

const EmailProviderConfig: React.FC<EmailProviderConfigProps> = ({
  open,
  onOpenChange,
  integration,
  onSave,
  isSaving,
}) => {
  const [formData, setFormData] = useState({
    from_email: '',
    allow_sales_email: true,
    auto_log_emails: true,
    sla_emails_enabled: true,
    is_enabled: false,
  });
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    if (integration) {
      setFormData({
        from_email: integration.from_email || '',
        allow_sales_email: integration.allow_sales_email ?? true,
        auto_log_emails: integration.auto_log_emails ?? true,
        sla_emails_enabled: integration.sla_emails_enabled ?? true,
        is_enabled: integration.is_enabled || false,
      });
    }
  }, [integration]);

  const handleOAuthConnect = async () => {
    setIsConnecting(true);
    
    // In production, this would redirect to OAuth flow
    // For now, simulate OAuth connection
    setTimeout(() => {
      setIsConnecting(false);
      onSave({
        connection_status: 'connected',
        oauth_access_token: 'simulated_token',
        is_enabled: true,
      });
    }, 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const isGmail = integration?.integration_name === 'gmail';
  const isOutlook = integration?.integration_name === 'outlook';
  const isConnected = integration?.connection_status === 'connected';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Configure {isGmail ? 'Gmail' : isOutlook ? 'Outlook' : 'Email'} Integration
          </DialogTitle>
          <DialogDescription>
            Connect your email account to send and track emails directly from CRM.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* OAuth Connection */}
          {!isConnected ? (
            <div className="p-6 border rounded-lg text-center space-y-4">
              <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${isGmail ? 'bg-red-100' : 'bg-blue-100'}`}>
                <Mail className={`h-8 w-8 ${isGmail ? 'text-red-600' : 'text-blue-600'}`} />
              </div>
              <div>
                <h3 className="font-semibold">Connect {isGmail ? 'Google' : 'Microsoft'} Account</h3>
                <p className="text-sm text-muted-foreground">
                  Authenticate with {isGmail ? 'Google' : 'Microsoft'} to start sending emails
                </p>
              </div>
              <Button 
                onClick={handleOAuthConnect}
                disabled={isConnecting}
                className={isGmail ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}
              >
                {isConnecting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ExternalLink className="h-4 w-4 mr-2" />
                )}
                Connect {isGmail ? 'Gmail' : 'Outlook'}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Connected Status */}
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <Mail className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-green-800">Account Connected</p>
                  <p className="text-sm text-green-600">{integration?.from_email || 'Email account linked'}</p>
                </div>
              </div>

              {/* Default From Email */}
              <div className="space-y-2">
                <Label>Default From Email</Label>
                <Input
                  type="email"
                  value={formData.from_email}
                  onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                  placeholder="sender@company.com"
                />
              </div>

              {/* Toggle Options */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label>Allow Sales to Send Emails</Label>
                    <p className="text-xs text-muted-foreground">Sales team can send emails from CRM</p>
                  </div>
                  <Switch
                    checked={formData.allow_sales_email}
                    onCheckedChange={(checked) => setFormData({ ...formData, allow_sales_email: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label>Auto-Log Emails to CRM</Label>
                    <p className="text-xs text-muted-foreground">Track incoming & outgoing emails</p>
                  </div>
                  <Switch
                    checked={formData.auto_log_emails}
                    onCheckedChange={(checked) => setFormData({ ...formData, auto_log_emails: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label>Enable SLA/Escalation Emails</Label>
                    <p className="text-xs text-muted-foreground">Auto-send SLA alerts via email</p>
                  </div>
                  <Switch
                    checked={formData.sla_emails_enabled}
                    onCheckedChange={(checked) => setFormData({ ...formData, sla_emails_enabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg bg-muted">
                  <div>
                    <Label>Enable Integration</Label>
                    <p className="text-xs text-muted-foreground">Turn email features on/off</p>
                  </div>
                  <Switch
                    checked={formData.is_enabled}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
                  />
                </div>
              </div>

              {/* Submit */}
              <div className="flex justify-end gap-2 pt-4">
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
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmailProviderConfig;
