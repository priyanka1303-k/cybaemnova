import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Plus, Save, Trash2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';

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

const SAPaymentMethods: React.FC = () => {
  const { toast } = useToast();
  const [methods, setMethods] = useState<PaymentMethodRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newMethod, setNewMethod] = useState({
    country_code: '', method_key: '', method_name: '', gateway: 'stripe', icon: 'credit-card',
  });

  const fetchMethods = async () => {
    const { data } = await (supabase as any)
      .from('country_payment_methods')
      .select('*')
      .order('country_code')
      .order('display_order');
    if (data) setMethods(data);
    setLoading(false);
  };

  useEffect(() => { fetchMethods(); }, []);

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

  const grouped = methods.reduce<Record<string, PaymentMethodRow[]>>((acc, m) => {
    (acc[m.country_code] = acc[m.country_code] || []).push(m);
    return acc;
  }, {});

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CreditCard className="h-6 w-6" /> Payment Methods
            </h1>
            <p className="text-sm text-muted-foreground">Configure available payment methods per country</p>
          </div>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Method
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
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

        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Payment Method</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Country Code</Label>
                <Input value={newMethod.country_code} onChange={e => setNewMethod(p => ({ ...p, country_code: e.target.value.toUpperCase() }))} placeholder="US" maxLength={3} />
              </div>
              <div>
                <Label>Method Key</Label>
                <Input value={newMethod.method_key} onChange={e => setNewMethod(p => ({ ...p, method_key: e.target.value }))} placeholder="apple_pay" />
              </div>
              <div>
                <Label>Display Name</Label>
                <Input value={newMethod.method_name} onChange={e => setNewMethod(p => ({ ...p, method_name: e.target.value }))} placeholder="Apple Pay" />
              </div>
              <div>
                <Label>Gateway</Label>
                <Select value={newMethod.gateway} onValueChange={v => setNewMethod(p => ({ ...p, gateway: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stripe">Stripe</SelectItem>
                    <SelectItem value="razorpay">Razorpay</SelectItem>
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
