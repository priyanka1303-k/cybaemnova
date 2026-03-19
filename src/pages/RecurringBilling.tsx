import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useClientSubscriptions } from '@/hooks/useClientSubscriptions';
import { Plus, RefreshCw, CreditCard, AlertTriangle, Loader2, Calendar } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-500/10 text-green-600 border-green-200',
  paused: 'bg-yellow-500/10 text-yellow-600 border-yellow-200',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
  expired: 'bg-muted text-muted-foreground',
};

const RecurringBilling: React.FC = () => {
  const { subscriptions, isLoading, createSubscription, updateStatus, activeCount, totalMRR, upcomingRenewals } = useClientSubscriptions();
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [form, setForm] = useState({
    client_id: '', subscription_name: '', subscription_type: 'saas',
    billing_interval: 'monthly', amount: '', currency: 'INR', start_date: '', notes: '',
  });

  const filtered = statusFilter === 'all' ? subscriptions : subscriptions.filter(s => s.status === statusFilter);

  const handleCreate = async () => {
    await createSubscription.mutateAsync({
      ...form,
      amount: Number(form.amount),
    });
    setShowCreate(false);
    setForm({ client_id: '', subscription_name: '', subscription_type: 'saas', billing_interval: 'monthly', amount: '', currency: 'INR', start_date: '', notes: '' });
  };

  const formatAmount = (v: number, currency = 'INR') => 
    currency === 'INR' ? `₹${v.toLocaleString('en-IN')}` : `$${v.toLocaleString()}`;

  return (
    <MainLayout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <RefreshCw className="h-6 w-6 text-primary" />
              Recurring Billing
            </h1>
            <p className="text-muted-foreground text-sm">Manage subscriptions, AMC & recurring revenue</p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" /> New Subscription</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Create Subscription</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Client ID</Label>
                  <Input value={form.client_id} onChange={e => setForm(p => ({ ...p, client_id: e.target.value }))} placeholder="Client UUID" />
                </div>
                <div>
                  <Label>Subscription Name</Label>
                  <Input value={form.subscription_name} onChange={e => setForm(p => ({ ...p, subscription_name: e.target.value }))} placeholder="Website Hosting Plan" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Type</Label>
                    <Select value={form.subscription_type} onValueChange={v => setForm(p => ({ ...p, subscription_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="saas">SaaS</SelectItem>
                        <SelectItem value="amc">AMC</SelectItem>
                        <SelectItem value="retainer">Retainer</SelectItem>
                        <SelectItem value="hosting">Hosting</SelectItem>
                        <SelectItem value="support">Support</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Billing Interval</Label>
                    <Select value={form.billing_interval} onValueChange={v => setForm(p => ({ ...p, billing_interval: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="half_yearly">Half Yearly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Amount</Label>
                    <Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="5000" />
                  </div>
                  <div>
                    <Label>Start Date</Label>
                    <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} />
                  </div>
                </div>
                <Button onClick={handleCreate} disabled={!form.client_id || !form.subscription_name || !form.amount || !form.start_date || createSubscription.isPending}>
                  {createSubscription.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                  Create Subscription
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Active Subscriptions</p>
              <p className="text-2xl font-bold">{activeCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Monthly Recurring Revenue</p>
              <p className="text-2xl font-bold text-primary">{formatAmount(Math.round(totalMRR))}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Annual Recurring Revenue</p>
              <p className="text-2xl font-bold text-green-600">{formatAmount(Math.round(totalMRR * 12))}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-yellow-500" />
                <p className="text-xs text-muted-foreground">Upcoming Renewals</p>
              </div>
              <p className="text-2xl font-bold text-yellow-600">{upcomingRenewals.length}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subscription</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Interval</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Next Billing</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(sub => {
                  const daysUntil = sub.next_billing_date ? differenceInDays(new Date(sub.next_billing_date), new Date()) : null;
                  return (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium">{sub.subscription_name}</TableCell>
                      <TableCell>{(sub as any).clients?.company_name || '—'}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{sub.subscription_type}</Badge></TableCell>
                      <TableCell className="capitalize">{sub.billing_interval.replace('_', ' ')}</TableCell>
                      <TableCell>{formatAmount(sub.amount, sub.currency)}</TableCell>
                      <TableCell>
                        {sub.next_billing_date ? (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span className={daysUntil !== null && daysUntil <= 7 ? 'text-yellow-600 font-medium' : ''}>
                              {format(new Date(sub.next_billing_date), 'dd MMM yyyy')}
                            </span>
                          </div>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_COLORS[sub.status] || ''} variant="outline">{sub.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {sub.status === 'active' && (
                          <Button size="sm" variant="ghost" onClick={() => updateStatus.mutate({ id: sub.id, status: 'paused' })}>Pause</Button>
                        )}
                        {sub.status === 'paused' && (
                          <Button size="sm" variant="ghost" onClick={() => updateStatus.mutate({ id: sub.id, status: 'active' })}>Resume</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">No subscriptions found</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default RecurringBilling;
