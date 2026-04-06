import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertCircle, CheckCircle2, Cloud, Copy, Globe, Loader2, Plus, RefreshCw, Shield, ShieldCheck, ShieldX, Trash2, HelpCircle } from 'lucide-react';
import { useDomainAuthentication } from '@/hooks/useDomainAuthentication';
import { toast } from 'sonner';
import CloudflareAutoSetup from './CloudflareAutoSetup';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

const StatusBadge = ({ verified, label }: { verified: boolean; label: string }) => (
  <Badge variant={verified ? 'default' : 'destructive'} className="gap-1 text-xs">
    {verified ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
    {label}: {verified ? 'Verified' : 'Not Found'}
  </Badge>
);

const VerificationStatusBadge = ({ status }: { status: string }) => {
  const config: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode; label: string }> = {
    verified: { variant: 'default', icon: <ShieldCheck className="h-3 w-3" />, label: 'Verified' },
    partial: { variant: 'secondary', icon: <Shield className="h-3 w-3" />, label: 'Partial' },
    failed: { variant: 'destructive', icon: <ShieldX className="h-3 w-3" />, label: 'Failed' },
    pending: { variant: 'outline', icon: <Shield className="h-3 w-3" />, label: 'Pending' },
  };
  const c = config[status] || config.pending;
  return (
    <Badge variant={c.variant} className="gap-1">
      {c.icon} {c.label}
    </Badge>
  );
};

const CopyButton = ({ value }: { value: string }) => {
  const copy = () => {
    navigator.clipboard.writeText(value);
    toast.success('Copied to clipboard');
  };
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={copy}>
            <Copy className="h-3 w-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Copy value</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

const DnsGuide = () => {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="link" size="sm" className="gap-1 text-xs p-0 h-auto text-muted-foreground">
          <HelpCircle className="h-3 w-3" /> How to add DNS records?
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-3 rounded-lg border bg-muted/30 p-4 text-sm space-y-2">
        <p className="font-medium">Steps to add DNS records:</p>
        <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground">
          <li>Log in to your domain registrar (GoDaddy, Namecheap, Cloudflare, etc.)</li>
          <li>Navigate to <strong>DNS Management</strong> or <strong>DNS Settings</strong></li>
          <li>Add each TXT record shown below with the exact Host and Value</li>
          <li>Save changes and wait 5-30 minutes for propagation</li>
          <li>Click <strong>Verify DNS</strong> to check the records</li>
        </ol>
        <p className="text-xs text-muted-foreground/70 mt-2">
          DNS propagation can take up to 48 hours in some cases, but usually completes within 30 minutes.
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
};

const DomainAuthenticationSetup: React.FC = () => {
  const { domains, isLoading, addDomain, verifyDomain, verifying, deleteDomain } = useDomainAuthentication();
  const [newDomain, setNewDomain] = useState('');
  const [cfDialogOpen, setCfDialogOpen] = useState(false);
  const [cfDomainId, setCfDomainId] = useState('');
  const [cfDomainName, setCfDomainName] = useState('');

  const handleAdd = () => {
    const d = newDomain.trim();
    if (!d) return;
    if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(d)) {
      toast.error('Please enter a valid domain name (e.g., example.com)');
      return;
    }
    addDomain.mutate(d, { onSuccess: () => setNewDomain('') });
  };

  return (
    <div className="space-y-6">
      {/* Add domain */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Globe className="h-5 w-5 text-primary" /> Domain Authentication
          </CardTitle>
          <CardDescription>
            Add your sending domain and configure SPF, DKIM & DMARC records to improve email deliverability and prevent spoofing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Enter domain (e.g., cybaemtech.com)"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              className="max-w-sm"
            />
            <Button onClick={handleAdd} disabled={addDomain.isPending} className="gap-1">
              <Plus className="h-4 w-4" /> Add Domain
            </Button>
          </div>
          <DnsGuide />
        </CardContent>
      </Card>

      {/* Domain list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : domains.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Shield className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No domains configured</p>
            <p className="text-sm">Add a domain above to get started with email authentication.</p>
          </CardContent>
        </Card>
      ) : (
        domains.map((domain) => (
          <Card key={domain.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-base">{domain.domain_name}</CardTitle>
                  <VerificationStatusBadge status={domain.verification_status} />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => {
                      setCfDomainId(domain.id);
                      setCfDomainName(domain.domain_name);
                      setCfDialogOpen(true);
                    }}
                  >
                    <Cloud className="h-3.5 w-3.5" /> Auto Setup
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => verifyDomain(domain.id)}
                    disabled={verifying === domain.id}
                  >
                    {verifying === domain.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Verify DNS
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove domain?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove {domain.domain_name} and its DNS configuration. Emails from this domain may stop being delivered.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteDomain.mutate(domain.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              {domain.last_verified_at && (
                <p className="text-xs text-muted-foreground">
                  Last verified: {new Date(domain.last_verified_at).toLocaleString()}
                </p>
              )}
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4 flex-wrap">
                <StatusBadge verified={domain.spf_verified} label="SPF" />
                <StatusBadge verified={domain.dkim_verified} label="DKIM" />
                <StatusBadge verified={domain.dmarc_verified} label="DMARC" />
              </div>

              {domain.verification_status !== 'verified' && (
                <div className="rounded-lg border bg-amber-500/5 border-amber-500/20 p-3 mb-4 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    Domain not fully verified. Emails may fail or go to spam. Add the DNS records below and click "Verify DNS".
                  </p>
                </div>
              )}

              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-24">Type</TableHead>
                      <TableHead className="w-40">Host</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead className="w-20 text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell><Badge variant="outline">TXT</Badge></TableCell>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-1">
                          {domain.spf_host || '@'} <CopyButton value={domain.spf_host || '@'} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <code className="text-xs bg-muted px-2 py-1 rounded break-all max-w-md">
                            {domain.spf_record}
                          </code>
                          <CopyButton value={domain.spf_record} />
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {domain.spf_verified ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-destructive mx-auto" />
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell><Badge variant="outline">TXT</Badge></TableCell>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-1">
                          {domain.dkim_host || `${domain.dkim_selector}._domainkey`}
                          <CopyButton value={domain.dkim_host || `${domain.dkim_selector}._domainkey`} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <code className="text-xs bg-muted px-2 py-1 rounded break-all max-w-md">
                            {domain.dkim_record || 'v=DKIM1; k=rsa; p=...'}
                          </code>
                          <CopyButton value={domain.dkim_record || ''} />
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {domain.dkim_verified ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-destructive mx-auto" />
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell><Badge variant="outline">TXT</Badge></TableCell>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-1">
                          {domain.dmarc_host || '_dmarc'}
                          <CopyButton value={domain.dmarc_host || '_dmarc'} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <code className="text-xs bg-muted px-2 py-1 rounded break-all max-w-md">
                            {domain.dmarc_record || `v=DMARC1; p=none; rua=mailto:admin@${domain.domain_name}`}
                          </code>
                          <CopyButton value={domain.dmarc_record || `v=DMARC1; p=none; rua=mailto:admin@${domain.domain_name}`} />
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {domain.dmarc_verified ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-destructive mx-auto" />
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <CloudflareAutoSetup
        domainId={cfDomainId}
        domainName={cfDomainName}
        open={cfDialogOpen}
        onOpenChange={setCfDialogOpen}
        onComplete={() => {
          verifyDomain(cfDomainId);
        }}
      />
    </div>
  );
};

export default DomainAuthenticationSetup;
