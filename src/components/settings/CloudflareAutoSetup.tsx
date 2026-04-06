import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CheckCircle2, Cloud, Loader2, Zap, AlertCircle } from 'lucide-react';
import { useCloudflareSetup } from '@/hooks/useCloudflareSetup';
import { useDomainAuthentication } from '@/hooks/useDomainAuthentication';

interface Props {
  domainId: string;
  domainName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

const CloudflareAutoSetup: React.FC<Props> = ({ domainId, domainName, open, onOpenChange, onComplete }) => {
  const [apiToken, setApiToken] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [step, setStep] = useState<'token' | 'zone' | 'configure' | 'done'>('token');
  const { verifyToken, fetchZones, autoConfigure, zones, tokenValid } = useCloudflareSetup();

  const handleVerify = async () => {
    await verifyToken.mutateAsync(apiToken);
    await fetchZones.mutateAsync(apiToken);
    setStep('zone');
  };

  const handleConfigure = async () => {
    setStep('configure');
    const result = await autoConfigure.mutateAsync({
      apiToken,
      zoneId: selectedZone,
      domainId,
      domainName,
    });
    if (result?.success) {
      setStep('done');
      setTimeout(() => {
        onComplete();
        onOpenChange(false);
      }, 2000);
    } else {
      setStep('zone');
    }
  };

  const handleClose = () => {
    setStep('token');
    setApiToken('');
    setSelectedZone('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-primary" /> Auto DNS Setup via Cloudflare
          </DialogTitle>
          <DialogDescription>
            Automatically configure SPF, DKIM & DMARC records for <strong>{domainName}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {step === 'token' && (
            <>
              <div className="space-y-2">
                <Label>Cloudflare API Token</Label>
                <Input
                  type="password"
                  placeholder="Enter your Cloudflare API token"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Create a token at Cloudflare Dashboard → My Profile → API Tokens with "Edit DNS" permission.
                </p>
              </div>
              <Button
                onClick={handleVerify}
                disabled={!apiToken || verifyToken.isPending}
                className="w-full gap-2"
              >
                {verifyToken.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                Verify & Connect
              </Button>
            </>
          )}

          {step === 'zone' && (
            <>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <span className="text-sm text-green-600 dark:text-green-400">Token verified</span>
              </div>
              <div className="space-y-2">
                <Label>Select Domain Zone</Label>
                <Select value={selectedZone} onValueChange={setSelectedZone}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a zone..." />
                  </SelectTrigger>
                  <SelectContent>
                    {zones.map((z) => (
                      <SelectItem key={z.id} value={z.id}>
                        {z.name} <Badge variant="outline" className="ml-2 text-xs">{z.status}</Badge>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleConfigure}
                disabled={!selectedZone || autoConfigure.isPending}
                className="w-full gap-2"
              >
                {autoConfigure.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                Auto Configure DNS
              </Button>
            </>
          )}

          {step === 'configure' && (
            <div className="flex flex-col items-center py-8 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Configuring DNS records...</p>
            </div>
          )}

          {step === 'done' && (
            <div className="flex flex-col items-center py-8 gap-3">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
              <p className="font-medium text-green-600 dark:text-green-400">DNS records configured successfully!</p>
              <p className="text-xs text-muted-foreground">Verification will run automatically.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CloudflareAutoSetup;
