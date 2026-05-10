import { useState } from 'react';
import { useBrandDomains, useUpsertDomain, useDeleteDomain } from '@/hooks/useBranding';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Copy, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export function BrandDomainsTab({ brandId }: { brandId: string }) {
  const { data: domains = [] } = useBrandDomains(brandId);
  const upsert = useUpsertDomain();
  const del = useDeleteDomain(brandId);
  const [newDomain, setNewDomain] = useState('');

  const add = async () => {
    if (!newDomain) return;
    await upsert.mutateAsync({ brand_id: brandId, domain: newDomain.trim().toLowerCase(), type: 'custom' });
    setNewDomain('');
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast.success('Copied'); };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input placeholder="support.client.com" value={newDomain} onChange={e => setNewDomain(e.target.value)} />
        <Button onClick={add} disabled={upsert.isPending}><Plus className="h-4 w-4 mr-1" /> Add</Button>
      </div>

      {domains.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No domains configured</p>
      ) : (
        <div className="space-y-3">
          {domains.map(d => (
            <Card key={d.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono font-semibold">{d.domain}</div>
                  <div className="flex gap-2 mt-1">
                    <Badge variant={d.dns_status === 'verified' ? 'default' : 'outline'} className="text-xs">
                      {d.dns_status === 'verified' ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <AlertCircle className="h-3 w-3 mr-1" />}
                      DNS: {d.dns_status}
                    </Badge>
                    <Badge variant={d.ssl_status === 'active' ? 'default' : 'outline'} className="text-xs">
                      SSL: {d.ssl_status}
                    </Badge>
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => del.mutate(d.id)}>
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>

              <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-xs">
                <div className="font-semibold">Add these DNS records at your registrar:</div>
                <DnsRow type="CNAME" name={d.domain} value="proxy.lovable.app" onCopy={copy} />
                <DnsRow type="TXT" name={`_lovable-verify.${d.domain}`} value={`lovable-verify=${d.verification_token}`} onCopy={copy} />
              </div>

              <Button size="sm" variant="outline" onClick={() => upsert.mutate({ id: d.id, brand_id: brandId, domain: d.domain, dns_status: 'verified', verified_at: new Date().toISOString() } as any)}>
                Mark Verified
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DnsRow({ type, name, value, onCopy }: { type: string; name: string; value: string; onCopy: (v: string) => void }) {
  return (
    <div className="grid grid-cols-[60px_1fr_1fr_24px] gap-2 items-center">
      <Badge variant="outline" className="text-xs justify-center">{type}</Badge>
      <code className="truncate">{name}</code>
      <code className="truncate">{value}</code>
      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onCopy(value)}><Copy className="h-3 w-3" /></Button>
    </div>
  );
}
