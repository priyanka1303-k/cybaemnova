import React, { useMemo, useState } from 'react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { SignaturePad } from '@/components/ui/signature-pad';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { useGPSLocation } from '@/hooks/useGPSLocation';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { downloadServiceReportPdf } from '@/lib/serviceReportPdf';
import { supabase } from '@/integrations/supabase/client';
import { MapPin, LogIn, LogOut, FileText, ClipboardList, CheckCircle2, Loader2, PenLine, Wrench } from 'lucide-react';
import { format, isToday, isFuture, isPast } from 'date-fns';
import { toast } from 'sonner';

const statusVariant: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-700',
  assigned: 'bg-indigo-100 text-indigo-700',
  in_transit: 'bg-purple-100 text-purple-700',
  on_site: 'bg-amber-100 text-amber-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600',
};

const MyVisits: React.FC = () => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const { visits, isLoading, updateVisit } = useFieldService();
  const { getCurrentLocation, loading: gpsLoading } = useGPSLocation();
  const [reportOpen, setReportOpen] = useState<FieldServiceVisit | null>(null);
  const [reportNotes, setReportNotes] = useState('');
  const [workSummary, setWorkSummary] = useState('');
  const [resolved, setResolved] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const myVisits = useMemo(
    () =>
      visits.filter(
        v =>
          v.assigned_user_id === user?.id ||
          v.assigned_engineers?.some(e => e.id === user?.id),
      ),
    [visits, user?.id],
  );

  const today = myVisits.filter(v => isToday(new Date(v.visit_date)) && v.status !== 'completed' && v.status !== 'cancelled');
  const upcoming = myVisits.filter(v => isFuture(new Date(v.visit_date)) && !isToday(new Date(v.visit_date)) && v.status !== 'completed');
  const completed = myVisits.filter(v => v.status === 'completed');
  const overdue = myVisits.filter(v => isPast(new Date(v.visit_date)) && !isToday(new Date(v.visit_date)) && v.status !== 'completed' && v.status !== 'cancelled');

  const handleCheckIn = async (v: FieldServiceVisit) => {
    try {
      const loc = await getCurrentLocation();
      await updateVisit.mutateAsync({
        id: v.id,
        status: 'on_site',
        check_in_time: new Date().toISOString(),
        check_in_lat: loc.lat,
        check_in_lng: loc.lng,
      } as any);
    } catch { /* toast handled */ }
  };

  const handleCheckOut = async (v: FieldServiceVisit) => {
    try {
      const loc = await getCurrentLocation();
      await updateVisit.mutateAsync({
        id: v.id,
        check_out_time: new Date().toISOString(),
        check_out_lat: loc.lat,
        check_out_lng: loc.lng,
      } as any);
      setReportOpen(v);
      setReportNotes(v.report_notes || '');
      setWorkSummary(v.work_done_summary || '');
      setResolved(!!v.issue_resolved);
      setSignatureUrl(v.customer_signature_url || null);
    } catch { /* toast handled */ }
  };

  const submitReport = async () => {
    if (!reportOpen) return;
    setSubmitting(true);
    try {
      let sigUrl = signatureUrl;
      // upload base64 signature if data url
      if (sigUrl && sigUrl.startsWith('data:')) {
        const blob = await (await fetch(sigUrl)).blob();
        const path = `${tenant?.id}/visits/${reportOpen.id}-${Date.now()}.png`;
        const up = await supabase.storage.from('attachments').upload(path, blob, { upsert: true, contentType: 'image/png' });
        if (!up.error) {
          const { data } = supabase.storage.from('attachments').getPublicUrl(path);
          sigUrl = data.publicUrl;
        }
      }

      await updateVisit.mutateAsync({
        id: reportOpen.id,
        status: 'completed',
        report_notes: reportNotes,
        work_done_summary: workSummary,
        issue_resolved: resolved,
        customer_signature: !!sigUrl,
        customer_signature_url: sigUrl || null,
      } as any);

      toast.success('Service report submitted');
      setReportOpen(null);
    } catch (e: any) {
      toast.error(e.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadReport = async (v: FieldServiceVisit) => {
    await downloadServiceReportPdf({
      visit: v,
      companyName: tenant?.name || 'Service Report',
    });
  };

  const VisitCard: React.FC<{ v: FieldServiceVisit }> = ({ v }) => (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{v.visit_title || v.client_name || 'Visit'}</div>
          <div className="text-xs text-muted-foreground truncate">{v.client_name}</div>
        </div>
        <Badge className={statusVariant[v.status] || ''}>{v.status.replace('_', ' ')}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5" />{v.visit_type}</div>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" />{format(new Date(v.visit_date), 'dd MMM')}
          {v.scheduled_time ? ` · ${v.scheduled_time.slice(0, 5)}` : ''}
        </div>
      </div>

      {v.location && <div className="text-xs text-muted-foreground line-clamp-1">📍 {v.location}</div>}

      <div className="flex flex-wrap gap-2 pt-1">
        {!v.check_in_time && v.status !== 'completed' && (
          <Button size="sm" className="flex-1 min-w-[120px]" onClick={() => handleCheckIn(v)} disabled={gpsLoading}>
            {gpsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4 mr-1" />}
            Check In
          </Button>
        )}
        {v.check_in_time && !v.check_out_time && (
          <Button size="sm" variant="default" className="flex-1 min-w-[120px]" onClick={() => handleCheckOut(v)} disabled={gpsLoading}>
            {gpsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4 mr-1" />}
            Check Out
          </Button>
        )}
        {v.check_out_time && v.status !== 'completed' && (
          <Button size="sm" variant="default" className="flex-1 min-w-[120px]" onClick={() => {
            setReportOpen(v);
            setReportNotes(v.report_notes || '');
            setWorkSummary(v.work_done_summary || '');
            setResolved(!!v.issue_resolved);
            setSignatureUrl(v.customer_signature_url || null);
          }}>
            <PenLine className="h-4 w-4 mr-1" />Submit Report
          </Button>
        )}
        {v.status === 'completed' && (
          <Button size="sm" variant="outline" className="flex-1 min-w-[120px]" onClick={() => downloadReport(v)}>
            <FileText className="h-4 w-4 mr-1" />Report PDF
          </Button>
        )}
      </div>
    </Card>
  );

  return (
    <ItsmPageShell title="My Visits" description="Field engineer mobile workflow" icon={<ClipboardList className="h-6 w-6 text-primary" />}>
      <Tabs defaultValue="today">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="today">Today ({today.length})</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="overdue">Overdue ({overdue.length})</TabsTrigger>
          <TabsTrigger value="done">Done ({completed.length})</TabsTrigger>
        </TabsList>

        {[
          { val: 'today', list: today, empty: 'No visits scheduled for today.' },
          { val: 'upcoming', list: upcoming, empty: 'No upcoming visits.' },
          { val: 'overdue', list: overdue, empty: 'No overdue visits 🎉' },
          { val: 'done', list: completed, empty: 'No completed visits yet.' },
        ].map(g => (
          <TabsContent key={g.val} value={g.val} className="mt-4 space-y-3">
            {isLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : g.list.length === 0 ? (
              <Card className="p-8 text-center text-sm text-muted-foreground border-dashed">{g.empty}</Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {g.list.map(v => <VisitCard key={v.id} v={v} />)}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={!!reportOpen} onOpenChange={(o) => !o && setReportOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Service Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Work Summary</Label>
              <Textarea rows={3} value={workSummary} onChange={(e) => setWorkSummary(e.target.value)} placeholder="What was performed on-site?" />
            </div>
            <div>
              <Label className="text-xs">Engineer Notes</Label>
              <Textarea rows={2} value={reportNotes} onChange={(e) => setReportNotes(e.target.value)} placeholder="Any notes, parts used, follow-ups…" />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4" />Issue resolved on-site</Label>
              <Switch checked={resolved} onCheckedChange={setResolved} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Customer Signature</Label>
              <SignaturePad onSave={(url) => setSignatureUrl(url)} initialSignature={signatureUrl || undefined} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(null)}>Cancel</Button>
            <Button onClick={submitReport} disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
              Submit & Complete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default MyVisits;
