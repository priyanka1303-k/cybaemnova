import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Brain, Search, Sparkles, TrendingUp, ThumbsUp, ThumbsDown, Minus, Loader2, Award, AlertTriangle } from 'lucide-react';
import { format, subDays } from 'date-fns';
import { toast } from 'sonner';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from 'recharts';

interface AnalyzedRow {
  id: string;
  call_id: string;
  created_at: string;
  transcription: string | null;
  summary: string | null;
  sentiment: 'positive' | 'neutral' | 'negative' | null;
  keywords: string[] | null;
  quality_score: number | null;
  agent_score: number | null;
  csat_score: number | null;
  action_items: any;
  follow_up_text: string | null;
  analyzed_at: string | null;
  call?: { id: string; direction: string; agent_user_id: string | null; contact_number: string | null; started_at: string };
}

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'hsl(var(--primary))',
  neutral: 'hsl(var(--muted-foreground))',
  negative: 'hsl(var(--destructive))',
};

function SentimentBadge({ s }: { s: string | null }) {
  if (!s) return <Badge variant="outline">—</Badge>;
  const Icon = s === 'positive' ? ThumbsUp : s === 'negative' ? ThumbsDown : Minus;
  const cls = s === 'positive' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
    : s === 'negative' ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
    : 'bg-muted text-muted-foreground';
  return <Badge variant="outline" className={cls}><Icon className="h-3 w-3 mr-1" />{s}</Badge>;
}

