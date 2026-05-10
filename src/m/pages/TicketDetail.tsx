import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Sparkles, Paperclip, ArrowUpFromLine, AlertTriangle, FileAudio, FileImage, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateTicket } from '@/m/hooks/useTechnicianData';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { VoiceRecorder } from '@/m/components/VoiceRecorder';
import { uploadTechnicianFile } from '@/m/lib/upload';
import { logMobileAudit } from '@/m/lib/audit';

const STATUSES = ['open', 'assigned', 'in_progress', 'waiting_customer', 'on_hold', 'resolved', 'closed'];

export default function MTicketDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const qc = useQueryClient();
  const update = useUpdateTicket();
  const [note, setNote] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [escalating, setEscalating] = useState(false);

  const { data: ticket } = useQuery({
    queryKey: ['m', 'ticket', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('support_tickets').select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: attachments = [] } = useQuery({
    queryKey: ['m', 'ticket-attachments', id],
    queryFn: async () => {
      const { data } = await supabase.from('ticket_attachments').select('*').eq('ticket_id', id!).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!id,
  });

  if (!ticket) return <div className="p-4 text-sm text-muted-foreground">Loading…</div>;

  const setStatus = async (status: string) => {
    await update.mutateAsync({ id: ticket.id, patch: { status, ...(status === 'resolved' ? { resolved_at: new Date().toISOString() } : {}) } });
    await logMobileAudit({ action: 'ticket.status_change', entityType: 'ticket', entityId: ticket.id, metadata: { status } });
    toast({ title: 'Status updated' });
  };

  const addNote = async () => {
    if (!note.trim()) return;
    await supabase.from('ticket_comments').insert({
      ticket_id: ticket.id, comment: note, is_internal: true,
      created_by: user?.id, tenant_id: ticket.tenant_id,
    } as any);
    await logMobileAudit({ action: 'ticket.note_added', entityType: 'ticket', entityId: ticket.id });
    setNote(''); toast({ title: 'Note added' });
  };

  const aiSuggest = async () => {
    setAiBusy(true); setAiResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('technician-ai-assist', {
        body: { mode: 'suggest_resolution', subject: ticket.subject, description: ticket.description },
      });
      if (error) throw error;
      setAiResult(data?.text || 'No suggestion');
    } catch (e: any) {
      toast({ title: 'AI error', description: e.message, variant: 'destructive' });
    } finally { setAiBusy(false); }
  };

  const uploadAttachment = async (file: File, kind: 'image' | 'video' | 'audio' | 'file', durationSec?: number) => {
    if (!user) return;
    try {
      const url = await uploadTechnicianFile(user.id, file, file.name);
      await supabase.from('ticket_attachments').insert({
        ticket_id: ticket.id, tenant_id: ticket.tenant_id,
        file_url: url, file_name: file.name, file_type: file.type || kind,
        file_size_bytes: file.size, uploaded_by: user.id,
        ...(durationSec ? { duration_seconds: durationSec } : {}),
      } as any);
      await logMobileAudit({ action: 'ticket.attachment_added', entityType: 'ticket', entityId: ticket.id, metadata: { kind, name: file.name } });
      qc.invalidateQueries({ queryKey: ['m', 'ticket-attachments', id] });
      toast({ title: 'Attachment uploaded' });
    } catch (e: any) { toast({ title: 'Upload failed', description: e.message, variant: 'destructive' }); }
  };

  const onFile = (kind: 'image' | 'video' | 'file') => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (f) await uploadAttachment(f, kind);
    e.target.value = '';
  };

  const onVoice = async (blob: Blob, duration: number) => {
    const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type || 'audio/webm' });
    await uploadAttachment(file, 'audio', duration);
  };

  const escalate = async () => {
    setEscalating(true);
    try {
      await update.mutateAsync({
        id: ticket.id,
        patch: { priority: ticket.priority === 'critical' ? 'critical' : 'high', escalated_at: new Date().toISOString(), escalation_reason: 'Mobile escalation' } as any,
      });
      await supabase.from('ticket_comments').insert({
        ticket_id: ticket.id, comment: '🚨 Ticket escalated by technician via mobile.',
        is_internal: true, created_by: user?.id, tenant_id: ticket.tenant_id,
      } as any);
      await logMobileAudit({ action: 'ticket.escalated', entityType: 'ticket', entityId: ticket.id });
      toast({ title: 'Escalated' });
    } catch (e: any) { toast({ title: 'Escalation failed', description: e.message, variant: 'destructive' }); }
    finally { setEscalating(false); }
  };

  const fileIcon = (t: string) => t?.startsWith('audio') ? <FileAudio className="size-4"/> : t?.startsWith('video') ? <Video className="size-4"/> : <FileImage className="size-4"/>;

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4"/>Back</button>

      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">{ticket.ticket_number}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium capitalize ${ticket.priority === 'critical' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{ticket.priority}</span>
          {(ticket as any).escalated_at && <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-100 text-orange-700">Escalated</span>}
        </div>
        <h1 className="text-lg font-bold leading-tight">{ticket.subject}</h1>
        {ticket.description && <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{ticket.description}</p>}
      </div>

      <Card className="p-3 space-y-2">
        <label className="text-xs font-medium text-muted-foreground">Status</label>
        <Select value={ticket.status} onValueChange={setStatus}>
          <SelectTrigger><SelectValue/></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
        </Select>
      </Card>

      <Card className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground">Internal note</label>
          <Button size="sm" variant="ghost" onClick={aiSuggest} disabled={aiBusy}>
            <Sparkles className="size-3.5 mr-1"/>{aiBusy ? 'Thinking…' : 'AI suggest'}
          </Button>
        </div>
        {aiResult && (
          <div className="text-xs bg-indigo-50 text-indigo-900 rounded-lg p-2 whitespace-pre-wrap">{aiResult}
            <button className="block mt-1 underline" onClick={() => setNote(aiResult)}>Use as note</button>
          </div>
        )}
        <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add troubleshooting note…"/>
        <Button size="sm" onClick={addNote} className="w-full">Add note</Button>
      </Card>

      <Card className="p-3 space-y-2">
        <label className="text-xs font-medium text-muted-foreground">Attachments ({attachments.length})</label>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer">
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-border text-xs"><Paperclip className="size-3.5"/>Photo</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile('image')}/>
          </label>
          <label className="cursor-pointer">
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-border text-xs"><Video className="size-3.5"/>Video</span>
            <input type="file" accept="video/*" capture="environment" className="hidden" onChange={onFile('video')}/>
          </label>
          <label className="cursor-pointer">
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-border text-xs"><Paperclip className="size-3.5"/>File</span>
            <input type="file" className="hidden" onChange={onFile('file')}/>
          </label>
        </div>
        <VoiceRecorder onRecorded={onVoice} maxSec={120}/>

        {attachments.length > 0 && (
          <div className="space-y-1 mt-2">
            {attachments.map((a: any) => (
              <a key={a.id} href={a.file_url} target="_blank" rel="noreferrer"
                 className="flex items-center gap-2 text-xs px-2 py-1.5 rounded bg-muted hover:bg-muted/80">
                {fileIcon(a.file_type || '')}
                <span className="flex-1 truncate">{a.file_name || 'file'}</span>
                {a.duration_seconds && <span className="text-muted-foreground">{Math.round(a.duration_seconds)}s</span>}
              </a>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => setStatus('on_hold')}>Put on hold</Button>
        <Button onClick={() => setStatus('resolved')}>Mark resolved</Button>
      </div>

      <Button variant="outline" className="w-full text-orange-700 border-orange-300" onClick={escalate} disabled={escalating}>
        <ArrowUpFromLine className="size-4 mr-1"/>{escalating ? 'Escalating…' : 'Escalate ticket'}
      </Button>

      {(ticket as any).sla_breach_at && (
        <div className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2 flex items-center gap-1">
          <AlertTriangle className="size-3.5"/>SLA breach risk — prioritize resolution
        </div>
      )}
    </div>
  );
}
