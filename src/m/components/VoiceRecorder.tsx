import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Square, Trash2 } from 'lucide-react';

interface Props {
  onRecorded: (blob: Blob, durationSec: number) => void;
  maxSec?: number;
}

export function VoiceRecorder({ onRecorded, maxSec = 120 }: Props) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    recRef.current?.stream?.getTracks().forEach((t) => t.stop());
  }, []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const dur = Math.round((Date.now() - startedAt.current) / 1000);
        stream.getTracks().forEach((t) => t.stop());
        if (blob.size > 0) onRecorded(blob, dur);
      };
      rec.start();
      recRef.current = rec;
      startedAt.current = Date.now();
      setRecording(true); setElapsed(0);
      timerRef.current = setInterval(() => {
        const sec = Math.round((Date.now() - startedAt.current) / 1000);
        setElapsed(sec);
        if (sec >= maxSec) stop();
      }, 250);
    } catch (e) {
      alert('Microphone permission denied');
    }
  };

  const stop = () => {
    recRef.current?.stop();
    setRecording(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const cancel = () => {
    chunksRef.current = [];
    recRef.current?.stream?.getTracks().forEach((t) => t.stop());
    recRef.current = null;
    setRecording(false); setElapsed(0);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  if (recording) {
    const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const ss = String(elapsed % 60).padStart(2, '0');
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 rounded-lg">
          <span className="size-2 rounded-full bg-red-600 animate-pulse"/>
          <span className="text-sm font-mono">{mm}:{ss}</span>
          <span className="text-xs ml-auto opacity-70">max {maxSec}s</span>
        </div>
        <Button size="icon" variant="destructive" onClick={cancel}><Trash2 className="size-4"/></Button>
        <Button size="icon" onClick={stop}><Square className="size-4"/></Button>
      </div>
    );
  }

  return (
    <Button type="button" size="sm" variant="outline" onClick={start}>
      <Mic className="size-4 mr-1"/>Record voice
    </Button>
  );
}
