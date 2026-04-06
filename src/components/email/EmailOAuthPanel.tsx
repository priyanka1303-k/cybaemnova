import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Mail, Link2, Unlink, RefreshCw, Loader2, CheckCircle2, Clock,
} from 'lucide-react';
import { useEmailOAuth } from '@/hooks/useEmailOAuth';
import { formatDistanceToNow } from 'date-fns';

const EmailOAuthPanel: React.FC = () => {
  const {
    accounts, isLoading, isSyncing, configuredProviders,
    connectProvider, disconnectAccount, syncEmails,
  } = useEmailOAuth();
  const [disconnectId, setDisconnectId] = useState<string | null>(null);

  const getProviderIcon = (provider: string) => {
    if (provider === 'google') return '🔴';
    if (provider === 'microsoft') return '🔵';
    return '📧';
  };

  const getProviderLabel = (provider: string) => {
    if (provider === 'google') return 'Gmail';
    if (provider === 'microsoft') return 'Outlook';
    return provider;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-primary" />
          Email Integration (OAuth)
        </CardTitle>
        <CardDescription>
          Connect your Gmail or Outlook account for seamless 2-way email sync.
          Emails will be sent from your own inbox and replies auto-synced into CRM.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Connect Buttons */}
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-col gap-1">
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => connectProvider('google')}
              disabled={isLoading || !configuredProviders.google}
            >
              <span className="text-lg">🔴</span>
              Connect Gmail
            </Button>
            {!configuredProviders.google && !isLoading && (
              <p className="text-xs text-muted-foreground">Not configured yet</p>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => connectProvider('microsoft')}
              disabled={isLoading || !configuredProviders.microsoft}
            >
              <span className="text-lg">🔵</span>
              Connect Outlook
            </Button>
            {!configuredProviders.microsoft && !isLoading && (
              <p className="text-xs text-muted-foreground">Not configured yet</p>
            )}
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading connected accounts...
          </div>
        )}

        {/* Connected Accounts */}
        {accounts.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-foreground">Connected Accounts</h4>
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{getProviderIcon(account.provider)}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{account.email}</span>
                        <Badge variant="outline" className="text-xs">
                          {getProviderLabel(account.provider)}
                        </Badge>
                        {account.is_active && (
                          <Badge className="bg-green-500/10 text-green-600 border-green-200 text-xs">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Connected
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => syncEmails(account.id)}
                      disabled={isSyncing}
                      className="gap-1"
                    >
                      {isSyncing
                        ? <Loader2 className="h-3 w-3 animate-spin" />
                        : <RefreshCw className="h-3 w-3" />
                      }
                      Sync
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive gap-1"
                      onClick={() => setDisconnectId(account.id)}
                    >
                      <Unlink className="h-3 w-3" />
                      Disconnect
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {!isLoading && accounts.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Mail className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No email accounts connected yet.</p>
            <p className="text-xs mt-1">Connect Gmail or Outlook to start sending and syncing emails.</p>
          </div>
        )}

        {/* Info */}
        <div className="rounded-lg bg-muted/50 p-4 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground text-sm">How it works:</p>
          <p>• Emails sent from CRM will appear in your real inbox's Sent folder</p>
          <p>• Replies from clients are automatically synced into CRM</p>
          <p>• Full conversation threads are visible on each lead/prospect</p>
          <p>• Your OAuth tokens are securely stored and auto-refreshed</p>
        </div>
      </CardContent>

      {/* Disconnect Dialog */}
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
              onClick={() => {
                if (disconnectId) disconnectAccount(disconnectId);
                setDisconnectId(null);
              }}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default EmailOAuthPanel;
