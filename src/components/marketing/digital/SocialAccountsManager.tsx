import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import { useSocialAccounts } from '@/hooks/useDigitalMarketing';
import { toast } from 'sonner';
import {
  Facebook, Instagram, Linkedin, Twitter, Youtube,
  Plus, Wifi, Globe, AlertTriangle, CheckCircle,
  XCircle, Loader2, Trash2, Edit, RefreshCw,
  Megaphone, Clock, TestTube
} from 'lucide-react';

// ── Platform config ───────────────────────────────────────────────
const PLATFORMS = [
  { value: 'facebook', label: 'Facebook', icon: Facebook, color: 'text-blue-600' },
  { value: 'instagram', label: 'Instagram', icon: Instagram, color: 'text-pink-500' },
  { value: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: 'text-blue-700' },
  { value: 'twitter', label: 'X (Twitter)', icon: Twitter, color: 'text-sky-500' },
  { value: 'youtube', label: 'YouTube', icon: Youtube, color: 'text-red-600' },
] as const;

const getPlatform = (key: string) => PLATFORMS.find(p => p.value === key);

// ── Status config ─────────────────────────────────────────────────
const STATUS_MAP: Record<string, {
  label: string;
  icon: React.ReactNode;
  badgeClass: string;
  description: string;
}> = {
  connected: {
    label: 'Connected',
    icon: <CheckCircle className="w-3.5 h-3.5" />,
    badgeClass: 'bg-green-500/15 text-green-700 dark:text-green-300 border-green-400/30',
    description: 'Account is active and ready for posting',
  },
  not_connected: {
    label: 'Not Connected',
    icon: <XCircle className="w-3.5 h-3.5" />,
    badgeClass: 'bg-destructive/15 text-destructive border-destructive/30',
    description: 'Connection test pending or failed',
  },
  expired: {
    label: 'Expired',
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    badgeClass: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border-yellow-400/30',
    description: 'Token has expired – reconnect required',
  },
  error: {
    label: 'Error',
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    badgeClass: 'bg-destructive/15 text-destructive border-destructive/30',
    description: 'Connection error detected',
  },
};

