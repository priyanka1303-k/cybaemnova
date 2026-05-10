import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, MapPin, LogIn, LogOut, Camera } from 'lucide-react';
import { useState } from 'react';
import { SignaturePad } from '@/m/components/SignaturePad';
import { useCheckInVisit, useCheckOutVisit } from '@/m/hooks/useTechnicianData';
import { uploadTechnicianFile, dataUrlToBlob } from '@/m/lib/upload';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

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
      await checkIn.mutateAsync({ id: v.id, lat: p.coords.latitude, lng: p.coords.longitude });
      toast({ title: 'Checked in' });
    } catch (e: any) { toast({ title: 'Location needed', description: e.message, variant: 'destructive' }); }
  };

  const doCheckOut = async () => {
    if (!signature) { toast({ title: 'Customer signature required', variant: 'destructive' }); return; }
    try {
      const p = await getPos();
      const blob = await dataUrlToBlob(signature);
      const sigUrl = user ? await uploadTechnicianFile(user.id, blob, `signature-${v.id}.png`) : '';
      await checkOut.mutateAsync({ id: v.id, lat: p.coords.latitude, lng: p.coords.longitude, summary, signatureUrl: sigUrl });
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

      {completed && <div className="text-center text-sm text-emerald-700 bg-emerald-50 rounded-lg p-3">Visit completed</div>}
    </div>
  );
}
