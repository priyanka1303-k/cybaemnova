import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PhoneIncoming, PhoneOutgoing, PhoneMissed, Play, Pause, Download, Search, Sparkles, ShieldAlert, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface RecordingRow {
  id: string; call_id: string; storage_path: string;
  duration_seconds: number | null; size_bytes: number | null;
  recording_status: string; transcription_status: string | null;
  transcription: string | null; summary: string | null;
  sentiment: string | null; keywords: string[] | null;
  consent_given: boolean | null; retention_until: string | null;
  created_at: string;
  call?: {
    id: string; direction: string; from_number: string | null; to_number: string | null;
    status: string; duration_seconds: number; started_at: string; agent_user_id: string | null;
    lead_id: string | null; deal_id: string | null; client_id: string | null; ticket_id: string | null;
    notes: string | null;
  };
}

function fmtDuration(s: number | null) {
  if (!s && s !== 0) return '—';
  const m = Math.floor(s / 60); const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}
function fmtSize(b: number | null) {
  if (!b) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

function Waveform({ url, playing, onTogglePlay }: { url: string; playing: boolean; onTogglePlay: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const audio = audioRef.current; const canvas = canvasRef.current;
    if (!audio || !canvas) return;
    if (!ctxRef.current) {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      ctxRef.current = new Ctx();
      const src = ctxRef.current.createMediaElementSource(audio);
      const analyser = ctxRef.current.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser); analyser.connect(ctxRef.current.destination);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        animRef.current = requestAnimationFrame(draw);
        analyser.getByteFrequencyData(data);
        const c = canvas.getContext('2d')!;
        c.clearRect(0, 0, canvas.width, canvas.height);
        const bw = canvas.width / data.length;
        for (let i = 0; i < data.length; i++) {
          const h = (data[i] / 255) * canvas.height;
          c.fillStyle = `hsl(var(--primary))`;
          c.fillRect(i * bw, canvas.height - h, bw - 1, h);
        }
      };
      draw();
    }
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={onTogglePlay}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <audio ref={audioRef} src={url} controls className="flex-1 h-8" crossOrigin="anonymous" />
      </div>
      <canvas ref={canvasRef} width={600} height={60} className="w-full h-14 rounded bg-muted/40" />
    </div>
  );
}

