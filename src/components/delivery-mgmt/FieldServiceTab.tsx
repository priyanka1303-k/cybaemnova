import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useFieldService } from '@/hooks/useFieldService';
import { Plus, MapPin, Clock, CheckCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

const VISIT_STATUSES = ['scheduled', 'in_transit', 'on_site', 'completed', 'cancelled'];

const FieldServiceTab: React.FC = () => {
  const { visits, createVisit, updateVisit } = useFieldService();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ visit_date: '', location: '', assigned_user_id: '', client_id: '' });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients-for-fsv'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name');
      return data || [];
    },
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ['engineers-for-fsv'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
      return data || [];
    },
  });

  const handleCreate = () => {
    createVisit.mutate({
      ...form,
      client_id: form.client_id || null,
      assigned_user_id: form.assigned_user_id || null,
    } as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ visit_date: '', location: '', assigned_user_id: '', client_id: '' });
      },
    });
  };

  const statusIcon = (s: string) => {
    if (s === 'completed') return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (s === 'on_site') return <MapPin className="h-4 w-4 text-blue-500" />;
    return <Clock className="h-4 w-4 text-yellow-500" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Field Service Visits</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />Schedule Visit</Button>
      </div>

      <div className="space-y-2">
        {visits.map(visit => (
          <Card key={visit.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {statusIcon(visit.status)}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{visit.client_name || 'Unknown client'}</span>
                    <Badge variant="outline" className="text-[10px]">{format(new Date(visit.visit_date), 'MMM dd, yyyy')}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {visit.engineer_name || 'Unassigned'} · {visit.location || 'No location'}
                    {visit.check_in_time && ` · In: ${format(new Date(visit.check_in_time), 'HH:mm')}`}
                    {visit.check_out_time && ` · Out: ${format(new Date(visit.check_out_time), 'HH:mm')}`}
                  </p>
                </div>
              </div>
              <div className="flex gap-1 items-center">
                {visit.status === 'scheduled' && (
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => updateVisit.mutate({ id: visit.id, status: 'in_transit' })}>
                    Start
                  </Button>
                )}
                {visit.status === 'in_transit' && (
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => updateVisit.mutate({ id: visit.id, status: 'on_site', check_in_time: new Date().toISOString() } as any)}>
                    Check In
                  </Button>
                )}
                {visit.status === 'on_site' && (
                  <Button variant="default" size="sm" className="h-7 text-xs" onClick={() => updateVisit.mutate({ id: visit.id, status: 'completed', check_out_time: new Date().toISOString() } as any)}>
                    Complete
                  </Button>
                )}
                <Badge variant={visit.status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">{visit.status.replace('_', ' ')}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
        {visits.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No field visits scheduled</p>}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Field Visit</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Visit Date</Label><Input type="date" value={form.visit_date} onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))} /></div>
            <div>
              <Label>Client</Label>
              <Select value={form.client_id} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Assign Engineer</Label>
              <Select value={form.assigned_user_id} onValueChange={v => setForm(f => ({ ...f, assigned_user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                <SelectContent>{engineers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Address or site name" /></div>
          </div>
          <DialogFooter><Button onClick={handleCreate} disabled={!form.visit_date}>Schedule</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FieldServiceTab;
