import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PhoneIncoming, PhoneOutgoing, PhoneMissed, Play, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

interface CallRow {
  id: string;
  direction: 'inbound' | 'outbound' | 'internal';
  from_number: string | null;
  to_number: string | null;
  status: string;
  duration_seconds: number;
  started_at: string;
  agent_user_id: string | null;
}
interface Recording { id: string; call_id: string; storage_path: string; duration_seconds: number | null; }

export default function CallsPage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [recordings, setRecordings] = useState<Record<string, Recording>>({});
  const [loading, setLoading] = useState(true);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    const { data: callData } = await supabase
      .from('calls')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(200);
    setCalls((callData as CallRow[]) || []);

    const ids = (callData || []).map((c: any) => c.id);
    if (ids.length) {
      const { data: recData } = await supabase
        .from('call_recordings')
        .select('*')
        .in('call_id', ids);
      const map: Record<string, Recording> = {};
      (recData || []).forEach((r: any) => { map[r.call_id] = r; });
      setRecordings(map);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Realtime updates for new calls
  useEffect(() => {
    const ch = supabase
      .channel('calls-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calls' }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const playRecording = async (rec: Recording) => {
    if (audioUrls[rec.id]) return;
    const { data, error } = await supabase.storage
      .from('call-recordings')
      .createSignedUrl(rec.storage_path, 3600);
    if (!error && data?.signedUrl) {
      setAudioUrls(u => ({ ...u, [rec.id]: data.signedUrl }));
    }
  };

  const fmtDuration = (s: number) => {
    const m = Math.floor(s / 60); const sec = s % 60;
    return `${m}:${sec.toString().padStart(2,'0')}`;
  };

  return (
    <MainLayout>
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Call Logs</h1>
          <p className="text-sm text-muted-foreground">All calls handled by the cloud telephony system</p>
        </div>
        <Button onClick={load} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left">
              <th className="p-3"></th>
              <th className="p-3">From</th>
              <th className="p-3">To</th>
              <th className="p-3">Status</th>
              <th className="p-3">Duration</th>
              <th className="p-3">Started</th>
              <th className="p-3">Recording</th>
            </tr>
          </thead>
          <tbody>
            {calls.length === 0 && !loading && (
              <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No calls yet. Once your PBX webhook is connected, calls will appear here in real time.</td></tr>
            )}
            {calls.map(c => {
              const Icon = c.direction === 'inbound' ? PhoneIncoming : c.direction === 'outbound' ? PhoneOutgoing : PhoneMissed;
              const rec = recordings[c.id];
              return (
                <tr key={c.id} className="border-t hover:bg-muted/30">
                  <td className="p-3"><Icon className="h-4 w-4 text-muted-foreground" /></td>
                  <td className="p-3">{c.from_number || '—'}</td>
                  <td className="p-3">{c.to_number || '—'}</td>
                  <td className="p-3"><Badge variant="outline" className="capitalize">{c.status.replace('_',' ')}</Badge></td>
                  <td className="p-3 font-mono">{fmtDuration(c.duration_seconds)}</td>
                  <td className="p-3 text-muted-foreground">{format(new Date(c.started_at), 'MMM d, HH:mm')}</td>
                  <td className="p-3">
                    {rec ? (
                      audioUrls[rec.id] ? (
                        <audio controls src={audioUrls[rec.id]} className="h-8" />
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => playRecording(rec)}>
                          <Play className="h-3 w-3 mr-1" /> Load
                        </Button>
                      )
                    ) : <span className="text-muted-foreground text-xs">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
    </MainLayout>
  );
}
