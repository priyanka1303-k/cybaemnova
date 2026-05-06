import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Copy, Check, ExternalLink, Mail, MessageCircle, Globe, Share2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';

/**
 * Reusable card showing the public Customer Support Portal link
 * for the current tenant, with copy + share (WhatsApp/Email) actions.
 * Engineers and support staff can grab the link from anywhere in ITSM.
 */
const CustomerPortalLinkCard: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { tenantId } = useTenantFilter();
  const [copied, setCopied] = useState(false);

  const { data: tenant } = useQuery({
    queryKey: ['tenant-slug', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenants')
        .select('id,name,slug')
        .eq('id', tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const slug = tenant?.slug;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const portalUrl = slug ? `${origin}/support/${slug}/login` : '';

  const handleCopy = async () => {
    if (!portalUrl) return;
    await navigator.clipboard.writeText(portalUrl);
    setCopied(true);
    toast.success('Customer portal link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const shareWhatsApp = () => {
    const msg = `Hi! You can raise & track support tickets here: ${portalUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const shareEmail = () => {
    const subject = `${tenant?.name ?? 'Support'} — Customer Support Portal`;
    const body = `Hello,\n\nYou can log and track your support tickets through our customer portal:\n${portalUrl}\n\nRegards,\n${tenant?.name ?? 'Support Team'}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${tenant?.name} Support Portal`, url: portalUrl });
      } catch {/* cancelled */}
    } else {
      handleCopy();
    }
  };

  if (!slug) {
    return (
      <Card className="p-4 border-dashed">
        <div className="text-sm text-muted-foreground">
          Customer portal link unavailable — tenant slug not configured.
        </div>
      </Card>
    );
  }

  return (
    <Card className={`p-4 ${compact ? '' : 'bg-gradient-to-br from-indigo-50 to-purple-50 border-indigo-100'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <div className="font-semibold text-sm flex items-center gap-2">
              Customer Support Portal
              <Badge variant="secondary" className="text-[10px]">Public</Badge>
            </div>
            <div className="text-[11px] text-muted-foreground">Share this link with end customers</div>
          </div>
        </div>
        <Button size="sm" variant="ghost" asChild>
          <a href={portalUrl} target="_blank" rel="noreferrer" title="Open portal">
            <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
      </div>

      <div className="flex gap-2 mb-3">
        <Input value={portalUrl} readOnly className="font-mono text-xs bg-white" />
        <Button size="sm" variant="outline" onClick={handleCopy} className="shrink-0">
          {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={shareWhatsApp}>
          <MessageCircle className="h-4 w-4 mr-1.5 text-green-600" /> WhatsApp
        </Button>
        <Button size="sm" variant="outline" onClick={shareEmail}>
          <Mail className="h-4 w-4 mr-1.5 text-blue-600" /> Email
        </Button>
        <Button size="sm" variant="outline" onClick={nativeShare}>
          <Share2 className="h-4 w-4 mr-1.5" /> Share
        </Button>
      </div>
    </Card>
  );
};

export default CustomerPortalLinkCard;
