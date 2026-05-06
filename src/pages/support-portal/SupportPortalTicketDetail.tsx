import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, MessageSquare, Send, FileText } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

const StatusColor: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700', assigned: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-700', resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

const SupportPortalTicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { invoke, slug } = usePortal();
  const qc = useQueryClient();
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['portal-ticket', id],
    queryFn: () => invoke('ticket_get', { id }),
    enabled: !!id,
  });

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!data?.ticket) return <div className="p-8 text-center">Ticket not found</div>;

  const t = data.ticket;
  const comments = data.comments || [];
  const attachments = data.attachments || [];

  const postComment = async () => {
    if (!comment.trim()) return;
    setPosting(true);
    try {
      await invoke('ticket_comment', { ticket_id: t.id, content: comment.trim() });
      setComment('');
      qc.invalidateQueries({ queryKey: ['portal-ticket', id] });
      toast.success('Comment added');
    } catch (e: any) { toast.error(e.message); }
    finally { setPosting(false); }
  };

  const stages = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];
  const currentStage = stages.indexOf(t.status);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild><Link to={`/support/${slug}/tickets`}><ArrowLeft className="h-4 w-4 mr-1" />Back</Link></Button>

      <Card className="p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-mono text-xs text-muted-foreground">{t.ticket_number}</div>
            <h1 className="text-xl font-bold tracking-tight">{t.subject}</h1>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge className={StatusColor[t.status]}>{t.status.replace('_', ' ')}</Badge>
              <Badge variant="outline" className="capitalize">{t.priority} priority</Badge>
              {t.sla_breached && <Badge variant="destructive">SLA Breached</Badge>}
              <span className="text-xs text-muted-foreground">Created {formatDistanceToNow(new Date(t.created_at), { addSuffix: true })}</span>
            </div>
          </div>
        </div>

        {/* Status tracker */}
        <div className="mt-5 grid grid-cols-5 gap-1">
          {stages.map((s, i) => (
            <div key={s} className="text-center">
              <div className={`h-2 rounded ${i <= currentStage ? 'bg-primary' : 'bg-slate-200'}`} />
              <div className="text-[10px] mt-1 capitalize text-muted-foreground">{s.replace('_', ' ')}</div>
            </div>
          ))}
        </div>

        {t.description && (
          <div className="mt-5 pt-4 border-t">
            <div className="text-xs uppercase text-muted-foreground mb-1">Description</div>
            <p className="text-sm whitespace-pre-wrap">{t.description}</p>
          </div>
        )}

        {t.resolution_notes && (
          <div className="mt-4 pt-4 border-t">
            <div className="text-xs uppercase text-muted-foreground mb-1">Resolution</div>
            <p className="text-sm whitespace-pre-wrap text-green-700">{t.resolution_notes}</p>
          </div>
        )}
      </Card>

      {attachments.length > 0 && (
        <Card className="p-4">
          <div className="font-semibold mb-2 flex items-center gap-2"><FileText className="h-4 w-4" />Attachments ({attachments.length})</div>
          <ul className="space-y-1 text-sm">
            {attachments.map((a: any) => (
              <li key={a.id} className="text-primary underline truncate">{a.file_name}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-4">
        <div className="font-semibold mb-3 flex items-center gap-2"><MessageSquare className="h-4 w-4" />Conversation ({comments.length})</div>
        <div className="space-y-3">
          {comments.length === 0 && <div className="text-sm text-muted-foreground">No comments yet.</div>}
          {comments.map((c: any) => (
            <div key={c.id} className="bg-slate-50 rounded p-3">
              <div className="text-xs text-muted-foreground">{format(new Date(c.created_at), 'dd MMM yyyy, HH:mm')}</div>
              <p className="text-sm mt-1 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <Textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="Add a reply…" maxLength={2000} />
          <div className="flex justify-end">
            <Button size="sm" onClick={postComment} disabled={posting || !comment.trim()}>
              {posting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SupportPortalTicketDetail;
