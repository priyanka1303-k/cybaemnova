import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ADDON_DEFINITIONS, CORE_PLAN } from '@/lib/addonDefinitions';
import { BarChart3, Save, AlertTriangle, Check } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

const SAPricingConfig: React.FC = () => {
  const { toast } = useToast();
  const [basePrice, setBasePrice] = useState(CORE_PLAN.pricePerUser);
  const [yearlyDiscount, setYearlyDiscount] = useState(5);
  const [addonPrices, setAddonPrices] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  useEffect(() => {
    const fetchConfig = async () => {
      const { data } = await supabase.from('platform_pricing_config').select('*').limit(1).maybeSingle();
      if (data) {
        const d = data as any;
        setBasePrice(d.base_price_per_user || CORE_PLAN.pricePerUser);
        setYearlyDiscount(d.yearly_discount_percent || 5);
        if (d.addon_prices) {
          setAddonPrices(d.addon_prices);
        }
        setLastSaved(d.updated_at);
      }
    };
    // Initialize addon prices from definitions
    const initial: Record<string, number> = {};
    ADDON_DEFINITIONS.forEach(a => { initial[a.key] = a.pricePerUser; });
    setAddonPrices(initial);
    fetchConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('platform_pricing_config')
      .update({
        base_price_per_user: basePrice,
        yearly_discount_percent: yearlyDiscount,
        addon_prices: addonPrices,
        updated_at: new Date().toISOString(),
      })
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Pricing saved', description: 'Changes apply to new subscriptions and renewals only.' });
      setLastSaved(new Date().toISOString());
    }
    setSaving(false);
    setConfirmOpen(false);
  };

  const updateAddonPrice = (key: string, price: number) => {
    setAddonPrices(prev => ({ ...prev, [key]: price }));
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" /> Global Pricing Configuration
          </h1>
          <p className="text-muted-foreground text-sm">
            Configure base and add-on pricing. Changes apply to new subscriptions and renewals only.
          </p>
          {lastSaved && (
            <p className="text-xs text-muted-foreground mt-1">
              Last updated: {new Date(lastSaved).toLocaleString()}
            </p>
          )}
        </div>

        {/* Warning */}
        <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[hsl(var(--warning))] mt-0.5" />
              <div>
                <p className="font-medium text-sm">Pricing Changes Are Platform-Wide</p>
                <p className="text-xs text-muted-foreground">
                  Updated prices will reflect on the public pricing page, signup flows, and email templates.
                  Active subscriptions are NOT affected until renewal.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Core Plan Pricing */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Core CRM Plan</CardTitle>
            <CardDescription>Base plan included for all tenants</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Base Price / User / Month (₹)</Label>
                <Input type="number" value={basePrice} onChange={e => setBasePrice(Number(e.target.value))} className="mt-1" />
              </div>
              <div>
                <Label>Yearly Discount (%)</Label>
                <Input type="number" value={yearlyDiscount} onChange={e => setYearlyDiscount(Number(e.target.value))} min={0} max={50} className="mt-1" />
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              Monthly: ₹{basePrice.toLocaleString()} / user •
              Yearly: ₹{Math.round(basePrice * 12 * (1 - yearlyDiscount / 100)).toLocaleString()} / user / year
              ({yearlyDiscount}% off)
            </div>
          </CardContent>
        </Card>

        <Separator />

        {/* Add-on Pricing */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add-On Pricing</CardTitle>
            <CardDescription>Per user, per month pricing for each add-on module</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {ADDON_DEFINITIONS.map(addon => (
                <div key={addon.key} className="flex items-center gap-4 py-2 border-b last:border-0">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{addon.name}</p>
                    <p className="text-xs text-muted-foreground">{addon.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">₹</span>
                    <Input
                      type="number"
                      value={addonPrices[addon.key] || addon.pricePerUser}
                      onChange={e => updateAddonPrice(addon.key, Number(e.target.value))}
                      className="w-28"
                    />
                    <span className="text-xs text-muted-foreground">/user/mo</span>
                  </div>
                  {addon.trialIncluded && (
                    <Badge variant="secondary" className="text-xs">In Trial</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Save */}
        <div className="flex justify-end gap-3 sticky bottom-4">
          <Button variant="outline" onClick={() => {
            setBasePrice(CORE_PLAN.pricePerUser);
            setYearlyDiscount(5);
            const reset: Record<string, number> = {};
            ADDON_DEFINITIONS.forEach(a => { reset[a.key] = a.pricePerUser; });
            setAddonPrices(reset);
          }}>
            Reset to Defaults
          </Button>
          <Button onClick={() => setConfirmOpen(true)}>
            <Save className="h-4 w-4 mr-2" /> Save Pricing Changes
          </Button>
        </div>

        {/* Confirm Dialog */}
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Pricing Changes</DialogTitle>
              <DialogDescription>
                These changes will apply to:
                <ul className="list-disc ml-5 mt-2 space-y-1 text-sm">
                  <li>New subscriptions immediately</li>
                  <li>Renewals of existing subscriptions</li>
                  <li>Public pricing page display</li>
                </ul>
                <p className="mt-2 font-medium">Active paid subscriptions will NOT be affected until renewal.</p>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : <><Check className="h-4 w-4 mr-2" /> Confirm & Save</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SAPricingConfig;
