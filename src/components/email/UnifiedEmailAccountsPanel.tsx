import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  Mail, Link2, Unlink, RefreshCw, Loader2, CheckCircle2, Clock, Plus,
  Trash2, XCircle, Shield, Star, TestTube, Server, AlertTriangle,
} from 'lucide-react';
import { useEmailOAuth } from '@/hooks/useEmailOAuth';
import { useUserEmailConfig, UserEmailConfig } from '@/hooks/useUserEmailConfig';
import { formatDistanceToNow } from 'date-fns';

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

const UnifiedEmailAccountsPanel: React.FC = () => {
  // OAuth state
  const {
    accounts: oauthAccounts, isLoading: oauthLoading, isSyncing, configuredProviders,
    connectProvider, disconnectAccount, syncEmails,
  } = useEmailOAuth();
  const [disconnectId, setDisconnectId] = useState<string | null>(null);

  // SMTP state
  const {
    emailConfigs, isLoading: smtpLoading, saveConfig, deleteConfig, testConnection, setDefault,
  } = useUserEmailConfig();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<ConfigFormState>(defaultForm);
  const [preset, setPreset] = useState('custom');

  const openNew = () => { setForm(defaultForm); setPreset('custom'); setDialogOpen(true); };

  const openEdit = (c: UserEmailConfig) => {
    setForm({
      id: c.id, config_type: c.config_type, email_address: c.email_address,
      smtp_host: c.smtp_host || '', smtp_port: c.smtp_port || 587,
      smtp_encryption: c.smtp_encryption || 'tls', smtp_username: c.smtp_username || '',
      smtp_password_encrypted: c.smtp_password_encrypted || '', from_name: c.from_name || '',
    });
    const match = Object.entries(PRESETS).find(([, v]) => v.host === c.smtp_host);
    setPreset(match ? match[0] : 'custom');
    setDialogOpen(true);
  };

  const handlePresetChange = (value: string) => {
    setPreset(value);
    if (value !== 'custom') {
      const p = PRESETS[value];
      setForm(prev => ({ ...prev, smtp_host: p.host, smtp_port: p.port, smtp_encryption: p.encryption }));
    }
  };

  const getProviderIcon = (provider: string) => provider === 'google' ? '🔴' : provider === 'microsoft' ? '🔵' : '📧';
  const getProviderLabel = (provider: string) => provider === 'google' ? 'Gmail' : provider === 'microsoft' ? 'Outlook' : provider;

  const totalAccounts = oauthAccounts.length + emailConfigs.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          Email Accounts
        </CardTitle>
        <CardDescription>
          Connect your email via OAuth (recommended) or SMTP for seamless 2-way sync and sending.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="oauth" className="w-full">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="oauth" className="gap-2">
              <Link2 className="h-4 w-4" />
              OAuth (Recommended)
            </TabsTrigger>
            <TabsTrigger value="smtp" className="gap-2">
              <Server className="h-4 w-4" />
              SMTP
            </TabsTrigger>
          </TabsList>

          {/* === OAuth Tab === */}
          <TabsContent value="oauth" className="space-y-4 mt-4">
            <div className="flex flex-wrap gap-3">
              <div className="flex flex-col gap-1">
                <Button variant="outline" className="gap-2" onClick={() => connectProvider('google')} disabled={oauthLoading || !configuredProviders.google}>
                  <span className="text-lg">🔴</span> Connect Gmail
                </Button>
                {!configuredProviders.google && !oauthLoading && (
                  <p className="text-xs text-muted-foreground">Not configured yet</p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <Button variant="outline" className="gap-2" onClick={() => connectProvider('microsoft')} disabled={oauthLoading || !configuredProviders.microsoft}>
                  <span className="text-lg">🔵</span> Connect Outlook
                </Button>
                {!configuredProviders.microsoft && !oauthLoading && (
                  <p className="text-xs text-muted-foreground">Not configured yet</p>
                )}
              </div>
            </div>

            {oauthLoading && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading...
              </div>
            )}

            {oauthAccounts.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  {oauthAccounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{getProviderIcon(account.provider)}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">{account.email}</span>
                            <Badge variant="outline" className="text-xs">{getProviderLabel(account.provider)}</Badge>
                            {account.is_active && (
                              <Badge className="bg-green-500/10 text-green-600 border-green-200 text-xs">
                                <CheckCircle2 className="h-3 w-3 mr-1" /> Connected
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {account.last_sync_at
                              ? `Last synced ${formatDistanceToNow(new Date(account.last_sync_at), { addSuffix: true })}`
                              : 'Never synced'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => syncEmails(account.id)} disabled={isSyncing} className="gap-1">
                          {isSyncing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                          Sync
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive gap-1" onClick={() => setDisconnectId(account.id)}>
                          <Unlink className="h-3 w-3" /> Disconnect
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {!oauthLoading && oauthAccounts.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                <Mail className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No OAuth accounts connected yet.</p>
              </div>
            )}
          </TabsContent>

          {/* === SMTP Tab === */}
          <TabsContent value="smtp" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Button onClick={openNew} size="sm" className="gap-2">
                <Plus className="h-4 w-4" /> Add SMTP Account
              </Button>
            </div>

            {smtpLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : emailConfigs.length === 0 ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-muted flex items-center justify-center">
                  <AlertTriangle className="h-7 w-7 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium">No SMTP account configured</p>
                  <p className="text-sm text-muted-foreground">Add your own SMTP email for manual sending.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {emailConfigs.map((config) => (
                  <div key={config.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Mail className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{config.email_address}</span>
                          {config.is_default && (
                            <Badge variant="secondary" className="text-[10px] gap-1"><Star className="h-3 w-3" /> Default</Badge>
                          )}
                          {config.is_verified ? (
                            <Badge variant="outline" className="text-[10px] text-green-600 border-green-200 gap-1"><CheckCircle2 className="h-3 w-3" /> Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-200 gap-1"><XCircle className="h-3 w-3" /> Unverified</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          SMTP · {config.smtp_host || 'Not configured'}:{config.smtp_port || 587}
                          {config.from_name ? ` · ${config.from_name}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!config.is_default && (
                        <Button variant="ghost" size="sm" onClick={() => setDefault.mutate(config.id)} className="text-xs">Set Default</Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => openEdit(config)}>Edit</Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteConfig.mutate(config.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* How it works */}
        <div className="rounded-lg bg-muted/50 p-4 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground text-sm">How it works:</p>
          <p>• OAuth: Emails sent from CRM appear in your real inbox's Sent folder with auto-sync</p>
          <p>• SMTP: Emails are sent directly via your mail server credentials</p>
          <p>• Full conversation threads are visible on each lead/prospect</p>
          <p>• Your credentials and tokens are securely stored</p>
        </div>
      </CardContent>

      {/* Disconnect OAuth Dialog */}
      <AlertDialog open={!!disconnectId} onOpenChange={() => setDisconnectId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Email Account?</AlertDialogTitle>
            <AlertDialogDescription>
              This will stop syncing emails from this account. Existing synced emails will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (disconnectId) disconnectAccount(disconnectId); setDisconnectId(null); }}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* SMTP Config Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              {form.id ? 'Edit' : 'Add'} SMTP Account
            </DialogTitle>
            <DialogDescription>Configure SMTP settings to send emails from your own account.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Email Provider</Label>
              <Select value={preset} onValueChange={handlePresetChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="gmail">Gmail (Google)</SelectItem>
                  <SelectItem value="outlook">Outlook / Office 365</SelectItem>
                  <SelectItem value="yahoo">Yahoo Mail</SelectItem>
                  <SelectItem value="custom">Custom SMTP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Email Address *</Label>
                <Input type="email" placeholder="you@company.com" value={form.email_address} onChange={e => setForm(p => ({ ...p, email_address: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Display Name</Label>
                <Input placeholder="Your Name" value={form.from_name} onChange={e => setForm(p => ({ ...p, from_name: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-3">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">SMTP Server Settings</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>SMTP Host</Label>
                  <Input placeholder="smtp.gmail.com" value={form.smtp_host} onChange={e => setForm(p => ({ ...p, smtp_host: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Port</Label>
                  <Input type="number" value={form.smtp_port} onChange={e => setForm(p => ({ ...p, smtp_port: parseInt(e.target.value) || 587 }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Encryption</Label>
                <Select value={form.smtp_encryption} onValueChange={v => setForm(p => ({ ...p, smtp_encryption: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tls">TLS (STARTTLS)</SelectItem>
                    <SelectItem value="ssl">SSL/TLS</SelectItem>
                    <SelectItem value="none">None</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-3">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Authentication</Label>
              <div className="space-y-2">
                <Label>Username</Label>
                <Input placeholder="your-email@company.com" value={form.smtp_username} onChange={e => setForm(p => ({ ...p, smtp_username: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Password / App Password</Label>
                <Input type="password" placeholder="••••••••" value={form.smtp_password_encrypted} onChange={e => setForm(p => ({ ...p, smtp_password_encrypted: e.target.value }))} />
                <p className="text-[10px] text-muted-foreground">For Gmail, use an App Password. For Outlook, use your account password or App Password.</p>
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
              <Shield className="h-4 w-4 text-primary mt-0.5" />
              <p className="text-xs text-muted-foreground">Your credentials are stored securely and only used to send emails on your behalf.</p>
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => testConnection.mutate(form as any)} disabled={testConnection.isPending || !form.smtp_host} className="gap-2">
                {testConnection.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
                Test Connection
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button onClick={() => saveConfig.mutate(form as any, { onSuccess: () => setDialogOpen(false) })} disabled={saveConfig.isPending || !form.email_address} className="gap-2">
                  {saveConfig.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Account
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default UnifiedEmailAccountsPanel;
