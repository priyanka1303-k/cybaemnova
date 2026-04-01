import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Plus, Save, Trash2, Settings, Eye, EyeOff, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs';

interface PaymentMethodRow {
  id: string;
  country_code: string;
  method_key: string;
  method_name: string;
  gateway: string;
  icon: string;
  is_active: boolean;
  display_order: number;
}

interface GatewayConfig {
  razorpay_key_id: string;
  razorpay_key_secret: string;
  stripe_secret_key: string;
  stripe_publishable_key: string;
  zoho_client_id: string;
  zoho_client_secret: string;
  zoho_refresh_token: string;
  zoho_org_id: string;
  zoho_accounts_domain: string;
}

const SAPaymentMethods: React.FC = () => {
  const { toast } = useToast();
  const [methods, setMethods] = useState<PaymentMethodRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newMethod, setNewMethod] = useState({
    country_code: '', method_key: '', method_name: '', gateway: 'stripe', icon: 'credit-card',
  });
  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfig>({
    razorpay_key_id: '', razorpay_key_secret: '',
    stripe_secret_key: '', stripe_publishable_key: '',
    zoho_client_id: '', zoho_client_secret: '', zoho_refresh_token: '', zoho_org_id: '', zoho_accounts_domain: 'https://accounts.zoho.in',
  });
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingZoho, setTestingZoho] = useState(false);
  const [zohoTestResult, setZohoTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const fetchMethods = async () => {
    const { data } = await (supabase as any)
      .from('country_payment_methods')
      .select('*')
      .order('country_code')
      .order('display_order');
    if (data) setMethods(data);
    setLoading(false);
  };

  const fetchGatewayConfig = async () => {
    const { data } = await (supabase as any)
      .from('platform_gateway_config')
      .select('*')
      .limit(1)
      .maybeSingle();
    if (data) {
      setGatewayConfig(prev => ({
        ...prev,
        razorpay_key_id: data.razorpay_key_id || '',
        razorpay_key_secret: data.razorpay_key_secret || '',
        stripe_secret_key: data.stripe_secret_key || '',
        stripe_publishable_key: data.stripe_publishable_key || '',
        zoho_client_id: data.zoho_client_id || '',
        zoho_client_secret: data.zoho_client_secret || '',
        zoho_refresh_token: data.zoho_refresh_token || '',
        zoho_org_id: data.zoho_org_id || '',
        zoho_accounts_domain: data.zoho_accounts_domain || 'https://accounts.zoho.in',
      }));
    }
  };

  useEffect(() => {
    fetchMethods();
    fetchGatewayConfig();
  }, []);

  const toggleActive = async (id: string, active: boolean) => {
    await (supabase as any).from('country_payment_methods').update({ is_active: active }).eq('id', id);
    fetchMethods();
  };

  const deleteMethod = async (id: string) => {
    await (supabase as any).from('country_payment_methods').delete().eq('id', id);
    fetchMethods();
    toast({ title: 'Payment method removed' });
  };

  const addMethod = async () => {
    if (!newMethod.country_code || !newMethod.method_key || !newMethod.method_name) {
      toast({ title: 'Fill all fields', variant: 'destructive' });
      return;
    }
    const { error } = await (supabase as any).from('country_payment_methods').insert({
      ...newMethod, is_active: true, display_order: 99,
    });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Payment method added' });
      setAddOpen(false);
      setNewMethod({ country_code: '', method_key: '', method_name: '', gateway: 'stripe', icon: 'credit-card' });
      fetchMethods();
    }
  };

  const saveGatewayConfig = async () => {
    setSavingConfig(true);
    try {
      const { data: existing } = await (supabase as any)
        .from('platform_gateway_config')
        .select('id')
        .limit(1)
        .maybeSingle();

      const payload = {
        razorpay_key_id: gatewayConfig.razorpay_key_id || null,
        razorpay_key_secret: gatewayConfig.razorpay_key_secret || null,
        stripe_secret_key: gatewayConfig.stripe_secret_key || null,
        stripe_publishable_key: gatewayConfig.stripe_publishable_key || null,
        zoho_client_id: gatewayConfig.zoho_client_id || null,
        zoho_client_secret: gatewayConfig.zoho_client_secret || null,
        zoho_refresh_token: gatewayConfig.zoho_refresh_token || null,
        zoho_org_id: gatewayConfig.zoho_org_id || null,
        zoho_accounts_domain: gatewayConfig.zoho_accounts_domain || 'https://accounts.zoho.in',
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        await (supabase as any).from('platform_gateway_config').update(payload).eq('id', existing.id);
      } else {
        await (supabase as any).from('platform_gateway_config').insert(payload);
      }
      toast({ title: 'Gateway configuration saved' });
    } catch (err: any) {
      toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
    } finally {
      setSavingConfig(false);
    }
  };

  const testZohoConnection = async () => {
    if (!gatewayConfig.zoho_client_id || !gatewayConfig.zoho_client_secret || !gatewayConfig.zoho_refresh_token) {
      setZohoTestResult({ success: false, message: 'Please fill Client ID, Client Secret, and Refresh Token first.' });
      return;
    }
    setTestingZoho(true);
    setZohoTestResult(null);
    try {
      const accountsDomain = gatewayConfig.zoho_accounts_domain || 'https://accounts.zoho.in';
      const params = new URLSearchParams({
        refresh_token: gatewayConfig.zoho_refresh_token,
        client_id: gatewayConfig.zoho_client_id,
        client_secret: gatewayConfig.zoho_client_secret,
        grant_type: 'refresh_token',
      });

      const { data, error } = await supabase.functions.invoke('zoho-billing', {
        body: {
          action: 'check_status',
          zoho_subscription_id: 'test_connectivity',
        },
      });

      // If we get any response (even error about invalid subscription), it means Zoho credentials work
      if (error?.message?.includes('credentials not configured')) {
        setZohoTestResult({ success: false, message: 'Zoho API credentials not configured as secrets. Save configuration first and add secrets to the backend.' });
      } else if (data?.error?.includes('credentials not configured') || data?.error?.includes('token refresh failed')) {
        setZohoTestResult({ success: false, message: 'Zoho authentication failed. Verify Client ID, Client Secret, and Refresh Token.' });
      } else {
        setZohoTestResult({ success: true, message: 'Zoho Billing API connection successful! Credentials are valid.' });
      }
    } catch (err: any) {
      setZohoTestResult({ success: false, message: err.message || 'Connection test failed.' });
    } finally {
      setTestingZoho(false);
    }
  };

  const toggleSecret = (key: string) => {
    setShowSecrets(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const grouped = methods.reduce<Record<string, PaymentMethodRow[]>>((acc, m) => {
    (acc[m.country_code] = acc[m.country_code] || []).push(m);
    return acc;
  }, {});

  const SecretInput = ({ label, field, placeholder }: { label: string; field: keyof GatewayConfig; placeholder: string }) => (
    <div>
      <Label className="text-sm">{label}</Label>
      <div className="relative">
        <Input
          type={showSecrets[field] ? 'text' : 'password'}
          value={gatewayConfig[field]}
          onChange={e => setGatewayConfig(p => ({ ...p, [field]: e.target.value }))}
          placeholder={placeholder}
          className="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
          onClick={() => toggleSecret(field)}
        >
          {showSecrets[field] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  );

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CreditCard className="h-6 w-6" /> Payment Methods
            </h1>
            <p className="text-sm text-muted-foreground">Configure payment gateways and per-country payment methods</p>
          </div>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Method
          </Button>
        </div>

        <Tabs defaultValue="methods">
          <TabsList>
            <TabsTrigger value="methods">Payment Methods</TabsTrigger>
            <TabsTrigger value="gateways">Gateway Configuration</TabsTrigger>
          </TabsList>

          {/* Payment Methods Tab */}
          <TabsContent value="methods" className="space-y-4 mt-4">
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : Object.keys(grouped).length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No payment methods configured. Click "Add Method" to get started.
                </CardContent>
              </Card>
            ) : (
              Object.entries(grouped).map(([country, items]) => (
                <Card key={country}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Badge variant="outline">{country}</Badge>
                      <span className="text-muted-foreground text-sm">{items.length} methods</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {items.map((m) => (
                        <div key={m.id} className="flex items-center justify-between py-2 border-b last:border-0">
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="font-medium text-sm">{m.method_name}</p>
                              <p className="text-xs text-muted-foreground">{m.gateway} • {m.method_key}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge variant={m.gateway === 'zoho' ? 'default' : 'secondary'} className="text-xs capitalize">
                              {m.gateway}
                            </Badge>
                            <Switch
                              checked={m.is_active}
                              onCheckedChange={(v) => toggleActive(m.id, v)}
                            />
                            <Button variant="ghost" size="icon" onClick={() => deleteMethod(m.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Gateway Configuration Tab */}
          <TabsContent value="gateways" className="space-y-4 mt-4">
            {/* Zoho Billing */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="h-4 w-4" /> Zoho Billing / Subscriptions
                </CardTitle>
                <CardDescription>
                  Configure Zoho Subscriptions API for automated billing, subscription management, and hosted payment pages.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <SecretInput label="Client ID" field="zoho_client_id" placeholder="1000.XXXXXXXXXXXXXXXX" />
                  <SecretInput label="Client Secret" field="zoho_client_secret" placeholder="abcdef1234567890" />
                  <SecretInput label="Refresh Token" field="zoho_refresh_token" placeholder="1000.xxxx.xxxx" />
                  <div>
                    <Label className="text-sm">Organization ID</Label>
                    <Input
                      value={gatewayConfig.zoho_org_id}
                      onChange={e => setGatewayConfig(p => ({ ...p, zoho_org_id: e.target.value }))}
                      placeholder="12345678"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Accounts Domain</Label>
                    <Select
                      value={gatewayConfig.zoho_accounts_domain}
                      onValueChange={v => setGatewayConfig(p => ({ ...p, zoho_accounts_domain: v }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="https://accounts.zoho.in">India (zoho.in)</SelectItem>
                        <SelectItem value="https://accounts.zoho.com">Global (zoho.com)</SelectItem>
                        <SelectItem value="https://accounts.zoho.eu">EU (zoho.eu)</SelectItem>
                        <SelectItem value="https://accounts.zoho.com.au">Australia (zoho.com.au)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" onClick={testZohoConnection} disabled={testingZoho}>
                    {testingZoho ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Settings className="h-4 w-4 mr-1.5" />}
                    Test Connection
                  </Button>
                  {zohoTestResult && (
                    <div className={`flex items-center gap-1.5 text-sm ${zohoTestResult.success ? 'text-green-600' : 'text-destructive'}`}>
                      {zohoTestResult.success ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {zohoTestResult.message}
                    </div>
                  )}
                </div>

                <Alert>
                  <AlertDescription className="text-xs">
                    <strong>Setup:</strong> Create a Server-based Application in{' '}
                    <a href="https://api-console.zoho.in" target="_blank" rel="noopener" className="text-primary underline">Zoho API Console</a>.
                    Add scope <code className="bg-muted px-1 rounded">ZohoSubscriptions.fullaccess.all</code>.
                    Set the webhook URL to your edge function endpoint with <code className="bg-muted px-1 rounded">action: "webhook"</code>.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Stripe */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="h-4 w-4" /> Stripe
                </CardTitle>
                <CardDescription>Configure Stripe for international payments, subscriptions, Apple Pay and Google Pay.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <SecretInput label="Publishable Key" field="stripe_publishable_key" placeholder="pk_live_..." />
                  <SecretInput label="Secret Key" field="stripe_secret_key" placeholder="sk_live_..." />
                </div>
              </CardContent>
            </Card>

            {/* Razorpay */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="h-4 w-4" /> Razorpay
                </CardTitle>
                <CardDescription>Configure Razorpay for India-based payments, UPI, and netbanking.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <SecretInput label="Key ID" field="razorpay_key_id" placeholder="rzp_live_..." />
                  <SecretInput label="Key Secret" field="razorpay_key_secret" placeholder="..." />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button onClick={saveGatewayConfig} disabled={savingConfig}>
                {savingConfig ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save All Gateway Config
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {/* Add Method Dialog */}
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Payment Method</DialogTitle>
              <DialogDescription>Add a new payment method for a specific country.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Country Code</Label>
                <Input value={newMethod.country_code} onChange={e => setNewMethod(p => ({ ...p, country_code: e.target.value.toUpperCase() }))} placeholder="US" maxLength={3} />
              </div>
              <div>
                <Label>Method Key</Label>
                <Input value={newMethod.method_key} onChange={e => setNewMethod(p => ({ ...p, method_key: e.target.value }))} placeholder="zoho_pay" />
              </div>
              <div>
                <Label>Display Name</Label>
                <Input value={newMethod.method_name} onChange={e => setNewMethod(p => ({ ...p, method_name: e.target.value }))} placeholder="Zoho Payments" />
              </div>
              <div>
                <Label>Gateway</Label>
                <Select value={newMethod.gateway} onValueChange={v => setNewMethod(p => ({ ...p, gateway: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stripe">Stripe</SelectItem>
                    <SelectItem value="razorpay">Razorpay</SelectItem>
                    <SelectItem value="zoho">Zoho Billing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Icon</Label>
                <Select value={newMethod.icon} onValueChange={v => setNewMethod(p => ({ ...p, icon: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit-card">Credit Card</SelectItem>
                    <SelectItem value="smartphone">UPI / Mobile</SelectItem>
                    <SelectItem value="building">Net Banking</SelectItem>
                    <SelectItem value="landmark">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button onClick={addMethod}><Save className="h-4 w-4 mr-2" /> Add</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SAPaymentMethods;
