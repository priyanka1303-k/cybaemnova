import React, { useEffect, useState } from 'react';
import { Phone, PhoneOff, PhoneIncoming, PhoneOutgoing, Mic, MicOff, Pause, Play, X, Minimize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWebRTCPhone } from '@/hooks/useWebRTCPhone';
import { cn } from '@/lib/utils';

const DTMF_KEYS = ['1','2','3','4','5','6','7','8','9','*','0','#'];

interface FloatingDialerProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function FloatingDialer({ open: controlledOpen, onOpenChange }: FloatingDialerProps = {}) {
  const phone = useWebRTCPhone();
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? controlledOpen! : internalOpen;
  const setOpen = (v: boolean) => { if (isControlled) onOpenChange?.(v); else setInternalOpen(v); };
  const [number, setNumber] = useState('');
  const [callSeconds, setCallSeconds] = useState(0);


  useEffect(() => {
    if (open && phone.state === 'idle') phone.initialize();
  }, [open, phone]);

  // Auto-open + pop on incoming + on click-to-call event
  useEffect(() => {
    if (phone.state === 'ringing') setOpen(true);
  }, [phone.state]);

  useEffect(() => {
    const onCall = (e: Event) => {
      const ce = e as CustomEvent<{ number: string }>;
      setOpen(true);
      setNumber(ce.detail.number);
      // Defer dial until registered
      const tryDial = () => {
        if (phone.state === 'registered') phone.dial(ce.detail.number);
        else setTimeout(tryDial, 400);
      };
      if (phone.state === 'idle') phone.initialize();
      tryDial();
    };
    window.addEventListener('crm:click-to-call', onCall);
    return () => window.removeEventListener('crm:click-to-call', onCall);
  }, [phone]);

  // Call timer
  useEffect(() => {
    if (phone.state !== 'in_call') { setCallSeconds(0); return; }
    const t = setInterval(() => setCallSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [phone.state]);

  const fmt = (s: number) => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;

  if (!open) {
    if (isControlled) return null;
    return (
      <Button
        onClick={() => setOpen(true)}
        size="lg"
        className="fixed top-20 right-6 z-50 h-14 w-14 rounded-full shadow-lg"
        aria-label="Open dialer"
      >
        <Phone className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed top-16 right-4 z-50 w-80 p-4 shadow-2xl">

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4" />
          <span className="font-semibold text-sm">Dialer</span>
          <StatusBadge state={phone.state} />
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)}>
            <Minimize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {phone.state === 'no_extension' && (
        <div className="text-sm text-muted-foreground p-3 bg-muted rounded">
          {phone.error || 'No SIP extension assigned. Ask your admin to set one up in Settings → Telephony.'}
        </div>
      )}
      {phone.state === 'error' && (
        <div className="text-sm text-destructive p-3 bg-destructive/10 rounded">{phone.error}</div>
      )}

      {phone.state === 'ringing' && (
        <div className="text-center py-4">
          <PhoneIncoming className="h-10 w-10 mx-auto text-primary animate-pulse" />
          <div className="mt-2 font-medium">Incoming call</div>
          <div className="text-sm text-muted-foreground">{phone.remoteParty}</div>
          <div className="flex gap-2 mt-4 justify-center">
            <Button onClick={phone.answer} className="bg-green-600 hover:bg-green-700"><Phone className="mr-2 h-4 w-4"/>Answer</Button>
            <Button onClick={phone.hangup} variant="destructive"><PhoneOff className="mr-2 h-4 w-4"/>Reject</Button>
          </div>
        </div>
      )}

      {phone.state === 'in_call' && (
        <div className="text-center py-3">
          <PhoneOutgoing className="h-8 w-8 mx-auto text-primary" />
          <div className="mt-2 font-medium">{phone.remoteParty}</div>
          <div className="text-2xl font-mono mt-1">{fmt(callSeconds)}</div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            <Button variant="outline" onClick={phone.toggleMute}>
              {phone.muted ? <MicOff className="h-4 w-4"/> : <Mic className="h-4 w-4"/>}
            </Button>
            <Button variant="outline" onClick={phone.toggleHold}>
              {phone.onHold ? <Play className="h-4 w-4"/> : <Pause className="h-4 w-4"/>}
            </Button>
            <Button variant="destructive" onClick={phone.hangup}>
              <PhoneOff className="h-4 w-4"/>
            </Button>
          </div>
        </div>
      )}

      {(phone.state === 'registered' || phone.state === 'idle' || phone.state === 'connecting' || phone.state === 'ended') && (
        <>
          <Input
            value={number}
            onChange={e => setNumber(e.target.value)}
            placeholder="Enter number…"
            className="mb-3 text-center text-lg tracking-wider"
          />
          <div className="grid grid-cols-3 gap-2 mb-3">
            {DTMF_KEYS.map(k => (
              <Button
                key={k}
                variant="outline"
                className="h-12 text-lg"
                onClick={() => setNumber(n => n + k)}
              >{k}</Button>
            ))}
          </div>
          <Button
            className="w-full bg-green-600 hover:bg-green-700"
            disabled={phone.state !== 'registered' || !number}
            onClick={() => phone.dial(number)}
          >
            {phone.state === 'connecting' ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Phone className="mr-2 h-4 w-4"/>}
            Call
          </Button>
        </>
      )}
    </Card>
  );
}

function StatusBadge({ state }: { state: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    idle:        { label: 'Offline',      cls: 'bg-muted text-muted-foreground' },
    connecting:  { label: 'Connecting…',  cls: 'bg-yellow-500/15 text-yellow-700' },
    registered:  { label: 'Online',       cls: 'bg-green-500/15 text-green-700' },
    ringing:     { label: 'Ringing',      cls: 'bg-primary/15 text-primary' },
    in_call:     { label: 'On call',      cls: 'bg-blue-500/15 text-blue-700' },
    ended:       { label: 'Ended',        cls: 'bg-muted text-muted-foreground' },
    error:       { label: 'Error',        cls: 'bg-destructive/15 text-destructive' },
    no_extension:{ label: 'No extension', cls: 'bg-destructive/15 text-destructive' },
  };
  const m = map[state] || map.idle;
  return <Badge variant="outline" className={cn('text-[10px] uppercase tracking-wide', m.cls)}>{m.label}</Badge>;
}

/** Helper to trigger a click-to-call from anywhere in the app */
export function clickToCall(number: string) {
  window.dispatchEvent(new CustomEvent('crm:click-to-call', { detail: { number } }));
}
