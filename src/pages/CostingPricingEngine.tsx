import React, { useState, useRef, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calculator, Library, Gauge, BarChart3, LineChart, Sparkles, ExternalLink, RefreshCw, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import CostSheetsTab from '@/components/pricing-engine/CostSheetsTab';
import PricingLibraryTab from '@/components/pricing-engine/PricingLibraryTab';
import MarginRulesTab from '@/components/pricing-engine/MarginRulesTab';
import MarketBenchmarksTab from '@/components/pricing-engine/MarketBenchmarksTab';
import PricingAnalyticsTab from '@/components/pricing-engine/PricingAnalyticsTab';
import { supabase } from '@/integrations/supabase/client';

// Shared secret between Nova and SmartQuote for iframe SSO
const NOVA_BRIDGE_SECRET = 'nova-futura-it-smartquote-bridge-2024';

const CostingPricingEngine: React.FC = () => {
  const [appUrl, setAppUrl] = useState(() => {
    try {
      return localStorage.getItem('smartquote.app_url') || '/smartquote/';
    } catch {
      return '/smartquote/';
    }
  });
  const [iframeKey, setIframeKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleUrlChange = (url: string) => {
    setAppUrl(url);
    try {
      localStorage.setItem('smartquote.app_url', url);
    } catch {}
  };

  // Listen for SmartQuote iframe to signal it's ready, then send SSO credentials
  useEffect(() => {
    async function sendSSOToIframe() {
      const { data: { session } } = await supabase.auth.getSession();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !iframeRef.current) return;

      const payload = {
        type: 'NOVA_SSO',
        email: user.email,
        secret: NOVA_BRIDGE_SECRET,
        // Also send tokens in case SmartQuote & Nova share the same Supabase
        access_token: session?.access_token,
        refresh_token: session?.refresh_token,
      };

      iframeRef.current.contentWindow?.postMessage(payload, window.location.origin);
    }

    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'SMARTQUOTE_READY') {
        sendSSOToIframe();
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [iframeKey]);

  // Also send SSO when iframe first loads
  const handleIframeLoad = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !iframeRef.current?.contentWindow) return;

    iframeRef.current.contentWindow.postMessage({
      type: 'NOVA_SSO',
      email: user.email,
      secret: NOVA_BRIDGE_SECRET,
      access_token: session?.access_token,
      refresh_token: session?.refresh_token,
    }, window.location.origin);
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              SmartQuote Workspace
            </h1>
            <p className="text-sm text-muted-foreground">
              AI-powered Smart CPQ, cost sheets, pricing library, margin rules, and embedded SmartQuote application.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => window.open(appUrl, '_blank')}
            >
              <ExternalLink className="h-4 w-4" />
              Open App Standalone
            </Button>
          </div>
        </div>

        <Tabs defaultValue="app" className="space-y-4">
          <TabsList className="flex flex-wrap h-auto p-1 gap-1">
            <TabsTrigger value="app" className="gap-2 font-semibold"><Monitor className="h-4 w-4 text-primary" /> SmartQuote App</TabsTrigger>
            <TabsTrigger value="sheets" className="gap-2"><Calculator className="h-4 w-4" /> Cost Sheets</TabsTrigger>
            <TabsTrigger value="library" className="gap-2"><Library className="h-4 w-4" /> Pricing Library</TabsTrigger>
            <TabsTrigger value="rules" className="gap-2"><Gauge className="h-4 w-4" /> Margin Rules</TabsTrigger>
            <TabsTrigger value="market" className="gap-2"><LineChart className="h-4 w-4" /> Market Intel</TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2"><BarChart3 className="h-4 w-4" /> Analytics</TabsTrigger>
          </TabsList>

          {/* Embedded SmartQuote App Tab */}
          <TabsContent value="app" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/40 rounded-xl border border-border/60">
              <div className="flex items-center gap-2 flex-1 min-w-[280px]">
                <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">App Endpoint:</span>
                <Input
                  value={appUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="http://localhost:5174 or /smartquote/"
                  className="h-8 text-xs font-mono bg-background"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => setIframeKey(k => k + 1)}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reload
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => window.open(appUrl, '_blank')}
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Fullscreen
                </Button>
              </div>
            </div>

            <div className="relative w-full rounded-2xl border border-border/70 overflow-hidden shadow-lg bg-background min-h-[750px] flex flex-col">
              <iframe
                ref={iframeRef}
                key={iframeKey}
                src={appUrl}
                title="SmartQuote Application"
                className="w-full flex-1 min-h-[750px] border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                onLoad={handleIframeLoad}
              />
            </div>
          </TabsContent>

          <TabsContent value="sheets"><CostSheetsTab /></TabsContent>
          <TabsContent value="library"><PricingLibraryTab /></TabsContent>
          <TabsContent value="rules"><MarginRulesTab /></TabsContent>
          <TabsContent value="market"><MarketBenchmarksTab /></TabsContent>
          <TabsContent value="analytics"><PricingAnalyticsTab /></TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default CostingPricingEngine;
