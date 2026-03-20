import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAMCContracts, useCreateAMC, useServiceVisits, useCreateServiceVisit } from '@/hooks/useAMC';
import { Plus, Search, Loader2, FileText, Calendar, DollarSign, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  expired: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  pending_renewal: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  cancelled: 'bg-muted text-muted-foreground',
};

const AMCManagement: React.FC = () => {
  const { data: contracts, isLoading } = useAMCContracts();
  const { data: visits } = useServiceVisits();
  const createAMC = useCreateAMC();
  const createVisit = useCreateServiceVisit();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showVisit, setShowVisit] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});
  const [visitForm, setVisitForm] = useState<Record<string, any>>({});

  const filtered = (contracts || []).filter(c =>
    !search || c.title.toLowerCase().includes(search.toLowerCase()) || c.contract_number.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: contracts?.length || 0,
    active: contracts?.filter(c => c.status === 'active').length || 0,
    expiringSoon: contracts?.filter(c => {
      const days = differenceInDays(new Date(c.end_date), new Date());
      return days > 0 && days <= 30;
    }).length || 0,
    totalValue: contracts?.reduce((s, c) => s + (c.contract_value || 0), 0) || 0,
  };

  const handleCreate = () => {
    createAMC.mutate({
      contract_number: form.contract_number, title: form.title,
      description: form.description, start_date: form.start_date,
      end_date: form.end_date, contract_value: parseFloat(form.contract_value || '0'),
      billing_frequency: form.billing_frequency || 'monthly',
      sla_response_hours: parseInt(form.sla_response_hours || '4'),
      sla_resolution_hours: parseInt(form.sla_resolution_hours || '24'),
      auto_renew: form.auto_renew === 'true',
    }, { onSuccess: () => { setShowCreate(false); setForm({}); } });
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">AMC Management</h1>
            <p className="text-xs text-muted-foreground">Manage annual maintenance contracts, SLAs, and service visits</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={showVisit} onOpenChange={setShowVisit}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><Calendar className="w-4 h-4 mr-1" /> Schedule Visit</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Schedule Service Visit</DialogTitle></DialogHeader>
                <div className="grid gap-3">
                  <div><Label>Contract</Label>
                    <Select value={visitForm.contract_id || ''} onValueChange={v => setVisitForm(f => ({ ...f, contract_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select contract" /></SelectTrigger>
                      <SelectContent>
                        {contracts?.filter(c => c.status === 'active').map(c =>
                          <SelectItem key={c.id} value={c.id}>{c.contract_number} - {c.title}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Visit Date</Label><Input type="date" value={visitForm.visit_date || ''} onChange={e => setVisitForm(f => ({ ...f, visit_date: e.target.value }))} /></div>
                  <div><Label>Summary</Label><Textarea value={visitForm.summary || ''} onChange={e => setVisitForm(f => ({ ...f, summary: e.target.value }))} rows={2} /></div>
                  <Button onClick={() => { createVisit.mutate({ contract_id: visitForm.contract_id, visit_date: visitForm.visit_date, summary: visitForm.summary }, { onSuccess: () => { setShowVisit(false); setVisitForm({}); } }); }} disabled={!visitForm.contract_id || !visitForm.visit_date}>
                    <Plus className="w-4 h-4 mr-1" /> Schedule
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-1" /> New Contract</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Create AMC Contract</DialogTitle></DialogHeader>
                <div className="grid gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Contract # *</Label><Input value={form.contract_number || ''} onChange={e => setForm(f => ({ ...f, contract_number: e.target.value }))} placeholder="AMC-2026-001" /></div>
                    <div><Label>Title *</Label><Input value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="IT Infrastructure AMC" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Start Date *</Label><Input type="date" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                    <div><Label>End Date *</Label><Input type="date" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Contract Value (₹)</Label><Input type="number" value={form.contract_value || ''} onChange={e => setForm(f => ({ ...f, contract_value: e.target.value }))} /></div>
                    <div><Label>Billing Frequency</Label>
                      <Select value={form.billing_frequency || 'monthly'} onValueChange={v => setForm(f => ({ ...f, billing_frequency: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>SLA Response (hrs)</Label><Input type="number" value={form.sla_response_hours || '4'} onChange={e => setForm(f => ({ ...f, sla_response_hours: e.target.value }))} /></div>
                    <div><Label>SLA Resolution (hrs)</Label><Input type="number" value={form.sla_resolution_hours || '24'} onChange={e => setForm(f => ({ ...f, sla_resolution_hours: e.target.value }))} /></div>
                  </div>
                  <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
                  <Button onClick={handleCreate} disabled={!form.contract_number || !form.title || !form.start_date || !form.end_date || createAMC.isPending}>
                    {createAMC.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Create Contract
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total Contracts', value: stats.total, icon: <FileText className="w-4 h-4 text-primary" /> },
            { label: 'Active', value: stats.active, icon: <CheckCircle className="w-4 h-4 text-green-500" /> },
            { label: 'Expiring Soon', value: stats.expiringSoon, icon: <AlertTriangle className="w-4 h-4 text-yellow-500" /> },
            { label: 'Total Value', value: `₹${stats.totalValue.toLocaleString()}`, icon: <DollarSign className="w-4 h-4 text-blue-500" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-3 flex items-center gap-3">
                {s.icon}
                <div><p className="text-xs text-muted-foreground">{s.label}</p><p className="text-lg font-bold">{s.value}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="contracts">
          <TabsList>
            <TabsTrigger value="contracts">Contracts</TabsTrigger>
            <TabsTrigger value="visits">Service Visits</TabsTrigger>
          </TabsList>

          <TabsContent value="contracts">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-8" placeholder="Search contracts..." value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Contract</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>SLA</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Days Left</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No contracts found</TableCell></TableRow>
                      ) : filtered.map(c => {
                        const daysLeft = differenceInDays(new Date(c.end_date), new Date());
                        return (
                          <TableRow key={c.id}>
                            <TableCell>
                              <p className="font-medium text-sm">{c.title}</p>
                              <p className="text-xs text-muted-foreground">{c.contract_number}</p>
                            </TableCell>
                            <TableCell className="text-xs">
                              {format(new Date(c.start_date), 'dd MMM yy')} — {format(new Date(c.end_date), 'dd MMM yy')}
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{c.sla_response_hours}h / {c.sla_resolution_hours}h</span>
                            </TableCell>
                            <TableCell className="text-sm font-medium">₹{c.contract_value.toLocaleString()}</TableCell>
                            <TableCell><Badge className={`text-[10px] ${statusColors[c.status] || ''}`}>{c.status.replace('_', ' ')}</Badge></TableCell>
                            <TableCell>
                              <span className={`text-xs font-medium ${daysLeft <= 0 ? 'text-red-500' : daysLeft <= 30 ? 'text-yellow-500' : 'text-green-500'}`}>
                                {daysLeft <= 0 ? 'Expired' : `${daysLeft}d`}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="visits">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Summary</TableHead>
                      <TableHead>Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!visits?.length ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No service visits</TableCell></TableRow>
                    ) : visits.map(v => (
                      <TableRow key={v.id}>
                        <TableCell className="text-xs">{format(new Date(v.visit_date), 'dd MMM yyyy')}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{v.visit_type}</Badge></TableCell>
                        <TableCell><Badge className="text-[10px]">{v.status}</Badge></TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{v.summary || '—'}</TableCell>
                        <TableCell className="text-xs">{v.cost ? `₹${v.cost}` : '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AMCManagement;
