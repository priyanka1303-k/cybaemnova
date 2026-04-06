import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Mail, Link2, Unlink, RefreshCw, Loader2, CheckCircle2, Clock, Plus,
  Trash2, XCircle, Shield, Star, TestTube, Server, AlertTriangle, Users, Edit2,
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
  display_name: string;
  is_shared: boolean;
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
  display_name: '',
  is_shared: false,
};

const UnifiedEmailAccountsPanel: React.FC = () => {
  const {
    accounts: oauthAccounts, isLoading: oauthLoading, isSyncing, configuredProviders,
    connectProvider, disconnectAccount, syncEmails,
  } = useEmailOAuth();
  const [disconnectId, setDisconnectId] = useState<string | null>(null);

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
      display_name: (c as any).display_name || '',
      is_shared: (c as any).is_shared || false,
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

  // Merge all accounts for table view
  const allAccounts = [
    ...oauthAccounts.map(a => ({
      id: a.id,
      source: 'oauth' as const,
      name: getProviderLabel(a.provider),
      email: a.email,
      type: getProviderLabel(a.provider),
      status: a.is_active ? 'Connected' : 'Inactive',
      statusColor: a.is_active ? 'text-green-600' : 'text-muted-foreground',
      isDefault: false,
      isShared: false,
      isVerified: a.is_active,
      icon: getProviderIcon(a.provider),
      lastSync: a.last_sync_at,
      raw: a,
    })),
    ...emailConfigs.map(c => ({
      id: c.id,
      source: 'smtp' as const,
      name: (c as any).display_name || c.from_name || c.email_address.split('@')[0],
      email: c.email_address,
      type: 'SMTP',
      status: c.is_verified ? 'Active' : 'Unverified',
      statusColor: c.is_verified ? 'text-green-600' : 'text-amber-600',
      isDefault: c.is_default || false,
      isShared: (c as any).is_shared || false,
      isVerified: c.is_verified || false,
      icon: '📧',
      lastSync: null,
      raw: c,
    })),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          Email Accounts
        </CardTitle>
        <CardDescription>
          Connect multiple email accounts via OAuth or SMTP. Select sender identity when composing emails.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick actions */}
        <div className="flex flex-wrap gap-2">
          <div className="flex flex-col gap-1">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => connectProvider('google')} disabled={oauthLoading || !configuredProviders.google}>
              <span className="text-base">🔴</span> Connect Gmail
            </Button>
            {!configuredProviders.google && !oauthLoading && (
              <p className="text-[10px] text-muted-foreground">Not configured yet</p>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => connectProvider('microsoft')} disabled={oauthLoading || !configuredProviders.microsoft}>
              <span className="text-base">🔵</span> Connect Outlook
            </Button>
            {!configuredProviders.microsoft && !oauthLoading && (
              <p className="text-[10px] text-muted-foreground">Not configured yet</p>
            )}
          </div>
          <Button onClick={openNew} size="sm" variant="outline" className="gap-2">
            <Plus className="h-4 w-4" /> Add SMTP
          </Button>
        </div>

        <Separator />

        {/* Combined table view */}
        {(oauthLoading || smtpLoading) ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : allAccounts.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-muted flex items-center justify-center">
              <Mail className="h-7 w-7 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">No email accounts connected</p>
              <p className="text-sm text-muted-foreground">Connect Gmail, Outlook, or add an SMTP account to start sending emails.</p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-xs">Name</TableHead>
                  <TableHead className="text-xs">Email</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allAccounts.map(acct => (
                  <TableRow key={`${acct.source}-${acct.id}`} className="hover:bg-muted/20">
                    <TableCell className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{acct.icon}</span>
                        <div>
                          <span className="font-medium text-sm">{acct.name}</span>
                          <div className="flex items-center gap-1 mt-0.5">
                            {acct.isDefault && (
                              <Badge variant="secondary" className="text-[9px] h-4 gap-0.5 px-1">
                                <Star className="h-2.5 w-2.5" /> Default
                              </Badge>
                            )}
                            {acct.isShared && (
                              <Badge variant="outline" className="text-[9px] h-4 gap-0.5 px-1">
                                <Users className="h-2.5 w-2.5" /> Shared
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{acct.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">{acct.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {acct.isVerified ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-amber-500" />
                        )}
                        <span className={`text-xs ${acct.statusColor}`}>{acct.status}</span>
                      </div>
                      {acct.lastSync && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          Synced {formatDistanceToNow(new Date(acct.lastSync), { addSuffix: true })}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {acct.source === 'oauth' && (
                          <>
                            <Button variant="ghost" size="sm" className="h-7 text-[11px] gap-1" onClick={() => syncEmails(acct.id)} disabled={isSyncing}>
                              {isSyncing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                              Sync
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 text-[11px] text-destructive gap-1" onClick={() => setDisconnectId(acct.id)}>
                              <Unlink className="h-3 w-3" /> Disconnect
                            </Button>
                          </>
                        )}
                        {acct.source === 'smtp' && (
                          <>
                            {!acct.isDefault && (
                              <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={() => setDefault.mutate(acct.id)}>
                                Set Default
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" className="h-7 text-[11px] gap-1" onClick={() => testConnection.mutate(acct.raw as any)}>
                              {testConnection.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <TestTube className="h-3 w-3" />}
                              Test
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(acct.raw as UserEmailConfig)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteConfig.mutate(acct.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* How it works */}
        <div className="rounded-lg bg-muted/50 p-4 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground text-sm">How it works:</p>
          <p>• OAuth: Emails sent from CRM appear in your real inbox's Sent folder with auto-sync</p>
          <p>• SMTP: Emails are sent directly via your mail server credentials</p>
          <p>• Select sender identity from the "From" dropdown in email composer</p>
          <p>• Shared accounts are visible to team members for collaborative sending</p>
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
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
                <Label>Display Name *</Label>
                <Input placeholder="e.g. Rohan / Sales Team" value={form.display_name} onChange={e => setForm(p => ({ ...p, display_name: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>From Name (in emails)</Label>
                <Input placeholder="Your Name" value={form.from_name} onChange={e => setForm(p => ({ ...p, from_name: e.target.value }))} />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch
                  checked={form.is_shared}
                  onCheckedChange={(checked) => setForm(p => ({ ...p, is_shared: checked }))}
                />
                <Label className="text-sm flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" /> Shared Account
                </Label>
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
