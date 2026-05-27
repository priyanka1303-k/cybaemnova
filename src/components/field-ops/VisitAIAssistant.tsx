import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sparkles, Send, Bot, User, Loader2, Lightbulb, AlertTriangle,
  TrendingUp, FileText, Users, Clock, Trash2,
} from 'lucide-react';
import { useFieldService } from '@/hooks/useFieldService';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { isToday, parseISO, isAfter, subDays, isBefore } from 'date-fns';
import { cn } from '@/lib/utils';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  ts: number;
}

const SUGGESTIONS = [
  { icon: AlertTriangle, label: 'Which visits need attention today?' },
  { icon: FileText, label: 'Summarize MOM coverage gaps' },
  { icon: TrendingUp, label: 'Top engineers by visit completion' },
  { icon: Users, label: 'Department workload distribution' },
  { icon: Clock, label: 'List overdue and cancelled visits' },
  { icon: Lightbulb, label: 'Recommend automation rules' },
];

const VisitAIAssistant: React.FC = () => {
  const { visits } = useFieldService();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const context = useMemo(() => {
    const now = new Date();
    const cutoff30 = subDays(now, 30);
    const last30 = visits.filter((v) => isAfter(parseISO(v.visit_date), cutoff30));
    const completed30 = last30.filter((v) => v.status === 'completed');

    const engMap = new Map<string, { name: string; visits: number; completed: number }>();
    visits.forEach((v) => {
      if (!v.assigned_user_id) return;
      const cur = engMap.get(v.assigned_user_id) || {
        name: v.engineer_name || 'Unknown',
        visits: 0,
        completed: 0,
      };
      cur.visits += 1;
      if (v.status === 'completed') cur.completed += 1;
      engMap.set(v.assigned_user_id, cur);
    });

    const byModule: Record<string, number> = {};
    visits.forEach((v) => {
      const m = v.module_type || v.visit_type || 'other';
      byModule[m] = (byModule[m] || 0) + 1;
    });

    return {
      total: visits.length,
      today: visits.filter((v) => isToday(parseISO(v.visit_date))).length,
      pending_approvals: visits.filter((v) => v.approval_status === 'pending').length,
      overdue: visits.filter(
        (v) => isBefore(parseISO(v.visit_date), now) && !['completed', 'cancelled'].includes(v.status)
      ).length,
      completed_30d: completed30.length,
      cancelled_30d: last30.filter((v) => v.status === 'cancelled').length,
      missing_mom: completed30.filter((v) => !v.work_done_summary && !v.report_notes).length,
      top_engineers: [...engMap.values()].sort((a, b) => b.visits - a.visits).slice(0, 5),
      by_module: byModule,
      recent: visits.slice(0, 12).map((v) => ({
        title: v.visit_title || v.client_name || 'Visit',
        status: v.status,
        date: v.visit_date,
        module: v.module_type || v.visit_type || 'other',
      })),
    };
  }, [visits]);

  const send = async (text?: string) => {
    const userText = (text ?? input).trim();
    if (!userText || loading) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content: userText, ts: Date.now() }];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('visit-assistant', {
        body: {
          messages: next.map(({ role, content }) => ({ role, content })),
          context,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMessages((m) => [...m, { role: 'assistant', content: data.reply, ts: Date.now() }]);
    } catch (e) {
      toast.error((e as Error).message || 'Assistant unavailable');
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: 'Sorry — the AI assistant is temporarily unavailable. Please try again.',
          ts: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-4">
      <Card className="border-border/60 overflow-hidden flex flex-col h-[600px]">
        {/* header */}
        <div className="px-4 py-3 border-b border-border/50 bg-gradient-to-r from-violet-50/60 via-background to-primary/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-primary flex items-center justify-center shadow-sm">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold flex items-center gap-1.5">
                Visit Copilot
                <Badge variant="outline" className="text-[9px] gap-1">
                  <Bot className="h-2.5 w-2.5" /> AI
                </Badge>
              </p>
              <p className="text-[10px] text-muted-foreground">
                Scoped to your tenant's visit data · {context.total} visits in context
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-[11px]"
              onClick={() => setMessages([])}
            >
              <Trash2 className="h-3 w-3 mr-1" /> Clear
            </Button>
          )}
        </div>

        {/* messages */}
        <ScrollArea className="flex-1" ref={scrollRef as any}>
          <div className="p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-12 px-4">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500/20 to-primary/20 flex items-center justify-center mb-3">
                  <Sparkles className="h-5 w-5 text-primary" />
                </div>
                <p className="text-sm font-medium mb-1">Ask anything about your field operations</p>
                <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                  I can spot overdue visits, summarize MOM gaps, rank engineers, suggest workflows,
                  and explain trends across your tenant.
                </p>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  'flex gap-2',
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {m.role === 'assistant' && (
                  <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-violet-500 to-primary flex items-center justify-center shrink-0">
                    <Bot className="h-3.5 w-3.5 text-white" />
                  </div>
                )}
                <div
                  className={cn(
                    'max-w-[78%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed',
                    m.role === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-muted/60 border border-border/40 rounded-bl-sm'
                  )}
                >
                  {m.content}
                </div>
                {m.role === 'user' && (
                  <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <User className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-violet-500 to-primary flex items-center justify-center shrink-0">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="rounded-2xl rounded-bl-sm bg-muted/60 border border-border/40 px-3 py-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Analyzing your visit data…
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* composer */}
        <div className="border-t border-border/50 p-3 bg-background">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about visits, engineers, MOM, automations…"
              disabled={loading}
              className="text-sm"
            />
            <Button
              type="submit"
              size="sm"
              disabled={loading || !input.trim()}
              className="bg-gradient-to-r from-violet-600 to-primary hover:opacity-90"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </Button>
          </form>
        </div>
      </Card>

      {/* side panel: quick prompts + context */}
      <div className="space-y-3">
        <Card className="border-border/60">
          <CardContent className="p-3 space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Quick prompts
            </p>
            <div className="space-y-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  disabled={loading}
                  onClick={() => send(s.label)}
                  className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-muted/60 text-left text-[11px] disabled:opacity-50 transition"
                >
                  <s.icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="flex-1">{s.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-primary/5 to-violet-500/5">
          <CardContent className="p-3 space-y-2">
            <p className="text-xs font-semibold">Live context</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'Total', value: context.total },
                { label: 'Today', value: context.today },
                { label: 'Overdue', value: context.overdue },
                { label: 'Pending', value: context.pending_approvals },
                { label: 'Done 30d', value: context.completed_30d },
                { label: 'No MOM', value: context.missing_mom },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-md bg-background/70 border border-border/40 p-1.5"
                >
                  <p className="text-[9px] text-muted-foreground uppercase tracking-wide">
                    {s.label}
                  </p>
                  <p className="text-sm font-bold tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground pt-1">
              Snapshot refreshes from your visit cache on each query.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VisitAIAssistant;
