import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useServiceRequests } from '@/hooks/useServiceRequests';
import { useDeliveryTeams } from '@/hooks/useDeliveryTeams';
import { Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const SOURCES = ['client', 'internal', 'ticket', 'amc'];
const STATUSES = ['new', 'assigned', 'in_progress', 'resolved', 'closed', 'cancelled'];

const ServiceRequestsTab: React.FC = () => {
  const { requests, createRequest, updateRequest } = useServiceRequests();
  const { teams } = useDeliveryTeams();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', request_source: 'client', priority: 'medium', client_id: '' });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients-for-sr'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const handleCreate = () => {
    createRequest.mutate({
      ...form,
      client_id: form.client_id || null,
    } as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ title: '', description: '', request_source: 'client', priority: 'medium', client_id: '' });
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Service Requests</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />New Request</Button>
      </div>

      <div className="space-y-2">
        {requests.map(req => (
          <Card key={req.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">{req.title}</span>
                  <Badge variant="outline" className="text-[10px]">{req.request_source}</Badge>
                  <Badge variant={req.priority === 'critical' ? 'destructive' : 'secondary'} className="text-[10px]">{req.priority}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {req.client_name || 'Internal'} · {req.team_name || 'Unassigned'}
                </p>
              </div>
              <Select value={req.status} onValueChange={v => updateRequest.mutate({ id: req.id, status: v } as any)}>
                <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
              </Select>
            </CardContent>
          </Card>
        ))}
        {requests.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No service requests</p>}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Service Request</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Source</Label>
                <Select value={form.request_source} onValueChange={v => setForm(f => ({ ...f, request_source: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SOURCES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low', 'medium', 'high', 'critical'].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Client</Label>
              <Select value={form.client_id} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select client (optional)" /></SelectTrigger>
                <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Assign Team</Label>
              <Select onValueChange={v => setForm(f => ({ ...f, assigned_team_id: v } as any))}>
                <SelectTrigger><SelectValue placeholder="Auto-assign or select" /></SelectTrigger>
                <SelectContent>{teams.map(t => <SelectItem key={t.id} value={t.id}>{t.team_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button onClick={handleCreate} disabled={!form.title}>Submit</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ServiceRequestsTab;
