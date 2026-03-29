import React, { useState } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTenantInvoices } from '@/hooks/useTenantInvoices';
import { FileText, Search, Download, CheckCircle, Clock, AlertCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';

const statusConfig: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  paid: { icon: CheckCircle, color: 'text-green-600', label: 'Paid' },
  pending: { icon: Clock, color: 'text-yellow-600', label: 'Pending' },
  sent: { icon: Clock, color: 'text-blue-600', label: 'Sent' },
  overdue: { icon: AlertCircle, color: 'text-destructive', label: 'Overdue' },
  cancelled: { icon: XCircle, color: 'text-muted-foreground', label: 'Cancelled' },
  draft: { icon: FileText, color: 'text-muted-foreground', label: 'Draft' },
};

const SAInvoiceManager: React.FC = () => {
  const { invoices, isLoading, updateStatus } = useTenantInvoices();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');

  const countries = [...new Set(invoices.map(i => i.country_code))];

  const filtered = invoices.filter(inv => {
    const matchSearch = !search || inv.invoice_number.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchCountry = countryFilter === 'all' || inv.country_code === countryFilter;
    return matchSearch && matchStatus && matchCountry;
  });

  const markPaid = (id: string) => {
    updateStatus.mutate({ id, status: 'paid', paid_at: new Date().toISOString() });
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6" /> Invoice Manager
          </h1>
          <p className="text-sm text-muted-foreground">View and manage all tenant invoices across regions</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search invoice number..."
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={countryFilter} onValueChange={setCountryFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Country" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Countries</SelectItem>
              {countries.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Invoice Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left p-3 font-medium">Invoice #</th>
                    <th className="text-left p-3 font-medium">Country</th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-right p-3 font-medium">Subtotal</th>
                    <th className="text-right p-3 font-medium">Tax</th>
                    <th className="text-right p-3 font-medium">Total</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Date</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">No invoices found</td></tr>
                  ) : (
                    filtered.map(inv => {
                      const sc = statusConfig[inv.status] || statusConfig.draft;
                      const StatusIcon = sc.icon;
                      return (
                        <tr key={inv.id} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="p-3 font-mono text-xs">{inv.invoice_number}</td>
                          <td className="p-3"><Badge variant="outline" className="text-xs">{inv.country_code}</Badge></td>
                          <td className="p-3 capitalize text-xs">
                            {inv.invoice_type}
                            {inv.tax_name && (
                              <span className="text-muted-foreground ml-1">({inv.tax_name})</span>
                            )}
                          </td>
                          <td className="p-3 text-right">{inv.currency} {Number(inv.subtotal).toLocaleString()}</td>
                          <td className="p-3 text-right text-muted-foreground">
                            {Number(inv.tax_amount) > 0 ? `${inv.currency} ${Number(inv.tax_amount).toLocaleString()}` : '-'}
                          </td>
                          <td className="p-3 text-right font-medium">{inv.currency} {Number(inv.total_amount).toLocaleString()}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-1">
                              <StatusIcon className={`h-3.5 w-3.5 ${sc.color}`} />
                              <span className={`text-xs ${sc.color}`}>{sc.label}</span>
                            </div>
                          </td>
                          <td className="p-3 text-xs text-muted-foreground">
                            {format(new Date(inv.created_at), 'dd MMM yyyy')}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {inv.status !== 'paid' && inv.status !== 'cancelled' && (
                                <Button size="sm" variant="ghost" onClick={() => markPaid(inv.id)} className="text-xs h-7">
                                  Mark Paid
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  );
};

export default SAInvoiceManager;
