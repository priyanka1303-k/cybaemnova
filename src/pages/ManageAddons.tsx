import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Package, Lock, CheckCircle2, ArrowRight, CreditCard, Loader2, Sparkles,
  TrendingUp, Megaphone, FolderKanban, ShoppingCart, Server, UserPlus, Timer, Brain,
  Zap, MessageSquare, Headphones, Shield, Plug, AlertCircle,
} from 'lucide-react';

interface AddonMasterItem {
  id: string;
  addon_key: string;
  addon_name: string;
  description: string | null;
  category: string;
  price_per_user: number;
  currency: string;
  module_keys: string[];
  sidebar_groups: string[];
  features: { label: string; included: boolean }[];
  trial_included: boolean;
  is_active: boolean;
  display_order: number;
}

const MODULE_ICONS: Record<string, React.ElementType> = {
  sales: TrendingUp, marketing: Megaphone, delivery: FolderKanban,
  purchase: ShoppingCart, it_assets: Server, hr_people: UserPlus,
  time_tracker: Timer, intelligence: Brain, automation_workflows: Zap,
  communication_suite: MessageSquare, support_itil: Headphones,
  security_enterprise: Shield, integrations_pack: Plug,
};

const ManageAddons: React.FC = () => {
  const { toast } = useToast();
  const { hasAddon, enabledAddonKeys, toggleAddon, loading: addonsLoading } = useFeatureAccess();
  const { tenant, isTrial, trialDaysLeft } = useTenant();
  const [confirmDialog, setConfirmDialog] = useState<{ key: string; name: string; enable: boolean } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [addonCatalog, setAddonCatalog] = useState<AddonMasterItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  useEffect(() => {
    const fetchCatalog = async () => {
      setCatalogLoading(true);
      const { data } = await supabase
        .from('addons_master')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      setAddonCatalog((data || []) as unknown as AddonMasterItem[]);
      setCatalogLoading(false);
    };
    fetchCatalog();
  }, []);

  const memberCount = 5; // fallback
  const corePricePerUser = 1999;
  const enabledAddons = addonCatalog.filter(a => enabledAddonKeys.includes(a.addon_key));
  const addonCost = enabledAddons.reduce((sum, a) => sum + a.price_per_user * memberCount, 0);
  const coreCost = corePricePerUser * memberCount;

  const handleToggle = async () => {
    if (!confirmDialog) return;
    setProcessing(true);
    try {
      await toggleAddon(confirmDialog.key, confirmDialog.enable);
      toast({
        title: confirmDialog.enable ? `${confirmDialog.name} Enabled` : `${confirmDialog.name} Disabled`,
        description: confirmDialog.enable
          ? 'Module is now active and visible in your sidebar.'
          : 'Module has been disabled.',
      });
    } catch {
      toast({ title: 'Error', description: 'Failed to update module', variant: 'destructive' });
    } finally {
      setProcessing(false);
      setConfirmDialog(null);
    }
  };

  const departmentAddons = addonCatalog.filter(a => a.category === 'department');
  const otherAddons = addonCatalog.filter(a => a.category !== 'department');

  const isLoading = addonsLoading || catalogLoading;

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Package className="h-6 w-6 text-primary" />
              Manage Add-ons
            </h1>
            <p className="text-sm text-muted-foreground">
              Upgrade your system with powerful modules. Enable or disable as needed.
            </p>
          </div>
          <Badge variant="outline" className="gap-1.5 px-3 py-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            {enabledAddonKeys.length} Active Module{enabledAddonKeys.length !== 1 ? 's' : ''}
          </Badge>
        </div>

        {/* Plan Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <CreditCard className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Current Plan</p>
                  <p className="font-semibold capitalize">{tenant?.plan || 'Starter'}</p>
                  {isTrial && (
                    <p className="text-[10px] text-primary">{trialDaysLeft} days left in trial</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Package className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Active Add-ons</p>
                  <p className="font-semibold">{enabledAddonKeys.length} of {addonCatalog.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Estimated Monthly</p>
                  <p className="font-semibold">₹{(coreCost + addonCost).toLocaleString()}</p>
                  <p className="text-[10px] text-muted-foreground">Core ₹{coreCost.toLocaleString()} + Add-ons ₹{addonCost.toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Department Modules */}
            {departmentAddons.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Department Modules</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {departmentAddons.map(addon => {
                    const Icon = MODULE_ICONS[addon.addon_key] || Package;
                    const enabled = hasAddon(addon.addon_key);
                    return (
                      <Card
                        key={addon.id}
                        className={`transition-all ${enabled
                          ? 'border-primary/30 bg-primary/[0.02]'
                          : 'border-muted-foreground/10 opacity-80 hover:opacity-100'}`}
                      >
                        <CardContent className="pt-5 pb-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${enabled
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground'}`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            {enabled ? (
                              <Badge className="gap-1 text-[10px]"><CheckCircle2 className="h-3 w-3" /> Active</Badge>
                            ) : (
                              <Badge variant="secondary" className="gap-1 text-[10px]"><Lock className="h-3 w-3" /> Locked</Badge>
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold text-sm">{addon.addon_name}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{addon.description}</p>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold">₹{addon.price_per_user}<span className="text-[10px] font-normal text-muted-foreground">/user/mo</span></span>
                            {addon.trial_included && isTrial && (
                              <Badge variant="outline" className="text-[10px]">Free in trial</Badge>
                            )}
                          </div>
                          <Separator />
                          <div className="space-y-1.5">
                            {addon.features.slice(0, 3).map((f, i) => (
                              <div key={i} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                                <span>{f.label}</span>
                              </div>
                            ))}
                            {addon.features.length > 3 && (
                              <p className="text-[10px] text-muted-foreground">+{addon.features.length - 3} more features</p>
                            )}
                          </div>
                          <Button
                            variant={enabled ? 'outline' : 'default'}
                            size="sm"
                            className="w-full"
                            onClick={() => setConfirmDialog({ key: addon.addon_key, name: addon.addon_name, enable: !enabled })}
                          >
                            {enabled ? 'Disable Module' : (
                              <>Enable Add-on <ArrowRight className="h-3.5 w-3.5 ml-1" /></>
                            )}
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Other Modules */}
            {otherAddons.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Integration & Advanced Modules</h2>
                <div className="space-y-2">
                  {otherAddons.map(addon => {
                    const Icon = MODULE_ICONS[addon.addon_key] || Package;
                    const enabled = hasAddon(addon.addon_key);
                    return (
                      <Card key={addon.id} className={`transition-all ${enabled ? 'border-primary/20' : ''}`}>
                        <CardContent className="py-4 flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${enabled
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium text-sm">{addon.addon_name}</h3>
                              {enabled ? (
                                <Badge className="text-[10px]">Active</Badge>
                              ) : (
                                <Badge variant="secondary" className="text-[10px]"><Lock className="h-2.5 w-2.5 mr-0.5" /> Locked</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{addon.description}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-bold">₹{addon.price_per_user}</p>
                            <p className="text-[10px] text-muted-foreground">/user/mo</p>
                          </div>
                          <Switch
                            checked={enabled}
                            onCheckedChange={(v) => setConfirmDialog({ key: addon.addon_key, name: addon.addon_name, enable: v })}
                          />
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {confirmDialog?.enable ? (
                <><CheckCircle2 className="h-5 w-5 text-primary" /> Enable {confirmDialog?.name}</>
              ) : (
                <><AlertCircle className="h-5 w-5 text-destructive" /> Disable {confirmDialog?.name}</>
              )}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog?.enable
                ? `This will activate the ${confirmDialog?.name} module for your organization. Billing will be adjusted accordingly.`
                : `This will disable the ${confirmDialog?.name} module. Your team will lose access to this module's features.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialog(null)} disabled={processing}>
              Cancel
            </Button>
            <Button
              variant={confirmDialog?.enable ? 'default' : 'destructive'}
              onClick={handleToggle}
              disabled={processing}
            >
              {processing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {confirmDialog?.enable ? 'Enable Module' : 'Disable Module'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default ManageAddons;
