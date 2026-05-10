import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ArrowLeft, Mic, Sparkles, Camera } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { uploadTechnicianFile } from '@/m/lib/upload';

export default function MNewTicket() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low'|'medium'|'high'|'critical'>('medium');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const aiCategorize = async () => {
    if (!subject && !description) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('technician-ai-assist', {
        body: { mode: 'categorize', subject, description },
      });
      if (error) throw error;
      if (data?.priority) setPriority(data.priority);
      toast({ title: 'AI categorized', description: `Priority → ${data?.priority || 'unchanged'}` });
    } catch (e: any) { toast({ title: 'AI error', description: e.message, variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    const url = await uploadTechnicianFile(user.id, file, file.name);
    setPhotos((p) => [...p, url]);
  };

  const recordVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        // For Phase 1: transcribe via AI; placeholder appends text
        toast({ title: 'Voice recorded', description: `${(blob.size/1024).toFixed(1)} KB` });
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start(); setTimeout(() => rec.stop(), 5000);
      toast({ title: 'Recording 5s…' });
    } catch (e: any) { toast({ title: 'Mic error', description: e.message, variant: 'destructive' }); }
  };

  const submit = async () => {
    if (!subject || !user || !tenantId) return;
    setBusy(true);
    try {
      const { error } = await supabase.from('support_tickets').insert({
        subject, description, priority, status: 'open',
        raised_by: user.id, tenant_id: tenantId,
        source: 'mobile', sla_hours: 24,
      } as any);
      if (error) throw error;
      toast({ title: 'Ticket created' });
      nav('/m/tickets');
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4"/>Back</button>
      <h1 className="text-xl font-bold">New ticket</h1>

      <Card className="p-3 space-y-3">
        <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}/>
        <Textarea rows={4} placeholder="Describe the issue…" value={description} onChange={(e) => setDescription(e.target.value)}/>

        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={aiCategorize} disabled={busy} className="flex-1"><Sparkles className="size-4 mr-1"/>AI categorize</Button>
          <Button size="sm" variant="outline" onClick={recordVoice} className="flex-1"><Mic className="size-4 mr-1"/>Voice 5s</Button>
        </div>

        <div className="flex gap-2 items-center">
          <label className="text-xs font-medium text-muted-foreground">Priority:</label>
          {(['low','medium','high','critical'] as const).map((p) => (
            <button key={p} onClick={() => setPriority(p)}
              className={`text-xs px-2 py-1 rounded ${priority === p ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{p}</button>
          ))}
        </div>

        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Photo proof</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {photos.map((p, i) => <img key={i} src={p} alt="" className="size-16 rounded object-cover"/>)}
            <label className="size-16 grid place-items-center border border-dashed border-border rounded cursor-pointer">
              <Camera className="size-5 text-muted-foreground"/>
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto}/>
            </label>
          </div>
        </label>
      </Card>

      <Button onClick={submit} disabled={busy || !subject} className="w-full" size="lg">Create ticket</Button>
    </div>
  );
}
