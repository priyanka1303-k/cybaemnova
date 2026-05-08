import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import JsSIP from 'jssip';

export type DialerState =
  | 'idle' | 'connecting' | 'registered' | 'ringing'
  | 'in_call' | 'ended' | 'error' | 'no_extension';

interface SipCreds {
  extension: string;
  password: string;
  display_name?: string;
  outbound_caller_id?: string;
  sip_wss_url: string;
  sip_domain: string;
}

export function useWebRTCPhone() {
  const uaRef = useRef<JsSIP.UA | null>(null);
  const sessionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<DialerState>('idle');
  const [creds, setCreds] = useState<SipCreds | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remoteParty, setRemoteParty] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const [onHold, setOnHold] = useState(false);

  // Lazy-create the audio element used to render remote stream
  useEffect(() => {
    const el = document.createElement('audio');
    el.autoplay = true;
    document.body.appendChild(el);
    audioRef.current = el;
    return () => { el.remove(); };
  }, []);

  const initialize = useCallback(async () => {
    if (uaRef.current) return;
    setState('connecting');
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('sip-credentials');
      if (fnErr || !data || (data as any).error) {
        const code = (data as any)?.error;
        if (code === 'no_extension' || code === 'pbx_disabled') {
          setState('no_extension');
          setError((data as any).message || 'PBX not available');
          return;
        }
        throw new Error(fnErr?.message || (data as any)?.error || 'Failed to fetch SIP creds');
      }
      const c = data as SipCreds;
      setCreds(c);

      const socket = new JsSIP.WebSocketInterface(c.sip_wss_url);
      const ua = new JsSIP.UA({
        sockets: [socket],
        uri: `sip:${c.extension}@${c.sip_domain}`,
        password: c.password,
        display_name: c.display_name || c.extension,
        register: true,
      });

      ua.on('registered', () => setState('registered'));
      ua.on('unregistered', () => setState('idle'));
      ua.on('registrationFailed', (e: any) => {
        setState('error');
        setError(`Registration failed: ${e?.cause || 'unknown'}`);
      });

      ua.on('newRTCSession', (data: any) => {
        const session = data.session;
        sessionRef.current = session;
        setRemoteParty(
          session.remote_identity?.display_name ||
          session.remote_identity?.uri?.user || 'Unknown'
        );

        if (session.direction === 'incoming') setState('ringing');

        session.on('peerconnection', (pc: any) => {
          pc.peerconnection.addEventListener('track', (e: RTCTrackEvent) => {
            if (audioRef.current && e.streams[0]) {
              audioRef.current.srcObject = e.streams[0];
            }
          });
        });
        session.on('accepted', () => setState('in_call'));
        session.on('confirmed', () => setState('in_call'));
        session.on('ended', () => { setState('ended'); sessionRef.current = null; setMuted(false); setOnHold(false); });
        session.on('failed', (e: any) => {
          setState('error');
          setError(e?.cause || 'Call failed');
          sessionRef.current = null;
        });
      });

      ua.start();
      uaRef.current = ua;
    } catch (e) {
      setState('error');
      setError(e instanceof Error ? e.message : 'Initialization failed');
    }
  }, []);

  const dial = useCallback((number: string) => {
    if (!uaRef.current || !creds) return;
    const target = `sip:${number}@${creds.sip_domain}`;
    uaRef.current.call(target, {
      mediaConstraints: { audio: true, video: false },
      rtcOfferConstraints: { offerToReceiveAudio: true, offerToReceiveVideo: false },
    });
  }, [creds]);

  const answer = useCallback(() => {
    sessionRef.current?.answer({ mediaConstraints: { audio: true, video: false } });
  }, []);
  const hangup = useCallback(() => { sessionRef.current?.terminate(); }, []);
  const toggleMute = useCallback(() => {
    if (!sessionRef.current) return;
    if (muted) sessionRef.current.unmute({ audio: true });
    else sessionRef.current.mute({ audio: true });
    setMuted(m => !m);
  }, [muted]);
  const toggleHold = useCallback(() => {
    if (!sessionRef.current) return;
    if (onHold) sessionRef.current.unhold();
    else sessionRef.current.hold();
    setOnHold(h => !h);
  }, [onHold]);
  const sendDTMF = useCallback((tone: string) => { sessionRef.current?.sendDTMF(tone); }, []);
  const transfer = useCallback((target: string) => {
    if (!sessionRef.current || !creds) return;
    sessionRef.current.refer(`sip:${target}@${creds.sip_domain}`);
  }, [creds]);

  const teardown = useCallback(() => {
    sessionRef.current?.terminate();
    uaRef.current?.stop();
    uaRef.current = null;
    sessionRef.current = null;
    setState('idle');
  }, []);

  useEffect(() => () => { teardown(); }, [teardown]);

  return {
    state, error, remoteParty, muted, onHold, creds,
    initialize, dial, answer, hangup, toggleMute, toggleHold, sendDTMF, transfer, teardown,
  };
}
