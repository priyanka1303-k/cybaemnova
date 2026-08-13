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
import { useGPSLocation } from '@/hooks/useGPSLocation';
import { sendVisitWhatsApp } from '@/hooks/useVisitNotifications';
import { MultiSelect } from '@/components/ui/multi-select';
import { Plus, MapPin, Clock, CheckCircle, FileText, ChevronDown, ChevronRight, Navigation, Loader2, MessageCircle, Send } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ServiceReportDialog, ClientContactCard } from '@/components/delivery-mgmt/ServiceReportDialog';

const FieldServiceTab: React.FC = () => {
  const { visits, createVisit, updateVisit } = useFieldService();
  const { isEngineer, currentUserId, canManage } = useDeliveryRBAC();
  const { getCurrentLocation, calculateDistance, loading: gpsLoading } = useGPSLocation();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ visit_date: '', location: '', assigned_user_id: '', client_id: '', client_ids: [] as string[], scheduled_time: '', asset_id: '' });
  const [reportVisit, setReportVisit] = useState<any>(null);
  const [expandedVisit, setExpandedVisit] = useState<string | null>(null);
  const [trackingVisitId, setTrackingVisitId] = useState<string | null>(null);

  const filteredVisits = isEngineer
    ? visits.filter(v => v.assigned_user_id === currentUserId)
    : visits;

  const { data: clients = [] } = useQuery({
    queryKey: ['clients-for-fsv'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name, mobile').order('business_name');
      return data || [];
    },
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ['engineers-for-fsv'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, email, is_active, deleted_at, lifecycle_state').order('full_name');
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data || []);
    },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['assets-for-fsv'],
    queryFn: async () => {
      const { data } = await supabase.from('assets').select('id, name, asset_tag').order('name');
      return data || [];
    },
  });

  const handleCreate = async () => {
    const targetClients = form.client_ids.length > 0 ? form.client_ids : (form.client_id ? [form.client_id] : [null]);
    if (!form.visit_date || targetClients.length === 0) return;

    for (const cId of targetClients) {
      await createVisit.mutateAsync({
        visit_date: form.visit_date,
        location: form.location || null,
        scheduled_time: form.scheduled_time || null,
        client_id: cId || null,
        asset_id: form.asset_id || null,
        assigned_user_id: form.assigned_user_id || (isEngineer ? currentUserId : null),
      } as any);
    }

    setShowCreate(false);
    setForm({ visit_date: '', location: '', assigned_user_id: '', client_id: '', client_ids: [], scheduled_time: '', asset_id: '' });
  };

  /** GPS Check-In: capture location and update visit */
  const handleGPSCheckIn = async (visitId: string, visit: any) => {
    setTrackingVisitId(visitId);
    try {
      const coords = await getCurrentLocation();
      updateVisit.mutate({
        id: visitId,
        status: 'on_site',
        check_in_time: new Date().toISOString(),
        check_in_lat: coords.lat,
        check_in_lng: coords.lng,
      } as any);
      toast.success('Checked in with GPS', {
        description: `Location: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      });

      // Send WhatsApp notification to client
      const client = clients.find(c => c.id === visit.client_id);
      if (client?.mobile) {
        sendVisitWhatsApp('visit_started', {
          visitId,
          clientName: visit.client_name,
          engineerName: visit.engineer_name,
          location: visit.location,
          phone: client.mobile,
        });
      }
    } catch {
      // GPS error already toasted in hook
      updateVisit.mutate({
        id: visitId,
        status: 'on_site',
        check_in_time: new Date().toISOString(),
      } as any);
    }
    setTrackingVisitId(null);
  };

  /** GPS Check-Out with distance calculation */
  const handleGPSCheckOut = async (visit: any) => {
    setTrackingVisitId(visit.id);
    try {
      const coords = await getCurrentLocation();
      let distance: number | undefined;
      if (visit.check_in_lat && visit.check_in_lng) {
        distance = calculateDistance(visit.check_in_lat, visit.check_in_lng, coords.lat, coords.lng);
      }
      // Open report dialog with GPS data stored
      updateVisit.mutate({
        id: visit.id,
        check_out_lat: coords.lat,
        check_out_lng: coords.lng,
        distance_km: distance,
      } as any);
      toast.success('GPS location captured', {
        description: distance ? `Distance: ${distance} km` : `Location: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      });
    } catch {
      // Continue without GPS
    }
    setTrackingVisitId(null);
    setReportVisit(visit);
  };

  /** Send WhatsApp reminder to engineer or client */
  const handleSendReminder = (visit: any, target: 'engineer' | 'client') => {
    const client = clients.find(c => c.id === visit.client_id);
    const type = target === 'engineer' ? 'visit_reminder_engineer' : 'visit_reminder_client';
    sendVisitWhatsApp(type as any, {
      visitId: visit.id,
      clientName: visit.client_name,
      engineerName: visit.engineer_name,
      location: visit.location,
      visitDate: format(new Date(visit.visit_date), 'MMM dd, yyyy'),
      visitTime: visit.scheduled_time || '',
      phone: client?.mobile,
    });
  };

  const statusIcon = (s: string) => {
    if (s === 'completed') return <CheckCircle className="h-4 w-4 text-primary" />;
    if (s === 'on_site') return <MapPin className="h-4 w-4 text-primary" />;
    if (s === 'in_transit') return <Navigation className="h-4 w-4 text-primary animate-pulse" />;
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
                        <>
                          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => updateVisit.mutate({ id: visit.id, status: 'in_transit' })}>
                            Start
                          </Button>
                          {canManage && (
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="Send reminder" onClick={() => handleSendReminder(visit, 'client')}>
                              <MessageCircle className="h-3.5 w-3.5 text-primary" />
                            </Button>
                          )}
                        </>
                      )}
                      {visit.status === 'in_transit' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          disabled={trackingVisitId === visit.id}
                          onClick={() => handleGPSCheckIn(visit.id, visit)}
                        >
                          {trackingVisitId === visit.id ? <Loader2 className="h-3 w-3 mr-0.5 animate-spin" /> : <Navigation className="h-3 w-3 mr-0.5" />}
                          Check In
                        </Button>
                      )}
                      {visit.status === 'on_site' && (
                        <Button
                          variant="default"
                          size="sm"
                          className="h-7 text-xs"
                          disabled={trackingVisitId === visit.id}
                          onClick={() => handleGPSCheckOut(visit)}
                        >
                          {trackingVisitId === visit.id ? <Loader2 className="h-3 w-3 mr-0.5 animate-spin" /> : <FileText className="h-3 w-3 mr-0.5" />}
                          Complete
                        </Button>
                      )}
                      <Badge variant={visit.status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">{visit.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-4 pb-4 space-y-3 border-t pt-3">
                    {/* GPS Coordinates Display */}
                    {((visit as any).check_in_lat || (visit as any).check_out_lat) && (
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-xs font-medium mb-2 flex items-center gap-1"><Navigation className="h-3 w-3" /> GPS Tracking</p>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          {(visit as any).check_in_lat && (
                            <div>
                              <span className="text-muted-foreground">Check-in:</span>{' '}
                              <a
                                href={`https://maps.google.com/?q=${(visit as any).check_in_lat},${(visit as any).check_in_lng}`}
                                target="_blank"
                                rel="noopener"
                                className="text-primary hover:underline"
                              >
                                {(visit as any).check_in_lat.toFixed(5)}, {(visit as any).check_in_lng.toFixed(5)}
                              </a>
                            </div>
                          )}
                          {(visit as any).check_out_lat && (
                            <div>
                              <span className="text-muted-foreground">Check-out:</span>{' '}
                              <a
                                href={`https://maps.google.com/?q=${(visit as any).check_out_lat},${(visit as any).check_out_lng}`}
                                target="_blank"
                                rel="noopener"
                                className="text-primary hover:underline"
                              >
                                {(visit as any).check_out_lat.toFixed(5)}, {(visit as any).check_out_lng.toFixed(5)}
                              </a>
                            </div>
                          )}
                        </div>
                        {(visit as any).distance_km != null && (
                          <p className="text-[11px] mt-1">
                            <span className="text-muted-foreground">Distance travelled:</span>{' '}
                            <span className="font-medium">{(visit as any).distance_km} km</span>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Client Contact */}
                    {visit.client_id && <ClientContactCard clientId={visit.client_id} />}

                    {/* WhatsApp Actions */}
                    <div className="flex gap-2 flex-wrap">
                      {visit.status !== 'completed' && visit.status !== 'cancelled' && (
                        <>
                          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => handleSendReminder(visit, 'engineer')}>
                            <Send className="h-3 w-3 mr-1" /> Notify Engineer
                          </Button>
                          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => handleSendReminder(visit, 'client')}>
                            <MessageCircle className="h-3 w-3 mr-1" /> Notify Client
                          </Button>
                        </>
                      )}
                      {visit.status === 'completed' && (
                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => {
                          const client = clients.find(c => c.id === visit.client_id);
                          sendVisitWhatsApp('visit_completed', {
                            visitId: visit.id,
                            clientName: visit.client_name,
                            engineerName: visit.engineer_name,
                            location: visit.location,
                            visitDate: format(new Date(visit.visit_date), 'MMM dd, yyyy'),
                            reportNotes: visit.report_notes || 'N/A',
                            phone: client?.mobile,
                          });
                        }}>
                          <MessageCircle className="h-3 w-3 mr-1" /> Send Report
                        </Button>
                      )}
                    </div>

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
              <Label>Asset (optional)</Label>
              <Select value={form.asset_id} onValueChange={v => setForm(f => ({ ...f, asset_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Link to asset" /></SelectTrigger>
                <SelectContent>{assets.map(a => <SelectItem key={a.id} value={a.id}>{a.name} ({a.asset_tag})</SelectItem>)}</SelectContent>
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
            <div>
              <Label>Client(s) *</Label>
              <MultiSelect
                options={clients.map((c: any) => ({ value: c.id, label: c.business_name }))}
                selected={form.client_ids}
                onChange={selectedIds => setForm(f => ({ ...f, client_ids: selectedIds, client_id: selectedIds[0] || '' }))}
                placeholder="Select one or multiple clients..."
              />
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
