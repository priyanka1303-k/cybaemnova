import React, { useState } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAffiliates, useConversions, usePayouts } from '@/hooks/useAffiliates';
import {
  Users, Plus, CheckCircle, XCircle, AlertTriangle, DollarSign, MousePointerClick, Link2, Shield,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { format } from 'date-fns';

const SAAffiliateManager: React.FC = () => {
  const { affiliates, isLoading, createAffiliate, updateStatus } = useAffiliates();
  const { conversions } = useConversions();
  const { payouts, updatePayoutStatus } = usePayouts();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', commission_type: 'one_time', commission_rate: '10' });

  const totalEarnings = affiliates.reduce((s, a) => s + a.total_earnings, 0);
  const totalConversions = affiliates.reduce((s, a) => s + a.total_conversions, 0);
  const pendingPayouts = payouts.filter(p => p.status === 'requested').reduce((s, p) => s + p.amount, 0);
  const flaggedConversions = conversions.filter(c => c.status === 'flagged');

  const handleCreate = () => {
    if (!form.name || !form.email) return;
    createAffiliate.mutate({
      name: form.name,
      email: form.email,
      phone: form.phone || undefined,
      commission_type: form.commission_type,
      commission_rate: Number(form.commission_rate),
    });
    setCreateOpen(false);
    setForm({ name: '', email: '', phone: '', commission_type: 'one_time', commission_rate: '10' });
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = {
      active: 'bg-green-100 text-green-700', pending: 'bg-yellow-100 text-yellow-700',
      suspended: 'bg-red-100 text-red-700', rejected: 'bg-red-100 text-red-700',
    };
    return <Badge className={m[s] || ''}>{s}</Badge>;
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Link2 className="h-6 w-6" /> Affiliate & Referral Manager
            </h1>
            <p className="text-sm text-muted-foreground">Manage affiliates, commissions, payouts, and fraud</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add Affiliate</Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Users className="h-3.5 w-3.5" /> Affiliates</div>
            <p className="text-2xl font-bold">{affiliates.length}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><MousePointerClick className="h-3.5 w-3.5" /> Conversions</div>
            <p className="text-2xl font-bold">{totalConversions}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><DollarSign className="h-3.5 w-3.5" /> Total Commissions</div>
            <p className="text-2xl font-bold">₹{totalEarnings.toLocaleString()}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><AlertTriangle className="h-3.5 w-3.5" /> Flagged</div>
            <p className="text-2xl font-bold text-destructive">{flaggedConversions.length}</p>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="affiliates">
          <TabsList>
            <TabsTrigger value="affiliates">Affiliates</TabsTrigger>
            <TabsTrigger value="conversions">Conversions</TabsTrigger>
            <TabsTrigger value="payouts">Payouts</TabsTrigger>
            <TabsTrigger value="fraud">Fraud Review</TabsTrigger>
          </TabsList>

          {/* Affiliates Tab */}
          <TabsContent value="affiliates">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead><tr className="border-b bg-muted/50">
                    <th className="text-left p-3 font-medium">Name</th>
                    <th className="text-left p-3 font-medium">Code</th>
                    <th className="text-left p-3 font-medium">Commission</th>
                    <th className="text-right p-3 font-medium">Clicks</th>
                    <th className="text-right p-3 font-medium">Conv.</th>
                    <th className="text-right p-3 font-medium">Earnings</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr></thead>
                  <tbody>
                    {affiliates.map(a => (
                      <tr key={a.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="p-3">
                          <p className="font-medium">{a.name}</p>
                          <p className="text-xs text-muted-foreground">{a.email}</p>
                        </td>
                        <td className="p-3 font-mono text-xs">{a.affiliate_code}</td>
                        <td className="p-3 text-xs">{a.commission_rate}% {a.commission_type === 'recurring' ? '(recurring)' : '(one-time)'}</td>
                        <td className="p-3 text-right">{a.total_clicks}</td>
                        <td className="p-3 text-right">{a.total_conversions}</td>
                        <td className="p-3 text-right font-medium">₹{a.total_earnings.toLocaleString()}</td>
                        <td className="p-3">{statusBadge(a.status)}</td>
                        <td className="p-3 text-right">
                          <div className="flex gap-1 justify-end">
                            {a.status === 'pending' && (
                              <>
                                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => updateStatus.mutate({ id: a.id, status: 'active' })}>
                                  <CheckCircle className="h-3 w-3 mr-1" /> Approve
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => updateStatus.mutate({ id: a.id, status: 'rejected' })}>
                                  <XCircle className="h-3 w-3 mr-1" /> Reject
                                </Button>
                              </>
                            )}
                            {a.status === 'active' && a.fraud_score > 3 && (
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => updateStatus.mutate({ id: a.id, status: 'suspended' })}>
                                <Shield className="h-3 w-3 mr-1" /> Suspend
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {affiliates.length === 0 && (
                      <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No affiliates yet</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Conversions Tab */}
          <TabsContent value="conversions">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead><tr className="border-b bg-muted/50">
                    <th className="text-left p-3 font-medium">Email</th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-right p-3 font-medium">Order Amt</th>
                    <th className="text-right p-3 font-medium">Commission</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Date</th>
                  </tr></thead>
                  <tbody>
                    {conversions.map(c => (
                      <tr key={c.id} className="border-b last:border-0">
                        <td className="p-3">{c.converted_email}</td>
                        <td className="p-3 capitalize text-xs">{c.conversion_type}</td>
                        <td className="p-3 text-right">₹{c.order_amount.toLocaleString()}</td>
                        <td className="p-3 text-right font-medium">₹{c.commission_amount.toLocaleString()}</td>
                        <td className="p-3">
                          <Badge variant={c.status === 'approved' ? 'default' : c.status === 'flagged' ? 'destructive' : 'secondary'} className="text-xs">
                            {c.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">{format(new Date(c.created_at), 'dd MMM yyyy')}</td>
                      </tr>
                    ))}
                    {conversions.length === 0 && (
                      <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No conversions yet</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payouts Tab */}
          <TabsContent value="payouts">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Pending Payout Requests: <span className="text-primary">₹{pendingPayouts.toLocaleString()}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead><tr className="border-b bg-muted/50">
                    <th className="text-left p-3 font-medium">Amount</th>
                    <th className="text-left p-3 font-medium">Method</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Requested</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr></thead>
                  <tbody>
                    {payouts.map(p => (
                      <tr key={p.id} className="border-b last:border-0">
                        <td className="p-3 font-medium">₹{p.amount.toLocaleString()}</td>
                        <td className="p-3 text-xs capitalize">{p.payout_method.replace('_', ' ')}</td>
                        <td className="p-3">
                          <Badge variant={p.status === 'paid' ? 'default' : p.status === 'rejected' ? 'destructive' : 'secondary'} className="text-xs">
                            {p.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">{format(new Date(p.requested_at), 'dd MMM yyyy')}</td>
                        <td className="p-3 text-right">
                          {p.status === 'requested' && (
                            <div className="flex gap-1 justify-end">
                              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => updatePayoutStatus.mutate({ id: p.id, status: 'approved' })}>
                                Approve
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => updatePayoutStatus.mutate({ id: p.id, status: 'paid', transaction_reference: 'MANUAL' })}>
                                Mark Paid
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => updatePayoutStatus.mutate({ id: p.id, status: 'rejected', rejection_reason: 'Declined by admin' })}>
                                Reject
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {payouts.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No payouts yet</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Fraud Review Tab */}
          <TabsContent value="fraud">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="h-4 w-4" /> Fraud Review Queue
                </CardTitle>
              </CardHeader>
              <CardContent>
                {flaggedConversions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                    <p>No flagged conversions — all clear!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {flaggedConversions.map(c => (
                      <div key={c.id} className="flex items-center justify-between p-3 border rounded-lg bg-destructive/5">
                        <div>
                          <p className="font-medium text-sm">{c.converted_email}</p>
                          <div className="flex gap-1 mt-1">
                            {c.fraud_flags?.map((f, i) => (
                              <Badge key={i} variant="destructive" className="text-xs">{f.replace('_', ' ')}</Badge>
                            ))}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Commission: ₹{c.commission_amount} • {format(new Date(c.created_at), 'dd MMM yyyy')}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className="text-xs h-7">Approve</Button>
                          <Button size="sm" variant="destructive" className="text-xs h-7">Reject</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Create Affiliate Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Affiliate</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="John Doe" /></div>
              <div><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="john@example.com" /></div>
              <div><Label>Phone (optional)</Label><Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91..." /></div>
              <div><Label>Commission Type</Label>
                <Select value={form.commission_type} onValueChange={v => setForm(p => ({ ...p, commission_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one_time">One-Time</SelectItem>
                    <SelectItem value="recurring">Recurring</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Commission Rate (%)</Label><Input type="number" value={form.commission_rate} onChange={e => setForm(p => ({ ...p, commission_rate: e.target.value }))} min={1} max={50} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={createAffiliate.isPending}>
                {createAffiliate.isPending ? 'Creating...' : 'Create Affiliate'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SuperAdminLayout>
  );
};

export default SAAffiliateManager;