const SocialAccountsManager: React.FC = () => {
  const {
    accounts, isLoading, addAccount, updateAccount,
    softDeleteAccount, testConnection, reconnectAccount, initiateOAuth, reconnectRequired,
  } = useSocialAccounts();

  // Dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<any>(null);
  const [reconnectOpen, setReconnectOpen] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Add form
  const [platform, setPlatform] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accessToken, setAccessToken] = useState('');

  // Edit form
  const [editName, setEditName] = useState('');
  const [editToken, setEditToken] = useState('');

  // Reconnect form
  const [reconnectToken, setReconnectToken] = useState('');

  // Testing state
  const [testing, setTesting] = useState<string | null>(null);

  // ── Handlers ────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!platform || !accountName) return;
    addAccount.mutate(
      { platform, account_name: accountName, access_token: accessToken || undefined },
      {
        onSuccess: () => {
          setAddOpen(false);
          setPlatform('');
          setAccountName('');
          setAccessToken('');
        },
      }
    );
  };

  const handleTest = async (accountId: string) => {
    setTesting(accountId);
    try {
      const result = await testConnection(accountId);
      if (result.success) {
        toast.success('Connection verified! Account is active.');
      } else {
        toast.error(result.error || 'Connection test failed');
      }
    } catch (err: any) {
      toast.error(err.message || 'Test failed');
    } finally {
      setTesting(null);
    }
  };

  const handleEdit = () => {
    if (!editAccount) return;
    const updates: any = {};
    if (editName && editName !== editAccount.account_name) updates.account_name = editName;
    if (editToken) updates.access_token = editToken;
    if (Object.keys(updates).length === 0) {
      setEditAccount(null);
      return;
    }
    updateAccount.mutate(
      { id: editAccount.id, ...updates },
      { onSuccess: () => { setEditAccount(null); setEditName(''); setEditToken(''); } }
    );
  };

  const handleReconnect = async () => {
    if (!reconnectOpen || !reconnectToken) return;
    try {
      await reconnectAccount(reconnectOpen.id, reconnectToken);
      toast.success('Account reconnected and tested!');
      setReconnectOpen(null);
      setReconnectToken('');
    } catch (err: any) {
      toast.error(err.message || 'Reconnect failed');
    }
  };

  const handleOAuthReconnect = async (account: any) => {
    try {
      toast.info(`Opening ${account.platform} login...`);
      await initiateOAuth(account.id, account.platform);
      toast.success('Account reconnected via OAuth!');
    } catch (err: any) {
      toast.error(err.message || 'OAuth reconnect failed');
    }
  };

  const handleDelete = (id: string) => {
    softDeleteAccount.mutate(id, { onSuccess: () => setDeleteConfirm(null) });
  };

  const openEdit = (account: any) => {
    setEditAccount(account);
    setEditName(account.account_name);
    setEditToken('');
  };

  const sc = (status: string) => STATUS_MAP[status] || STATUS_MAP.not_connected;

  return (
    <div className="space-y-6">
      {/* ── Reconnect Alert Banner ──────────────────────────────── */}
      {reconnectRequired.length > 0 && (
        <Alert variant="destructive" className="border-yellow-400/50 bg-yellow-500/10">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertTitle className="text-yellow-700 dark:text-yellow-300">
            {reconnectRequired.length} account{reconnectRequired.length > 1 ? 's' : ''} need{reconnectRequired.length === 1 ? 's' : ''} reconnection
          </AlertTitle>
          <AlertDescription className="text-yellow-600/80 dark:text-yellow-400/80">
            {reconnectRequired.map((a: any) => a.account_name).join(', ')} —
            expired or invalid tokens detected. Reconnect to restore posting.
          </AlertDescription>
        </Alert>
      )}

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Social Accounts</h2>
          <p className="text-sm text-muted-foreground">
            Connect, test, and manage your social media accounts
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-1.5">
          <Plus className="w-4 h-4" /> Connect Account
        </Button>
      </div>

      {/* ── Summary Stats ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Accounts', value: accounts.length, icon: <Globe className="w-4 h-4" />, color: 'text-primary' },
          { label: 'Connected', value: accounts.filter((a: any) => a.connection_status === 'connected').length, icon: <Wifi className="w-4 h-4" />, color: 'text-green-500' },
          { label: 'Need Attention', value: accounts.filter((a: any) => a.connection_status !== 'connected').length, icon: <AlertTriangle className="w-4 h-4" />, color: 'text-yellow-500' },
          { label: 'Can Post', value: accounts.filter((a: any) => a.can_post).length, icon: <Megaphone className="w-4 h-4" />, color: 'text-blue-500' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-3 flex items-center gap-3">
              <div className={s.color}>{s.icon}</div>
              <div>
                <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Accounts List ──────────────────────────────────────── */}
      {isLoading ? (
        <div className="py-8 text-center text-muted-foreground">Loading accounts...</div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium text-foreground mb-2">No accounts connected</h3>
            <p className="text-sm text-muted-foreground mb-4">Connect your social media accounts to start posting</p>
            <Button onClick={() => setAddOpen(true)}><Plus className="w-4 h-4 mr-2" /> Connect Account</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {accounts.map((account: any) => {
            const plt = getPlatform(account.platform);
            const status = sc(account.connection_status);
            const PIcon = plt?.icon || Globe;
            const isTesting = testing === account.id;

            return (
              <Card key={account.id} className={account.requires_reconnect ? 'border-yellow-400/50' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    {/* Left: icon + info */}
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`mt-0.5 ${plt?.color || 'text-muted-foreground'}`}>
                        <PIcon className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-foreground">{account.account_name}</h3>
                          <Badge variant="outline" className={`text-[10px] gap-1 ${status.badgeClass}`}>
                            {status.icon} {status.label}
                          </Badge>
                          {account.requires_reconnect && (
                            <Badge className="text-[10px] gap-1 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border-yellow-400/30">
                              <RefreshCw className="w-3 h-3" /> Reconnect Required
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {plt?.label || account.platform} • Added {new Date(account.created_at).toLocaleDateString()}
                        </p>

                        {/* Permission Badges */}
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center gap-1 text-xs">
                            {account.can_post ? (
                              <Badge variant="outline" className="text-[10px] gap-1 bg-green-500/10 text-green-600 border-green-400/20">
                                <CheckCircle className="w-3 h-3" /> Post
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] gap-1 bg-destructive/10 text-destructive border-destructive/20">
                                <XCircle className="w-3 h-3" /> Post
                              </Badge>
                            )}
                            {account.can_run_ads ? (
                              <Badge variant="outline" className="text-[10px] gap-1 bg-green-500/10 text-green-600 border-green-400/20">
                                <CheckCircle className="w-3 h-3" /> Ads
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] gap-1 bg-muted text-muted-foreground">
                                <XCircle className="w-3 h-3" /> Ads
                              </Badge>
                            )}
                        </div>

                          {account.last_token_check && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Last check: {new Date(account.last_token_check).toLocaleString()}
                            </span>
                          )}
                        </div>

                        {/* Error message */}
                        {account.error_message && (
                          <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            {account.error_message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant={account.requires_reconnect ? 'default' : 'outline'}
                        className="gap-1.5 text-xs"
                        disabled={isTesting}
                        onClick={() => account.requires_reconnect ? setReconnectOpen(account) : handleTest(account.id)}
                      >
                        {isTesting ? (
                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Testing...</>
                        ) : account.requires_reconnect ? (
                          <><RefreshCw className="w-3.5 h-3.5" /> Reconnect</>
                        ) : (
                          <><TestTube className="w-3.5 h-3.5" /> Test</>
                        )}
                      </Button>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(account)}>
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => setDeleteConfirm(account.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Add Account Dialog ─────────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Plus className="w-5 h-5" /> Connect Social Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger><SelectValue placeholder="Select platform" /></SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map(p => (
                    <SelectItem key={p.value} value={p.value}>
                      <span className="flex items-center gap-2"><p.icon className={`w-4 h-4 ${p.color}`} /> {p.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Account Name / Page Name</Label>
              <Input value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="e.g. Cybaem Tech" />
            </div>
            <div>
              <Label>Access Token (optional)</Label>
              <Input
                type="password"
                value={accessToken}
                onChange={e => setAccessToken(e.target.value)}
                placeholder="Paste your platform API token"
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                You can add the token later and test the connection to activate the account.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!platform || !accountName || addAccount.isPending}>
              {addAccount.isPending ? 'Adding...' : 'Add Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Account Dialog ────────────────────────────────── */}
      <Dialog open={!!editAccount} onOpenChange={() => setEditAccount(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Edit className="w-5 h-5" /> Edit Account</DialogTitle>
          </DialogHeader>
          {editAccount && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {(() => { const P = getPlatform(editAccount.platform); return P ? <P.icon className={`w-5 h-5 ${P.color}`} /> : null; })()}
                <span className="font-medium">{getPlatform(editAccount.platform)?.label}</span>
              </div>
              <div>
                <Label>Account Name</Label>
                <Input value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div>
                <Label>Update Access Token</Label>
                <Input type="password" value={editToken} onChange={e => setEditToken(e.target.value)} placeholder="Leave blank to keep current token" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditAccount(null)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={updateAccount.isPending}>
              {updateAccount.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Reconnect Dialog ───────────────────────────────────── */}
      <Dialog open={!!reconnectOpen} onOpenChange={() => setReconnectOpen(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-yellow-600" /> Reconnect Account
            </DialogTitle>
          </DialogHeader>
          {reconnectOpen && (
            <div className="space-y-4">
              <Alert className="border-yellow-400/50 bg-yellow-500/10">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-sm">
                  <strong>{reconnectOpen.account_name}</strong>'s token has expired or is invalid.
                  {reconnectOpen.error_message && (
                    <span className="block mt-1 text-xs text-destructive">{reconnectOpen.error_message}</span>
                  )}
                </AlertDescription>
              </Alert>

              {/* OAuth Reconnect (for supported platforms) */}
              {['facebook', 'instagram', 'linkedin'].includes(reconnectOpen.platform) && (
                <div className="space-y-2">
                  <Button
                    className="w-full gap-2"
                    onClick={() => {
                      handleOAuthReconnect(reconnectOpen);
                      setReconnectOpen(null);
                    }}
                  >
                    <Globe className="w-4 h-4" /> Reconnect via OAuth (Recommended)
                  </Button>
                  <p className="text-[10px] text-muted-foreground text-center">
                    Opens {reconnectOpen.platform} login to securely refresh your token
                  </p>
                  <div className="relative my-2">
                    <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
                    <div className="relative flex justify-center text-[10px] uppercase text-muted-foreground"><span className="bg-background px-2">or paste token manually</span></div>
                  </div>
                </div>
              )}

              <div>
                <Label>Access Token</Label>
                <Input
                  type="password"
                  value={reconnectToken}
                  onChange={e => setReconnectToken(e.target.value)}
                  placeholder="Paste your new platform API token"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Generate a new token from your platform's developer settings.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReconnectOpen(null)}>Cancel</Button>
            <Button onClick={handleReconnect} disabled={!reconnectToken}>
              <RefreshCw className="w-4 h-4 mr-1" /> Reconnect & Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ────────────────────────────────── */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" /> Remove Account
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will remove the account from your active posting list. Any scheduled posts for this account will not be published.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteConfirm && handleDelete(deleteConfirm)} disabled={softDeleteAccount.isPending}>
              {softDeleteAccount.isPending ? 'Removing...' : 'Remove Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SocialAccountsManager;