export default function CallRecordingsPage() {
  const [rows, setRows] = useState<RecordingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [direction, setDirection] = useState<string>('all');
  const [days, setDays] = useState<string>('30');
  const [active, setActive] = useState<RecordingRow | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const load = async () => {
    setLoading(true);
    const since = new Date(Date.now() - parseInt(days) * 86400 * 1000).toISOString();
    const { data, error } = await supabase
      .from('call_recordings')
      .select('*, call:calls(*)')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) toast.error(error.message);
    setRows((data as any) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, [days]);

  useEffect(() => {
    const ch = supabase.channel('rec-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_recordings' }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const filtered = useMemo(() => rows.filter(r => {
    if (direction !== 'all' && r.call?.direction !== direction) return false;
    if (q) {
      const s = q.toLowerCase();
      const hay = `${r.call?.from_number || ''} ${r.call?.to_number || ''} ${r.transcription || ''} ${r.summary || ''}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    return true;
  }), [rows, q, direction]);

  const openRecording = async (r: RecordingRow) => {
    setActive(r); setSignedUrl(null); setPlaying(false);
    const { data, error } = await supabase.functions.invoke('recording-url', {
      body: { recording_id: r.id, action: 'play', expires_in: 1800 },
    });
    if (error) { toast.error(error.message); return; }
    setSignedUrl((data as any)?.url);
  };

  const transcribe = async () => {
    if (!active) return;
    setTranscribing(true);
    const { data, error } = await supabase.functions.invoke('recording-transcribe', {
      body: { recording_id: active.id },
    });
    setTranscribing(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Transcription complete');
    await load();
    const updated = (await supabase.from('call_recordings').select('*, call:calls(*)').eq('id', active.id).maybeSingle()).data as any;
    if (updated) setActive(updated);
  };

  const download = async () => {
    if (!active) return;
    const { data, error } = await supabase.functions.invoke('recording-url', {
      body: { recording_id: active.id, action: 'download', expires_in: 600 },
    });
    if (error) { toast.error(error.message); return; }
    window.open((data as any).url, '_blank');
  };

  const stats = useMemo(() => ({
    total: rows.length,
    duration: rows.reduce((a, r) => a + (r.duration_seconds || 0), 0),
    transcribed: rows.filter(r => r.transcription_status === 'completed').length,
    storage: rows.reduce((a, r) => a + (r.size_bytes || 0), 0),
  }), [rows]);

  return (
    <MainLayout>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Call Recordings</h1>
            <p className="text-sm text-muted-foreground">Search, play, transcribe and audit call recordings</p>
          </div>
          <Button onClick={load} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Card className="p-4"><div className="text-xs text-muted-foreground">Recordings</div><div className="text-2xl font-bold">{stats.total}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Total duration</div><div className="text-2xl font-bold">{Math.round(stats.duration / 60)}m</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Transcribed</div><div className="text-2xl font-bold">{stats.transcribed}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Storage used</div><div className="text-2xl font-bold">{fmtSize(stats.storage)}</div></Card>
        </div>

        <Card className="p-3 flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 absolute left-2 top-2.5 text-muted-foreground" />
            <Input placeholder="Search number, transcript, summary..." value={q} onChange={e => setQ(e.target.value)} className="pl-8" />
          </div>
          <Select value={direction} onValueChange={setDirection}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All directions</SelectItem>
              <SelectItem value="inbound">Inbound</SelectItem>
              <SelectItem value="outbound">Outbound</SelectItem>
              <SelectItem value="internal">Internal</SelectItem>
            </SelectContent>
          </Select>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
        </Card>

        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left">
                <th className="p-3"></th>
                <th className="p-3">Number</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Size</th>
                <th className="p-3">Transcript</th>
                <th className="p-3">Sentiment</th>
                <th className="p-3">Date</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && !loading && (
                <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No recordings match your filters.</td></tr>
              )}
              {filtered.map(r => {
                const dir = r.call?.direction;
                const Icon = dir === 'inbound' ? PhoneIncoming : dir === 'outbound' ? PhoneOutgoing : PhoneMissed;
                return (
                  <tr key={r.id} className="border-t hover:bg-muted/30 cursor-pointer" onClick={() => openRecording(r)}>
                    <td className="p-3"><Icon className="h-4 w-4 text-muted-foreground" /></td>
                    <td className="p-3 font-mono">{dir === 'inbound' ? r.call?.from_number : r.call?.to_number || '—'}</td>
                    <td className="p-3 font-mono">{fmtDuration(r.duration_seconds)}</td>
                    <td className="p-3 text-muted-foreground">{fmtSize(r.size_bytes)}</td>
                    <td className="p-3">
                      <Badge variant={r.transcription_status === 'completed' ? 'default' : 'outline'} className="capitalize">
                        {r.transcription_status || 'pending'}
                      </Badge>
                    </td>
                    <td className="p-3">
                      {r.sentiment ? (
                        <Badge variant="outline" className="capitalize">{r.sentiment}</Badge>
                      ) : '—'}
                    </td>
                    <td className="p-3 text-muted-foreground">{format(new Date(r.created_at), 'MMM d, HH:mm')}</td>
                    <td className="p-3"><Button size="sm" variant="outline"><Play className="h-3 w-3 mr-1" />Open</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>

      <Dialog open={!!active} onOpenChange={(o) => { if (!o) { setActive(null); setSignedUrl(null); } }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Recording
              {active?.consent_given === false && <Badge variant="destructive"><ShieldAlert className="h-3 w-3 mr-1" />No consent</Badge>}
            </DialogTitle>
          </DialogHeader>
          {active && (
            <Tabs defaultValue="info">
              <TabsList>
                <TabsTrigger value="info">Call Info</TabsTrigger>
                <TabsTrigger value="recording">Recording</TabsTrigger>
                <TabsTrigger value="transcript">Transcript</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </TabsList>
              <TabsContent value="info" className="space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><span className="text-muted-foreground">Direction:</span> <span className="capitalize">{active.call?.direction}</span></div>
                  <div><span className="text-muted-foreground">Status:</span> <span className="capitalize">{active.call?.status}</span></div>
                  <div><span className="text-muted-foreground">From:</span> {active.call?.from_number || '—'}</div>
                  <div><span className="text-muted-foreground">To:</span> {active.call?.to_number || '—'}</div>
                  <div><span className="text-muted-foreground">Duration:</span> {fmtDuration(active.duration_seconds)}</div>
                  <div><span className="text-muted-foreground">Size:</span> {fmtSize(active.size_bytes)}</div>
                  <div><span className="text-muted-foreground">Started:</span> {active.call?.started_at && format(new Date(active.call.started_at), 'PP HH:mm:ss')}</div>
                  <div><span className="text-muted-foreground">Retention until:</span> {active.retention_until ? format(new Date(active.retention_until), 'PP') : '—'}</div>
                </div>
              </TabsContent>
              <TabsContent value="recording" className="space-y-3">
                {signedUrl ? (
                  <Waveform url={signedUrl} playing={playing} onTogglePlay={() => setPlaying(p => !p)} />
                ) : <div className="text-sm text-muted-foreground">Loading audio…</div>}
                <div className="flex gap-2">
                  <Button onClick={download} variant="outline" size="sm"><Download className="h-4 w-4 mr-1" />Download</Button>
                  <Button onClick={transcribe} disabled={transcribing} size="sm">
                    <Sparkles className="h-4 w-4 mr-1" />{transcribing ? 'Transcribing…' : 'Transcribe with AI'}
                  </Button>
                </div>
              </TabsContent>
              <TabsContent value="transcript" className="space-y-3">
                {active.summary && (
                  <Card className="p-3 bg-muted/40">
                    <div className="text-xs text-muted-foreground mb-1">AI Summary</div>
                    <div className="text-sm">{active.summary}</div>
                  </Card>
                )}
                {active.keywords && active.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {active.keywords.map(k => <Badge key={k} variant="secondary">{k}</Badge>)}
                  </div>
                )}
                <div className="text-sm whitespace-pre-wrap max-h-[40vh] overflow-y-auto">
                  {active.transcription || <span className="text-muted-foreground">No transcript yet. Click "Transcribe with AI" on the Recording tab.</span>}
                </div>
              </TabsContent>
              <TabsContent value="notes" className="text-sm">
                {active.call?.notes || <span className="text-muted-foreground">No notes for this call.</span>}
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
