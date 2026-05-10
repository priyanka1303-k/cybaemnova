import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Send, MessageSquare } from 'lucide-react';

export default function MChat() {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const qc = useQueryClient();
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: threads = [] } = useQuery({
    queryKey: ['m', 'chat', 'threads'],
    queryFn: async () => {
      const { data } = await supabase.from('tech_chat_threads').select('*').order('last_message_at', { ascending: false }).limit(50);
      return data || [];
    },
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['m', 'chat', 'messages', activeThread],
    queryFn: async () => {
      if (!activeThread) return [];
      const { data } = await supabase.from('tech_chat_messages').select('*').eq('thread_id', activeThread).order('created_at');
      return data || [];
    },
    enabled: !!activeThread,
  });

  useEffect(() => {
    if (!activeThread) return;
    const ch = supabase.channel(`chat-${activeThread}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tech_chat_messages', filter: `thread_id=eq.${activeThread}` },
        () => qc.invalidateQueries({ queryKey: ['m', 'chat', 'messages', activeThread] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [activeThread, qc]);

  useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight); }, [messages]);

  const send = async () => {
    if (!body.trim() || !activeThread || !user || !tenantId) return;
    await supabase.from('tech_chat_messages').insert({ thread_id: activeThread, sender_id: user.id, body, tenant_id: tenantId } as any);
    setBody('');
  };

  const newThread = async () => {
    if (!user || !tenantId) return;
    const { data } = await supabase.from('tech_chat_threads').insert({
      title: 'New chat', participant_ids: [user.id], created_by: user.id, tenant_id: tenantId,
    } as any).select().single();
    qc.invalidateQueries({ queryKey: ['m', 'chat', 'threads'] });
    if (data) setActiveThread(data.id);
  };

  if (!activeThread) {
    return (
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Chat</h1>
          <Button size="sm" onClick={newThread}>New</Button>
        </div>
        {threads.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No conversations yet</div>}
        <ul className="space-y-2">
          {threads.map((t: any) => (
            <Card key={t.id} className="p-3 active:bg-muted cursor-pointer" onClick={() => setActiveThread(t.id)}>
              <div className="flex items-start gap-2">
                <MessageSquare className="size-4 text-indigo-600 mt-0.5"/>
                <div className="flex-1">
                  <div className="text-sm font-medium">{t.title || 'Conversation'}</div>
                  <div className="text-[11px] text-muted-foreground">{new Date(t.last_message_at).toLocaleString()}</div>
                </div>
              </div>
            </Card>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-110px)]">
      <div className="px-4 py-2 border-b border-border flex items-center gap-2">
        <button className="text-sm text-primary" onClick={() => setActiveThread(null)}>← Back</button>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.map((m: any) => (
          <div key={m.id} className={`flex ${m.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.sender_id === user?.id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              {m.body}
            </div>
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-border flex gap-2">
        <Input value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Message…"/>
        <Button size="icon" onClick={send}><Send className="size-4"/></Button>
      </div>
    </div>
  );
}
