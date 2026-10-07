import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Calendar, RefreshCw, CheckCircle2, AlertCircle,
  ExternalLink, Unplug, Loader2, Info,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTenant } from '@/contexts/TenantContext';
import { format, parseISO } from 'date-fns';

// ── Hook: fetch Google Calendar connection status ────────────────────────────
function useGoogleCalendarConnection() {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['google_calendar_connection', tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return null;
      const { data, error } = await (supabase as any)
        .from('google_calendar_connections')
        .select('*')
        .eq('tenant_id', tenant.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenant?.id,
    refetchInterval: 30_000, // check every 30s
  });
}

// ── Main Component ───────────────────────────────────────────────────────────
const GoogleCalendarConnect: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: connection, isLoading: connLoading } = useGoogleCalendarConnection();
  const [connecting, setConnecting] = useState(false);
  const [syncing,    setSyncing]    = useState(false);
  const [syncResult, setSyncResult] = useState<{ stats?: any; error?: string } | null>(null);

  // ── Step 1: Initiate OAuth flow ────────────────────────────────────────────
  const handleConnect = useCallback(async () => {
    setConnecting(true);
    setSyncResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        toast.error('Please log in first.');
        return;
      }

      const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) || 'https://pkwlgywowvyztnbsvjff.supabase.co';
      let authUrl: string | null = null;
      let state = crypto.randomUUID() + '-' + crypto.randomUUID();

      try {
        const res = await fetch(`${supabaseUrl}/functions/v1/google-calendar-oauth-init`, {
          method:  'POST',
          headers: {
            Authorization:  `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        });

        if (res.ok) {
          const json = await res.json();
          if (json.auth_url) authUrl = json.auth_url;
        }
      } catch (e) {
        console.warn('google-calendar-oauth-init edge function not ready, using direct Google OAuth fallback', e);
      }

      // Direct fallback if edge function is deploying/pending
      if (!authUrl) {
        const clientId = '946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com';
        const redirectUri = `${supabaseUrl}/functions/v1/google-calendar-oauth-callback`;
        const scopes = [
          'https://www.googleapis.com/auth/calendar.events.readonly',
          'https://www.googleapis.com/auth/calendar.readonly',
          'https://www.googleapis.com/auth/userinfo.email',
          'openid',
        ];

        const params = new URLSearchParams({
          client_id:              clientId,
          redirect_uri:           redirectUri,
          response_type:          'code',
          scope:                  scopes.join(' '),
          access_type:            'offline',
          prompt:                 'consent',
          include_granted_scopes: 'true',
          state,
        });

        authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
      }

      if (!authUrl) {
        toast.error('Failed to generate Google authorization URL.');
        setConnecting(false);
        return;
      }

      // Open in popup — same pattern as Google Ads OAuth
      const popup = window.open(
        authUrl,
        'google-calendar-oauth',
        'width=520,height=660,left=200,top=100'
      );

      // Listen for postMessage from callback page
      const onMessage = (event: MessageEvent) => {
        if (event.data?.type !== 'google-calendar-oauth') return;
        window.removeEventListener('message', onMessage);
        if (event.data.success) {
          toast.success('Google Calendar connected successfully!');
          queryClient.invalidateQueries({ queryKey: ['google_calendar_connection'] });
        } else {
          toast.error('Failed to connect Google Calendar.');
        }
        popup?.close();
        setConnecting(false);
      };

      window.addEventListener('message', onMessage);

      // Fallback: detect popup close
      const timer = setInterval(() => {
        if (popup?.closed) {
          clearInterval(timer);
          window.removeEventListener('message', onMessage);
          setConnecting(false);
          queryClient.invalidateQueries({ queryKey: ['google_calendar_connection'] });
        }
      }, 1000);

    } catch (err: any) {
      toast.error(err.message || 'Connection error.');
      setConnecting(false);
    }
  }, [queryClient]);

  // ── Step 2: Manual sync ────────────────────────────────────────────────────
  const handleSync = useCallback(async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const res = await fetch(`${supabaseUrl}/functions/v1/google-calendar-sync`, {
        method:  'POST',
        headers: {
          Authorization:  `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const json = await res.json();
      if (!res.ok) {
        setSyncResult({ error: json.error || 'Sync failed.' });
        toast.error(json.error || 'Sync failed.');
      } else {
        setSyncResult({ stats: json.stats });
        toast.success(json.message || 'Sync complete!');
        queryClient.invalidateQueries({ queryKey: ['meetings'] });
        queryClient.invalidateQueries({ queryKey: ['leads'] });
        queryClient.invalidateQueries({ queryKey: ['google_calendar_connection'] });
      }
    } catch (err: any) {
      setSyncResult({ error: err.message });
      toast.error(err.message || 'Sync error.');
    } finally {
      setSyncing(false);
    }
  }, [queryClient]);

  // ── Disconnect ─────────────────────────────────────────────────────────────
  const handleDisconnect = useCallback(async () => {
    if (!confirm('Disconnect Google Calendar? Existing meetings will remain in CRM.')) return;
    try {
      const { error } = await (supabase as any)
        .from('google_calendar_connections')
        .update({ status: 'disconnected' })
        .eq('id', connection?.id);
      if (error) throw error;
      toast.success('Google Calendar disconnected.');
      queryClient.invalidateQueries({ queryKey: ['google_calendar_connection'] });
    } catch (e: any) {
      toast.error(e.message || 'Failed to disconnect.');
    }
  }, [connection, queryClient]);

  const isConnected = connection?.status === 'connected';

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Card className="border-2 border-dashed border-border/60 hover:border-primary/40 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            {/* Google Calendar Icon (inline SVG) */}
            <div className="w-10 h-10 rounded-xl bg-white shadow-sm border flex items-center justify-center p-1.5">
              <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                <rect x="6" y="6" width="36" height="36" rx="4" fill="#fff" stroke="#e5e7eb" strokeWidth="1" />
                <rect x="6" y="14" width="36" height="4" fill="#4285F4" />
                <rect x="14" y="6" width="4" height="8" rx="2" fill="#EA4335" />
                <rect x="30" y="6" width="4" height="8" rx="2" fill="#EA4335" />
                <text x="24" y="34" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#4285F4">
                  {new Date().getDate()}
                </text>
              </svg>
            </div>
            <div>
              <CardTitle className="text-base">Google Calendar</CardTitle>
              <CardDescription className="text-xs">Appointment Scheduling → CRM Leads</CardDescription>
            </div>
          </div>
          {connLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : isConnected ? (
            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-300 gap-1.5">
              <CheckCircle2 className="h-3 w-3" /> Connected
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1.5 text-muted-foreground">
              <AlertCircle className="h-3 w-3" /> Not Connected
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Connection info when connected */}
        {isConnected && connection && (
          <div className="text-xs text-muted-foreground space-y-1 bg-muted/40 rounded-lg p-3">
            <div className="flex justify-between">
              <span>Account</span>
              <span className="font-medium text-foreground">{connection.google_email}</span>
            </div>
            {connection.last_sync_at && (
              <div className="flex justify-between">
                <span>Last synced</span>
                <span className="font-medium text-foreground">
                  {format(parseISO(connection.last_sync_at), 'dd MMM yyyy, h:mm a')}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Calendar</span>
              <span className="font-medium text-foreground">{connection.calendar_id || 'Primary'}</span>
            </div>
          </div>
        )}

        {/* Info alert */}
        <Alert className="py-2 px-3">
          <Info className="h-3.5 w-3.5" />
          <AlertDescription className="text-xs ml-1">
            {isConnected
              ? 'Bookings from your Google Appointment Schedule are automatically synced as CRM Leads when customers book.'
              : 'Connect to automatically capture customer bookings from Google Calendar Appointment Scheduling as CRM Leads.'}
          </AlertDescription>
        </Alert>

        {/* Sync result */}
        {syncResult && (
          <Alert className={`py-2 px-3 ${syncResult.error ? 'border-red-300 bg-red-50' : 'border-emerald-300 bg-emerald-50'}`}>
            <AlertDescription className="text-xs">
              {syncResult.error ? (
                <span className="text-red-700">{syncResult.error}</span>
              ) : (
                <span className="text-emerald-700">
                  ✓ Sync complete — {syncResult.stats?.created} created, {syncResult.stats?.updated} updated
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          {!isConnected ? (
            <Button
              id="google-calendar-connect-btn"
              onClick={handleConnect}
              disabled={connecting || connLoading}
              className="gap-2"
            >
              {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
              {connecting ? 'Connecting…' : 'Connect Google Calendar'}
            </Button>
          ) : (
            <>
              <Button
                id="google-calendar-sync-btn"
                onClick={handleSync}
                disabled={syncing}
                variant="default"
                size="sm"
                className="gap-2"
              >
                {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {syncing ? 'Syncing…' : 'Sync Now'}
              </Button>

              <Button
                id="google-calendar-booking-page-btn"
                variant="outline"
                size="sm"
                className="gap-2"
                asChild
              >
                <a
                  href="https://calendar.app.google/j4S7F6maThRjSfrY7"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Booking Page
                </a>
              </Button>

              <Button
                id="google-calendar-disconnect-btn"
                onClick={handleDisconnect}
                variant="ghost"
                size="sm"
                className="gap-2 text-muted-foreground hover:text-destructive"
              >
                <Unplug className="h-3.5 w-3.5" />
                Disconnect
              </Button>
            </>
          )}
        </div>

        {/* Setup guide */}
        {!isConnected && (
          <div className="text-xs text-muted-foreground space-y-1 pt-1">
            <p className="font-medium text-foreground">Setup steps:</p>
            <ol className="list-decimal list-inside space-y-0.5 pl-1">
              <li>Click "Connect Google Calendar" above</li>
              <li>Log in with your Google account that owns the Calendar</li>
              <li>Grant read access to Calendar events</li>
              <li>Customer bookings will automatically appear as CRM Leads</li>
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GoogleCalendarConnect;
