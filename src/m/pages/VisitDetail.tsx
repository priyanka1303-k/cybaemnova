import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, MapPin, LogIn, LogOut, Camera, FileDown, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { SignaturePad } from '@/m/components/SignaturePad';
import { useCheckInVisit, useCheckOutVisit } from '@/m/hooks/useTechnicianData';
import { uploadTechnicianFile, dataUrlToBlob } from '@/m/lib/upload';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { withinGeofence } from '@/m/lib/geofence';
import { downloadVisitPdf } from '@/m/lib/visitPdf';

const getPos = () => new Promise<GeolocationPosition>((res, rej) =>
  navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 10000 }));

export default function MVisitDetail() {
  const { id } = useParams(); const nav = useNavigate();
  const { user } = useAuth(); const { toast } = useToast();
  const checkIn = useCheckInVisit(); const checkOut = useCheckOutVisit();
  const [summary, setSummary] = useState('');
  const [signature, setSignature] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);

  const { data: v } = useQuery({
    queryKey: ['m', 'visit', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('field_service_visits').select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (!v) return <div className="p-4 text-sm text-muted-foreground">Loading…</div>;

  const doCheckIn = async () => {
    try {
      const p = await getPos();
      const fence = withinGeofence(p.coords.latitude, p.coords.longitude, (v as any).geofence_lat, (v as any).geofence_lng, (v as any).geofence_radius_m);
      if (!fence.ok) {
        const proceed = window.confirm(`You appear to be ${fence.distance} m from the site (allowed ${(v as any).geofence_radius_m ?? 200} m). Check in anyway?`);
        if (!proceed) return;
      }
      await checkIn.mutateAsync({ id: v.id, lat: p.coords.latitude, lng: p.coords.longitude });
      await supabase.from('field_service_visits').update({ check_in_within_geofence: fence.ok } as any).eq('id', v.id);
      toast({ title: fence.ok ? 'Checked in (on-site)' : `Checked in (off-site, ${fence.distance} m)` });
    } catch (e: any) { toast({ title: 'Location needed', description: e.message, variant: 'destructive' }); }
  };

  const downloadPdf = async () => {
    await downloadVisitPdf({
      visitId: v.id,
      title: v.visit_title || 'Visit',
      clientName: undefined,
      location: v.location || undefined,
      visitDate: v.visit_date,
      checkIn: v.check_in_time || undefined,
      checkOut: v.check_out_time || undefined,
      problem: v.problem_description || undefined,
      workSummary: v.work_done_summary || summary,
      partsUsed: v.parts_used || undefined,
      photoUrls: photos,
      withinGeofence: (v as any).check_in_within_geofence ?? null,
      distanceM: null,
    });
  };

  const doCheckOut = async () => {
    if (!signature) { toast({ title: 'Customer signature required', variant: 'destructive' }); return; }
    try {
      const p = await getPos();
      const blob = await dataUrlToBlob(signature);
      const sigUrl = user ? await uploadTechnicianFile(user.id, blob, `signature-${v.id}.png`) : '';
      // Travel distance: from check-in to check-out coords
      const inLat = (v as any).check_in_lat, inLng = (v as any).check_in_lng;
      const distM = (inLat != null && inLng != null)
        ? Math.round(Math.sqrt((p.coords.latitude - inLat) ** 2 + (p.coords.longitude - inLng) ** 2) * 111000) : null;
      const durMin = v.check_in_time ? Math.round((Date.now() - new Date(v.check_in_time).getTime()) / 60000) : null;
      await checkOut.mutateAsync({ id: v.id, lat: p.coords.latitude, lng: p.coords.longitude, summary, signatureUrl: sigUrl });
      if (distM != null || durMin != null) {
        await supabase.from('field_service_visits').update({
          ...(distM != null ? { travel_distance_m: distM } : {}),
          ...(durMin != null ? { travel_duration_min: durMin } : {}),
        } as any).eq('id', v.id);
      }
      toast({ title: 'Visit completed' });
      nav('/m/visits');
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    const url = await uploadTechnicianFile(user.id, file, file.name);
    setPhotos((p) => [...p, url]);
  };

  const checkedIn = !!v.check_in_time; const completed = v.status === 'completed';

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4"/>Back</button>
      <div>
        <h1 className="text-lg font-bold">{v.visit_title || 'Visit'}</h1>
        {v.location && <div className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="size-4"/>{v.location}</div>}
        {v.problem_description && <p className="text-sm mt-2">{v.problem_description}</p>}
      </div>

      {!completed && !checkedIn && (
        <Button size="lg" className="w-full" onClick={doCheckIn}><LogIn className="size-5 mr-2"/>Check in (GPS)</Button>
      )}

      {checkedIn && !completed && (
        <>
          <Card className="p-3 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Work summary</label>
            <Textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What was done…"/>
          </Card>

          <Card className="p-3 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Photo proof</label>
            <div className="flex flex-wrap gap-2">
              {photos.map((p, i) => <img key={i} src={p} alt="" className="size-16 rounded object-cover"/>)}
              <label className="size-16 grid place-items-center border border-dashed border-border rounded cursor-pointer">
                <Camera className="size-5 text-muted-foreground"/>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto}/>
              </label>
            </div>
          </Card>

          <Card className="p-3 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Customer signature</label>
            {signature ? (
              <div>
                <img src={signature} alt="signature" className="border border-border rounded bg-white"/>
                <Button size="sm" variant="ghost" onClick={() => setSignature(null)} className="mt-2">Re-sign</Button>
              </div>
            ) : <SignaturePad onCapture={setSignature}/>}
          </Card>

          <Button size="lg" className="w-full" onClick={doCheckOut}><LogOut className="size-5 mr-2"/>Check out & complete</Button>
        </>
      )}

      {completed && (
        <>
          <div className="text-center text-sm text-emerald-700 bg-emerald-50 rounded-lg p-3">Visit completed</div>
          <Button variant="outline" className="w-full" onClick={downloadPdf}><FileDown className="size-4 mr-2"/>Download work order PDF</Button>
        </>
      )}
      {(v as any).check_in_within_geofence === false && (
        <div className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2 flex items-center gap-1"><ShieldAlert className="size-3.5"/>Check-in was outside the site geofence</div>
      )}
    </div>
  );
}
