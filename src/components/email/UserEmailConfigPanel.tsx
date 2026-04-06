import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  Mail, Plus, Trash2, CheckCircle2, XCircle, Loader2, Shield, Star, TestTube,
  Server, AlertTriangle,
} from 'lucide-react';
import { useUserEmailConfig, UserEmailConfig } from '@/hooks/useUserEmailConfig';

const PRESETS: Record<string, { host: string; port: number; encryption: string }> = {
  gmail: { host: 'smtp.gmail.com', port: 587, encryption: 'tls' },
  outlook: { host: 'smtp.office365.com', port: 587, encryption: 'tls' },
  yahoo: { host: 'smtp.mail.yahoo.com', port: 465, encryption: 'ssl' },
  custom: { host: '', port: 587, encryption: 'tls' },
};

interface ConfigFormState {
  id?: string;
  config_type: 'smtp' | 'google_oauth' | 'microsoft_oauth';
  email_address: string;
  smtp_host: string;
  smtp_port: number;
  smtp_encryption: string;
  smtp_username: string;
  smtp_password_encrypted: string;
  from_name: string;
}

const defaultForm: ConfigFormState = {
  config_type: 'smtp',
  email_address: '',
  smtp_host: '',
  smtp_port: 587,
  smtp_encryption: 'tls',
  smtp_username: '',
  smtp_password_encrypted: '',
  from_name: '',
};

const UserEmailConfigPanel: React.FC = () => {
  const {
    emailConfigs, isLoading, saveConfig, deleteConfig, testConnection, setDefault,
  } = useUserEmailConfig();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<ConfigFormState>(defaultForm);
  const [preset, setPreset] = useState('custom');

  const openNew = () => {
    setForm(defaultForm);
    setPreset('custom');
    setDialogOpen(true);
  };

  const openEdit = (c: UserEmailConfig) => {
    setForm({
      id: c.id,
      config_type: c.config_type,
      email_address: c.email_address,
      smtp_host: c.smtp_host || '',
      smtp_port: c.smtp_port || 587,
      smtp_encryption: c.smtp_encryption || 'tls',
      smtp_username: c.smtp_username || '',
      smtp_password_encrypted: c.smtp_password_encrypted || '',
      from_name: c.from_name || '',
    });
    // detect preset
    const match = Object.entries(PRESETS).find(([, v]) => v.host === c.smtp_host);
    setPreset(match ? match[0] : 'custom');
    setDialogOpen(true);
  };

  const handlePresetChange = (value: string) => {
    setPreset(value);
    if (value !== 'custom') {
      const p = PRESETS[value];
      setForm(prev => ({
        ...prev,
        smtp_host: p.host,
        smtp_port: p.port,
        smtp_encryption: p.encryption,
      }));
    }
  };

  const handleSave = () => {
    saveConfig.mutate(form as any, { onSuccess: () => setDialogOpen(false) });
  };

  const handleTest = () => {
    testConnection.mutate(form as any);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              My Email Accounts
            </CardTitle>
            <CardDescription>
              Configure your personal email account(s) for sending CRM emails. Emails will be sent from your address instead of the system default.
            </CardDescription>
          </div>
          <Button onClick={openNew} size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Add Account
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : emailConfigs.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">No email account configured</p>
              <p className="text-sm text-muted-foreground">
                Emails will be sent using the system default. Add your own email for personalized sending.
              </p>
            </div>
            <Button onClick={openNew} variant="outline" className="gap-2">
              <Plus className="h-4 w-4" />
              Configure Email Account
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {emailConfigs.map((config) => (
              <div
                key={config.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mail className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{config.email_address}</span>
                      {config.is_default && (
                        <Badge variant="secondary" className="text-[10px] gap-1">
                          <Star className="h-3 w-3" /> Default
                        </Badge>
                      )}
                      {config.is_verified ? (
                        <Badge variant="outline" className="text-[10px] text-green-600 border-green-200 gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-200 gap-1">
                          <XCircle className="h-3 w-3" /> Unverified
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {config.config_type === 'smtp'
                        ? `SMTP · ${config.smtp_host || 'Not configured'}:${config.smtp_port || 587}`
                        : config.config_type === 'google_oauth'
                          ? 'Google OAuth'
                          : 'Microsoft OAuth'}
                      {config.from_name ? ` · ${config.from_name}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!config.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDefault.mutate(config.id)}
                      className="text-xs"
                    >
                      Set Default
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => openEdit(config)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => deleteConfig.mutate(config.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Config Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                {form.id ? 'Edit' : 'Add'} Email Account
              </DialogTitle>
              <DialogDescription>
                Configure SMTP settings to send emails from your own account.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Provider Preset */}
              <div className="space-y-2">
                <Label>Email Provider</Label>
                <Select value={preset} onValueChange={handlePresetChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gmail">Gmail (Google)</SelectItem>
                    <SelectItem value="outlook">Outlook / Office 365</SelectItem>
                    <SelectItem value="yahoo">Yahoo Mail</SelectItem>
                    <SelectItem value="custom">Custom SMTP</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              {/* Email & Display Name */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Email Address *</Label>
                  <Input
                    type="email"
                    placeholder="you@company.com"
                    value={form.email_address}
                    onChange={e => setForm(p => ({ ...p, email_address: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Display Name</Label>
                  <Input
                    placeholder="Your Name"
                    value={form.from_name}
                    onChange={e => setForm(p => ({ ...p, from_name: e.target.value }))}
                  />
                </div>
              </div>

              {/* SMTP Settings */}
              <div className="space-y-3">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  SMTP Server Settings
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>SMTP Host</Label>
                    <Input
                      placeholder="smtp.gmail.com"
                      value={form.smtp_host}
                      onChange={e => setForm(p => ({ ...p, smtp_host: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Port</Label>
                    <Input
                      type="number"
                      value={form.smtp_port}
                      onChange={e => setForm(p => ({ ...p, smtp_port: parseInt(e.target.value) || 587 }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Encryption</Label>
                  <Select
                    value={form.smtp_encryption}
                    onValueChange={v => setForm(p => ({ ...p, smtp_encryption: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tls">TLS (STARTTLS)</SelectItem>
                      <SelectItem value="ssl">SSL/TLS</SelectItem>
                      <SelectItem value="none">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Credentials */}
              <div className="space-y-3">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Authentication
                </Label>
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    placeholder="your-email@company.com"
                    value={form.smtp_username}
                    onChange={e => setForm(p => ({ ...p, smtp_username: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password / App Password</Label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={form.smtp_password_encrypted}
                    onChange={e => setForm(p => ({ ...p, smtp_password_encrypted: e.target.value }))}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    For Gmail, use an App Password. For Outlook, use your account password or App Password.
                  </p>
                </div>
              </div>

              {/* Security Notice */}
              <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
                <Shield className="h-4 w-4 text-primary mt-0.5" />
                <p className="text-xs text-muted-foreground">
                  Your credentials are stored securely and only used to send emails on your behalf. We recommend using App Passwords for Gmail and Outlook.
                </p>
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-2">
                <Button
                  variant="outline"
                  onClick={handleTest}
                  disabled={testConnection.isPending || !form.smtp_host}
                  className="gap-2"
                >
                  {testConnection.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <TestTube className="h-4 w-4" />
                  )}
                  Test Connection
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saveConfig.isPending || !form.email_address}
                    className="gap-2"
                  >
                    {saveConfig.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Account
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default UserEmailConfigPanel;
