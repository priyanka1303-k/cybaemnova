import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useFieldService } from '@/hooks/useFieldService';
import { useDeliveryRBAC } from '@/hooks/useDeliveryRBAC';
import { ServiceReportDialog, ClientContactCard } from './ServiceReportDialog';
import { Plus, MapPin, Clock, CheckCircle, FileText, ChevronDown, ChevronRight, Building2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

const VISIT_STATUSES = ['scheduled', 'in_transit', 'on_site', 'completed', 'cancelled'];

const FieldServiceTab: React.FC = () => {
  const { visits, createVisit, updateVisit } = useFieldService();
  const { isEngineer, currentUserId, canManage } = useDeliveryRBAC();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ visit_date: '', location: '', assigned_user_id: '', client_id: '', scheduled_time: '' });
  const [reportVisit, setReportVisit] = useState<any>(null);
  const [expandedVisit, setExpandedVisit] = useState<string | null>(null);

  // Filter visits for engineers
  const filteredVisits = isEngineer
    ? visits.filter(v => v.assigned_user_id === currentUserId)
    : visits;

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
      assigned_user_id: form.assigned_user_id || (isEngineer ? currentUserId : null),
    } as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ visit_date: '', location: '', assigned_user_id: '', client_id: '', scheduled_time: '' });
      },
    });
  };

  const statusIcon = (s: string) => {
    if (s === 'completed') return <CheckCircle className="h-4 w-4 text-primary" />;
    if (s === 'on_site') return <MapPin className="h-4 w-4 text-primary" />;
    return <Clock className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">{isEngineer ? 'My Visits' : 'Field Service Visits'}</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />Schedule Visit</Button>
      </div>

      <div className="space-y-2">
        {filteredVisits.map(visit => (
          <Card key={visit.id}>
            <Collapsible open={expandedVisit === visit.id} onOpenChange={o => setExpandedVisit(o ? visit.id : null)}>
              <CardContent className="p-0">
                <CollapsibleTrigger asChild>
                  <div className="p-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {expandedVisit === visit.id ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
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
                    <div className="flex gap-1 items-center shrink-0" onClick={e => e.stopPropagation()}>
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
                        <Button variant="default" size="sm" className="h-7 text-xs" onClick={() => setReportVisit(visit)}>
                          <FileText className="h-3 w-3 mr-0.5" /> Complete
                        </Button>
                      )}
                      <Badge variant={visit.status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">{visit.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-4 pb-4 space-y-3 border-t pt-3">
                    {/* Client Contact */}
                    {visit.client_id && <ClientContactCard clientId={visit.client_id} />}

                    {/* Service Report Notes */}
                    {visit.report_notes && (
                      <div className="p-3 rounded-lg bg-muted/40">
                        <p className="text-xs font-medium mb-1 flex items-center gap-1"><FileText className="h-3 w-3" /> Service Report</p>
                        <p className="text-xs text-muted-foreground whitespace-pre-wrap">{visit.report_notes}</p>
                        {visit.customer_signature && (
                          <Badge variant="default" className="text-[9px] mt-2"><CheckCircle className="h-2.5 w-2.5 mr-0.5" /> Client Acknowledged</Badge>
                        )}
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </CardContent>
            </Collapsible>
          </Card>
        ))}
        {filteredVisits.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No field visits scheduled</p>}
      </div>

      {/* Service Report Dialog */}
      {reportVisit && (
        <ServiceReportDialog visit={reportVisit} open={!!reportVisit} onOpenChange={o => !o && setReportVisit(null)} />
      )}

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Field Visit</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Visit Date</Label><Input type="date" value={form.visit_date} onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))} /></div>
              <div><Label>Scheduled Time</Label><Input type="time" value={form.scheduled_time} onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))} /></div>
            </div>
            <div>
              <Label>Client</Label>
              <Select value={form.client_id} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {!isEngineer && (
              <div>
                <Label>Assign Engineer</Label>
                <Select value={form.assigned_user_id} onValueChange={v => setForm(f => ({ ...f, assigned_user_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                  <SelectContent>{engineers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div><Label>Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Address or site name" /></div>
          </div>
          <DialogFooter><Button onClick={handleCreate} disabled={!form.visit_date}>Schedule</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FieldServiceTab;
