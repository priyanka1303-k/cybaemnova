import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Mail, RefreshCw, Loader2, CheckCircle2, XCircle, Wifi, WifiOff } from 'lucide-react';
import { useEmailSyncAccounts, type EmailSyncAccount } from '@/hooks/useEmailSyncAccounts';

const ProviderIcon: React.FC<{ provider: string; className?: string }> = ({ provider, className }) => (
  <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
    provider === 'google' ? 'bg-red-100' : 'bg-blue-100'
  } ${className}`}>
    <Mail className={`w-4 h-4 ${provider === 'google' ? 'text-red-600' : 'text-blue-600'}`} />
  </div>
);

const EmailSyncSetup: React.FC = () => {
  const { syncAccounts, isLoading, connectAccount, disconnectAccount, toggleSync } = useEmailSyncAccounts();
  const [showConnect, setShowConnect] = useState(false);
  const [connectProvider, setConnectProvider] = useState<'google' | 'microsoft'>('google');
  const [connectEmail, setConnectEmail] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    if (!connectEmail) return;
    setIsConnecting(true);
    try {
      await connectAccount.mutateAsync({ provider: connectProvider, emailAddress: connectEmail });
      setShowConnect(false);
      setConnectEmail('');
    } finally {
      setIsConnecting(false);
    }
  };

  const getStatusBadge = (account: EmailSyncAccount) => {
    if (account.connection_status === 'connected') {
      return <Badge variant="default" className="text-[10px] gap-1"><CheckCircle2 className="w-3 h-3" />Connected</Badge>;
    }
    if (account.connection_status === 'error') {
      return <Badge variant="destructive" className="text-[10px] gap-1"><XCircle className="w-3 h-3" />Error</Badge>;
    }
    return <Badge variant="secondary" className="text-[10px] gap-1"><WifiOff className="w-3 h-3" />Disconnected</Badge>;
  };

  return (
    <>
      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Email Sync Accounts
            </CardTitle>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowConnect(true)}>
              + Connect Account
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground text-xs">Loading...</div>
          ) : syncAccounts.length === 0 ? (
            <div className="text-center py-6 space-y-3">
              <Mail className="w-10 h-10 mx-auto text-muted-foreground/50" />
              <div>
                <p className="text-sm font-medium">No email accounts connected</p>
                <p className="text-xs text-muted-foreground mt-1">Connect Gmail or Outlook to enable 2-way email sync</p>
              </div>
              <div className="flex gap-2 justify-center">
                <Button size="sm" variant="outline" onClick={() => { setConnectProvider('google'); setShowConnect(true); }}
                  className="gap-2 text-xs">
                  <ProviderIcon provider="google" className="w-5 h-5" />
                  Connect Gmail
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setConnectProvider('microsoft'); setShowConnect(true); }}
                  className="gap-2 text-xs">
                  <ProviderIcon provider="microsoft" className="w-5 h-5" />
                  Connect Outlook
                </Button>
              </div>
            </div>
          ) : (
            syncAccounts.map((account) => (
              <div key={account.id} className="flex items-center gap-3 p-3 border rounded-lg">
                <ProviderIcon provider={account.provider} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{account.email_address}</p>
                  <p className="text-[10px] text-muted-foreground capitalize">{account.provider === 'google' ? 'Gmail' : 'Outlook'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(account)}
                  <Switch
                    checked={account.sync_enabled}
                    onCheckedChange={(enabled) => toggleSync.mutate({ id: account.id, enabled })}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-destructive"
                    onClick={() => disconnectAccount.mutate(account.id)}
                  >
                    Disconnect
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={showConnect} onOpenChange={setShowConnect}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wifi className="w-5 h-5" />
              Connect Email Account
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                variant={connectProvider === 'google' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setConnectProvider('google')}
                className="flex-1 gap-2"
              >
                Gmail
              </Button>
              <Button
                variant={connectProvider === 'microsoft' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setConnectProvider('microsoft')}
                className="flex-1 gap-2"
              >
                Outlook
              </Button>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Email Address</Label>
              <Input
                type="email"
                value={connectEmail}
                onChange={(e) => setConnectEmail(e.target.value)}
                placeholder={connectProvider === 'google' ? 'you@gmail.com' : 'you@outlook.com'}
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              OAuth authentication will be initiated after connecting. Your credentials are stored securely.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConnect(false)}>Cancel</Button>
            <Button onClick={handleConnect} disabled={!connectEmail || isConnecting}>
              {isConnecting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EmailSyncSetup;