function ScoreChip({ label, value }: { label: string; value: number | null }) {
  const v = value ?? 0;
  const tone = v >= 80 ? 'text-emerald-600' : v >= 60 ? 'text-amber-600' : 'text-rose-600';
  return (
    <div className="flex flex-col items-center px-3 py-2 rounded-md bg-muted/40 min-w-[88px]">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-lg font-semibold ${tone}`}>{value ?? '—'}</span>
    </div>
  );
}

export default function VoiceIntelligence() {
  const [rows, setRows] = useState<AnalyzedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [days, setDays] = useState(30);

  async function load() {
    setLoading(true);
    const since = subDays(new Date(), days).toISOString();
    let q = supabase
      .from('call_recordings')
      .select(`
        id, call_id, created_at, transcription, summary, sentiment, keywords,
        quality_score, agent_score, csat_score, action_items, follow_up_text, analyzed_at,
        call:calls(id, direction, agent_user_id, contact_number, started_at)
      `)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(500);
    const { data, error } = await q;
    if (error) toast.error(error.message);
    setRows((data as any) ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [days]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(r =>
      (r.transcription ?? '').toLowerCase().includes(term) ||
      (r.summary ?? '').toLowerCase().includes(term) ||
      (r.keywords ?? []).some(k => k.toLowerCase().includes(term)) ||
      (r.call?.contact_number ?? '').toLowerCase().includes(term)
    );
  }, [rows, search]);

  const analyzed = filtered.filter(r => r.analyzed_at);

  // === Aggregates ===
  const sentimentDist = useMemo(() => {
    const m: Record<string, number> = { positive: 0, neutral: 0, negative: 0 };
    analyzed.forEach(r => { if (r.sentiment) m[r.sentiment] = (m[r.sentiment] ?? 0) + 1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [analyzed]);

  const trend = useMemo(() => {
    const buckets: Record<string, { date: string; quality: number; csat: number; n: number }> = {};
    analyzed.forEach(r => {
      const d = format(new Date(r.created_at), 'MMM dd');
      const b = buckets[d] ?? { date: d, quality: 0, csat: 0, n: 0 };
      b.quality += r.quality_score ?? 0;
      b.csat += r.csat_score ?? 0;
      b.n += 1;
      buckets[d] = b;
    });
    return Object.values(buckets).map(b => ({
      date: b.date,
      quality: b.n ? Math.round(b.quality / b.n) : 0,
      csat: b.n ? Math.round(b.csat / b.n) : 0,
    })).reverse();
  }, [analyzed]);

  const agentLeaderboard = useMemo(() => {
    const m: Record<string, { agent: string; q: number; n: number }> = {};
    analyzed.forEach(r => {
      const a = r.call?.agent_user_id ?? 'unassigned';
      const b = m[a] ?? { agent: a.slice(0, 6), q: 0, n: 0 };
      b.q += r.agent_score ?? 0; b.n += 1; m[a] = b;
    });
    return Object.values(m).map(x => ({ agent: x.agent, score: x.n ? Math.round(x.q / x.n) : 0 }))
      .sort((a, b) => b.score - a.score).slice(0, 8);
  }, [analyzed]);

  const stats = useMemo(() => {
    const n = analyzed.length || 1;
    return {
      total: filtered.length,
      analyzed: analyzed.length,
      avgQuality: Math.round(analyzed.reduce((s, r) => s + (r.quality_score ?? 0), 0) / n),
      avgCsat: Math.round(analyzed.reduce((s, r) => s + (r.csat_score ?? 0), 0) / n),
      negCount: analyzed.filter(r => r.sentiment === 'negative').length,
    };
  }, [analyzed, filtered]);

  async function analyze(id: string) {
    setAnalyzing(id);
    try {
      const { data, error } = await supabase.functions.invoke('recording-analyze', {
        body: { recording_id: id, auto_create_task: true },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success('AI analysis complete');
      await load();
    } catch (e: any) {
      const msg = e?.message ?? String(e);
      if (msg.includes('429')) toast.error('Rate limited. Try again in a moment.');
      else if (msg.includes('402')) toast.error('AI credits exhausted. Add funds in Workspace > Usage.');
      else toast.error(msg);
    } finally {
      setAnalyzing(null);
    }
  }

  const opened = rows.find(r => r.id === openId);

  return (
    <MainLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-semibold flex items-center gap-2">
              <Brain className="h-6 w-6 text-primary" /> Voice Intelligence
            </h1>
            <p className="text-sm text-muted-foreground">AI transcripts, sentiment, quality scoring &amp; coaching.</p>
          </div>
          <div className="flex items-center gap-2">
            {[7, 30, 90].map(d => (
              <Button key={d} size="sm" variant={days === d ? 'default' : 'outline'} onClick={() => setDays(d)}>{d}d</Button>
            ))}
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card className="p-4"><div className="text-xs text-muted-foreground">Recordings</div><div className="text-2xl font-semibold">{stats.total}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">AI analyzed</div><div className="text-2xl font-semibold">{stats.analyzed}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Avg quality</div><div className="text-2xl font-semibold text-primary">{stats.avgQuality}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Avg CSAT</div><div className="text-2xl font-semibold text-emerald-600">{stats.avgCsat}</div></Card>
          <Card className="p-4 flex items-center justify-between">
            <div><div className="text-xs text-muted-foreground">Negative calls</div><div className="text-2xl font-semibold text-rose-600">{stats.negCount}</div></div>
            <AlertTriangle className="h-6 w-6 text-rose-500/60" />
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4 lg:col-span-2">
            <div className="text-sm font-medium mb-2 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Quality &amp; CSAT trend</div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" domain={[0, 100]} />
                <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                <Legend />
                <Line type="monotone" dataKey="quality" stroke="hsl(var(--primary))" strokeWidth={2} />
                <Line type="monotone" dataKey="csat" stroke="hsl(142 71% 45%)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
          <Card className="p-4">
            <div className="text-sm font-medium mb-2">Sentiment mix</div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={sentimentDist} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>
                  {sentimentDist.map(s => <Cell key={s.name} fill={SENTIMENT_COLOR[s.name]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card className="p-4">
          <div className="text-sm font-medium mb-2 flex items-center gap-2"><Award className="h-4 w-4" /> Top agents (avg professionalism)</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={agentLeaderboard}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="agent" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" domain={[0, 100]} />
              <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
              <Bar dataKey="score" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Search + table */}
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transcripts, summaries, keywords, customer number…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="max-w-md"
            />
            <span className="text-xs text-muted-foreground ml-auto">{filtered.length} results</span>
          </div>

          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="analyzed">Analyzed</TabsTrigger>
              <TabsTrigger value="negative">Negative</TabsTrigger>
            </TabsList>
            {(['all', 'analyzed', 'negative'] as const).map(tab => {
              const list = tab === 'all' ? filtered : tab === 'analyzed' ? analyzed : analyzed.filter(r => r.sentiment === 'negative');
              return (
                <TabsContent key={tab} value={tab} className="mt-3">
                  {loading ? <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
                    : list.length === 0 ? <div className="py-10 text-center text-sm text-muted-foreground">No recordings.</div>
                    : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="text-left text-xs text-muted-foreground border-b">
                            <tr>
                              <th className="py-2">When</th>
                              <th>Customer</th>
                              <th>Sentiment</th>
                              <th>Quality</th>
                              <th>Agent</th>
                              <th>CSAT</th>
                              <th>Summary</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {list.map(r => (
                              <tr key={r.id} className="border-b hover:bg-muted/30">
                                <td className="py-2 whitespace-nowrap">{format(new Date(r.created_at), 'MMM dd, HH:mm')}</td>
                                <td className="whitespace-nowrap">{r.call?.contact_number ?? '—'}</td>
                                <td><SentimentBadge s={r.sentiment} /></td>
                                <td className="font-medium">{r.quality_score ?? '—'}</td>
                                <td>{r.agent_score ?? '—'}</td>
                                <td>{r.csat_score ?? '—'}</td>
                                <td className="max-w-md truncate text-muted-foreground">{r.summary ?? '—'}</td>
                                <td className="text-right whitespace-nowrap">
                                  <Button size="sm" variant="ghost" onClick={() => setOpenId(r.id)}>View</Button>
                                  <Button
                                    size="sm" variant="outline" className="ml-1"
                                    disabled={analyzing === r.id || !r.transcription}
                                    onClick={() => analyze(r.id)}
                                  >
                                    {analyzing === r.id
                                      ? <Loader2 className="h-3 w-3 animate-spin" />
                                      : <><Sparkles className="h-3 w-3 mr-1" />{r.analyzed_at ? 'Re-analyze' : 'Analyze'}</>}
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                </TabsContent>
              );
            })}
          </Tabs>
        </Card>

        {/* Detail dialog */}
        <Dialog open={!!openId} onOpenChange={(o) => !o && setOpenId(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" /> Call insight
              </DialogTitle>
            </DialogHeader>
            {opened && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <ScoreChip label="Quality" value={opened.quality_score} />
                  <ScoreChip label="Agent" value={opened.agent_score} />
                  <ScoreChip label="CSAT" value={opened.csat_score} />
                  <div className="flex items-center"><SentimentBadge s={opened.sentiment} /></div>
                </div>

                {opened.summary && (
                  <div>
                    <div className="text-xs uppercase text-muted-foreground mb-1">Summary</div>
                    <p className="text-sm">{opened.summary}</p>
                  </div>
                )}

                {opened.keywords?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {opened.keywords.map((k, i) => <Badge key={i} variant="secondary">{k}</Badge>)}
                  </div>
                ) : null}

                {Array.isArray(opened.action_items) && opened.action_items.length > 0 && (
                  <div>
                    <div className="text-xs uppercase text-muted-foreground mb-1">Action items</div>
                    <ul className="list-disc pl-5 text-sm space-y-1">
                      {opened.action_items.map((a: any, i: number) => (
                        <li key={i}><span className="font-medium">{a.title}</span> <span className="text-muted-foreground">— {a.owner}{a.due_in_days ? `, ${a.due_in_days}d` : ''}</span></li>
                      ))}
                    </ul>
                  </div>
                )}

                {opened.follow_up_text && (
                  <div>
                    <div className="text-xs uppercase text-muted-foreground mb-1">Suggested follow-up</div>
                    <pre className="whitespace-pre-wrap text-sm bg-muted/40 p-3 rounded-md">{opened.follow_up_text}</pre>
                  </div>
                )}

                {opened.transcription && (
                  <div>
                    <div className="text-xs uppercase text-muted-foreground mb-1">Transcript</div>
                    <pre className="whitespace-pre-wrap text-sm max-h-72 overflow-y-auto bg-muted/30 p-3 rounded-md">{opened.transcription}</pre>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
