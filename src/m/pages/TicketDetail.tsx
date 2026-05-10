import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateTicket } from '@/m/hooks/useTechnicianData';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

const STATUSES = ['open', 'assigned', 'in_progress', 'waiting_customer', 'on_hold', 'resolved', 'closed'];

export default function MTicketDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const update = useUpdateTicket();
  const [note, setNote] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);

  const { data: ticket } = useQuery({
    queryKey: ['m', 'ticket', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('support_tickets').select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (!ticket) return <div className="p-4 text-sm text-muted-foreground">Loading…</div>;

  const setStatus = async (status: string) => {
    await update.mutateAsync({ id: ticket.id, patch: { status, ...(status === 'resolved' ? { resolved_at: new Date().toISOString() } : {}) } });
    toast({ title: 'Status updated' });
  };

  const addNote = async () => {
    if (!note.trim()) return;
    await supabase.from('ticket_comments').insert({
      ticket_id: ticket.id, comment: note, is_internal: true,
      created_by: user?.id, tenant_id: ticket.tenant_id,
    } as any);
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

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4"/>Back</button>

      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">{ticket.ticket_number}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium capitalize ${ticket.priority === 'critical' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{ticket.priority}</span>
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

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => setStatus('on_hold')}>Put on hold</Button>
        <Button onClick={() => setStatus('resolved')}>Mark resolved</Button>
      </div>
    </div>
  );
}
