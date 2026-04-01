import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const TIMEOUT_MS = 10000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const withTimeout = async <T>(p: Promise<T>, ms: number, label: string): Promise<T> => {
  let tid: number | undefined;
  const tp = new Promise<T>((_, rej) => { tid = setTimeout(() => rej(new Error(`${label} timed out after ${ms}ms`)), ms); });
  try { return await Promise.race([p, tp]); } finally { if (tid !== undefined) clearTimeout(tid); }
};

interface SmtpSocket { conn: Deno.Conn; buffer: string; }

async function writeCmd(s: SmtpSocket, cmd: string) {
  await withTimeout(s.conn.write(encoder.encode(`${cmd}\r\n`)), TIMEOUT_MS, cmd.split(' ')[0]);
}

async function readResp(s: SmtpSocket) {
  const chunk = new Uint8Array(1024);
  while (true) {
    if (s.buffer.indexOf('\n') >= 0) {
      const lines: string[] = [];
      while (true) {
        const idx = s.buffer.indexOf('\n');
        if (idx < 0) break;
        const raw = s.buffer.slice(0, idx).replace(/\r$/, '');
        s.buffer = s.buffer.slice(idx + 1);
        if (!raw) continue;
        lines.push(raw);
        if (raw.length >= 4 && raw[3] !== '-') {
          return { code: Number(raw.slice(0, 3)), lines };
        }
      }
    }
    const n = await withTimeout(s.conn.read(chunk), TIMEOUT_MS, 'read');
    if (n === null) throw new Error('Connection closed unexpectedly');
    s.buffer += decoder.decode(chunk.subarray(0, n), { stream: true });
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { smtp_host, smtp_port, smtp_username, smtp_password, smtp_encryption, mode } = await req.json();

    if (!smtp_host || !smtp_username) {
      return new Response(
        JSON.stringify({ success: false, message: 'SMTP host and username are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const port = Number(smtp_port) || 587;
    const encryption = smtp_encryption || 'tls';
    const steps: string[] = [];

    let socket: SmtpSocket | null = null;

    try {
      // Step 1: Connect
      steps.push(`Connecting to ${smtp_host}:${port} (${encryption})...`);
      const conn = encryption === 'ssl'
        ? await withTimeout(Deno.connectTls({ hostname: smtp_host, port }), TIMEOUT_MS, 'SSL connect')
        : await withTimeout(Deno.connect({ hostname: smtp_host, port }), TIMEOUT_MS, 'TCP connect');
      socket = { conn, buffer: '' };
      steps.push('✅ Connected');

      // Step 2: Read greeting
      const greeting = await readResp(socket);
      if (![220].includes(greeting.code)) throw new Error(`Unexpected greeting: ${greeting.lines.join(' ')}`);
      steps.push('✅ Server greeting received');

      // Step 3: EHLO
      await writeCmd(socket, `EHLO verify-test`);
      const ehlo = await readResp(socket);
      if (ehlo.code !== 250) throw new Error(`EHLO failed: ${ehlo.lines.join(' ')}`);
      steps.push('✅ EHLO accepted');

      // Step 4: STARTTLS if needed
      if (encryption === 'tls') {
        await writeCmd(socket, 'STARTTLS');
        const starttls = await readResp(socket);
        if (starttls.code !== 220) throw new Error(`STARTTLS failed: ${starttls.lines.join(' ')}`);
        socket = {
          conn: await withTimeout(Deno.startTls(socket.conn as Deno.TcpConn, { hostname: smtp_host }), TIMEOUT_MS, 'TLS upgrade'),
          buffer: '',
        };
        steps.push('✅ TLS established');

        await writeCmd(socket, `EHLO verify-test`);
        const ehlo2 = await readResp(socket);
        if (ehlo2.code !== 250) throw new Error(`EHLO after TLS failed: ${ehlo2.lines.join(' ')}`);
        steps.push('✅ EHLO after TLS accepted');
      }

      // Step 5: AUTH LOGIN
      if (smtp_username && smtp_password) {
        await writeCmd(socket, 'AUTH LOGIN');
        const authStart = await readResp(socket);
        if (authStart.code !== 334) throw new Error(`AUTH LOGIN rejected: ${authStart.lines.join(' ')}`);

        await writeCmd(socket, btoa(smtp_username));
        const userResp = await readResp(socket);
        if (userResp.code !== 334) throw new Error(`Username rejected: ${userResp.lines.join(' ')}`);

        await writeCmd(socket, btoa(smtp_password));
        const passResp = await readResp(socket);
        if (passResp.code !== 235) throw new Error(`Authentication failed: ${passResp.lines.join(' ')}`);
        steps.push('✅ Authentication successful');
      }

      // Cleanup
      try { await writeCmd(socket, 'QUIT'); } catch { /* ignore */ }

      return new Response(
        JSON.stringify({ success: true, message: 'SMTP verification successful', steps }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    } finally {
      try { socket?.conn.close(); } catch { /* ignore */ }
    }
  } catch (error: unknown) {
    console.error('SMTP verify error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, message: `SMTP verification failed: ${message}` }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
