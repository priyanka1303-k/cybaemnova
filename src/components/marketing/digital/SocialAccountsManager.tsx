import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useSocialAccounts } from '@/hooks/useDigitalMarketing';
import { Facebook, Instagram, Linkedin, Twitter, Youtube, Plus, Wifi, WifiOff, Globe } from 'lucide-react';

const platformIcons: Record<string, React.ReactNode> = {
  facebook: <Facebook className="w-5 h-5 text-blue-600" />,
  instagram: <Instagram className="w-5 h-5 text-pink-500" />,
  linkedin: <Linkedin className="w-5 h-5 text-blue-700" />,
  twitter: <Twitter className="w-5 h-5 text-sky-500" />,
  youtube: <Youtube className="w-5 h-5 text-red-600" />,
  google_ads: <Globe className="w-5 h-5 text-green-600" />,
};

const platformLabels: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  twitter: 'X (Twitter)',
  youtube: 'YouTube',
  google_ads: 'Google Ads',
};

const SocialAccountsManager: React.FC = () => {
  const { accounts, isLoading, addAccount } = useSocialAccounts();
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState('');
  const [accountName, setAccountName] = useState('');

  const handleAdd = () => {
    if (!platform || !accountName) return;
    addAccount.mutate(
      { platform, account_name: accountName },
      {
        onSuccess: () => {
          setOpen(false);
          setPlatform('');
          setAccountName('');
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Social Accounts</h2>
          <p className="text-sm text-muted-foreground">Connect and manage your social media accounts</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Connect Account</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect Social Account</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label>Platform</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger><SelectValue placeholder="Select platform" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(platformLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        <span className="flex items-center gap-2">{platformIcons[key]} {label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Account Name / Page Name</Label>
                <Input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="e.g. Cybaem Tech" />
              </div>
              <p className="text-xs text-muted-foreground">
                API tokens will be configured in Integrations settings. This registers the account for posting.
              </p>
              <Button onClick={handleAdd} disabled={!platform || !accountName || addAccount.isPending} className="w-full">
                {addAccount.isPending ? 'Connecting...' : 'Connect Account'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-muted-foreground">Loading accounts...</div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium text-foreground mb-2">No accounts connected</h3>
            <p className="text-sm text-muted-foreground mb-4">Connect your social media accounts to start posting</p>
            <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" /> Connect Account</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((account: any) => (
            <Card key={account.id}>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                {platformIcons[account.platform] || <Globe className="w-5 h-5" />}
                <div className="flex-1">
                  <CardTitle className="text-base">{account.account_name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{platformLabels[account.platform] || account.platform}</p>
                </div>
                <Badge variant={account.connection_status === 'connected' ? 'default' : 'secondary'} className="text-xs">
                  {account.connection_status === 'connected' ? (
                    <><Wifi className="w-3 h-3 mr-1" /> Connected</>
                  ) : (
                    <><WifiOff className="w-3 h-3 mr-1" /> Disconnected</>
                  )}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Connected {new Date(account.created_at).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default SocialAccountsManager;
