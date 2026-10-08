import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  Calendar, RefreshCw, CheckCircle2, AlertCircle,
  ExternalLink, Unplug, Loader2, Info, Pencil,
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

  const initialUrl = connection?.booking_page_url || localStorage.getItem('gc_booking_page_url') || 'https://calendar.app.google/j4S7F6maThRjSfrY7';
  const [bookingUrl, setBookingUrl] = useState(initialUrl);
  const [editUrlOpen, setEditUrlOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [savingUrl, setSavingUrl] = useState(false);

  useEffect(() => {
    if (connection?.booking_page_url) {
      setBookingUrl(connection.booking_page_url);
      setUrlInput(connection.booking_page_url);
    }
  }, [connection?.booking_page_url]);

  const handleSaveUrl = async () => {
    if (!urlInput.trim()) return;
    setSavingUrl(true);
    try {
      localStorage.setItem('gc_booking_page_url', urlInput.trim());
      setBookingUrl(urlInput.trim());
      if (connection?.id) {
        await (supabase as any)
          .from('google_calendar_connections')
          .update({ booking_page_url: urlInput.trim() })
          .eq('id', connection.id);
      }
      toast.success('Booking Page link updated successfully!');
      setEditUrlOpen(false);
      queryClient.invalidateQueries({ queryKey: ['google_calendar_connection'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to update Booking Page link');
    } finally {
      setSavingUrl(false);
    }
  };

  // ── Step 1: Initiate OAuth flow ────────────────────────────────────────────
  const { tenant } = useTenant();
  const handleConnect = useCallback(async () => {
    setConnecting(true);
    setSyncResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        toast.error('Please log in first.');
        setConnecting(false);
        return;
      }

      const clientId = '946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com';
      const redirectUri = `${window.location.origin}/oauth/callback`;
      const scopes = [
        'https://www.googleapis.com/auth/calendar.events.readonly',
        'https://www.googleapis.com/auth/calendar.readonly',
        'https://www.googleapis.com/auth/userinfo.email',
        'openid',
      ];

      const stateObj = {
        provider: 'google_calendar',
        tenant_id: tenant?.id || '59c3ebdf-bca2-47b1-ae74-34819a718946',
        user_id: user.id,
      };
      const state = btoa(JSON.stringify(stateObj));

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

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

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
  }, [tenant, queryClient]);

  // ── Step 2: Manual sync (Edge Function + Client Fallback) ────────────────
  const handleSync = useCallback(async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) || 'https://pkwlgywowvyztnbsvjff.supabase.co';

      let syncedViaFunction = false;
      try {
        const res = await fetch(`${supabaseUrl}/functions/v1/google-calendar-sync`, {
          method:  'POST',
          headers: {
            Authorization:  `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        });

        if (res.ok) {
          const json = await res.json();
          setSyncResult({ stats: json.stats });
          toast.success(json.message || 'Sync complete!');
          syncedViaFunction = true;
        }
      } catch (_) {}

      // Client-side direct sync if Edge Function is unavailable
      if (!syncedViaFunction && connection) {
        let accessToken = connection.access_token;
        const clientId = '946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com';
        const clientSecret = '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';

        // Refresh token if expired
        if (connection.token_expires_at && new Date(connection.token_expires_at) <= new Date()) {
          if (connection.refresh_token) {
            const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                refresh_token: connection.refresh_token,
                grant_type: 'refresh_token',
              }),
            });
            if (refreshRes.ok) {
              const refreshData = await refreshRes.json();
              accessToken = refreshData.access_token;
              const newExpiresAt = new Date(Date.now() + (refreshData.expires_in - 60) * 1000).toISOString();
              await (supabase as any)
                .from('google_calendar_connections')
                .update({ access_token: accessToken, token_expires_at: newExpiresAt })
                .eq('id', connection.id);
            }
          }
        }

        // Fetch Google Calendar events directly
        const timeMin = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const calId = encodeURIComponent(connection.calendar_id || 'primary');
        const eventsRes = await fetch(
          `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?` +
          new URLSearchParams({
            timeMin,
            singleEvents: 'true',
            maxResults: '100',
            orderBy: 'startTime',
          }),
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        if (!eventsRes.ok) {
          throw new Error('Failed to fetch calendar events from Google.');
        }

        const eventsData = await eventsRes.json();
        const events: any[] = eventsData.items || [];
        const organizer = connection.google_email || '';

        let created = 0, updated = 0;

        for (const event of events) {
          const attendees: any[] = event.attendees || [];
          const customer = attendees.find((a: any) => a.email !== organizer && !a.organizer) ||
                           attendees.find((a: any) => a.email !== organizer) ||
                           { displayName: event.summary || 'Google Appointment', email: null };

          const desc = event.description || '';
          const phone = parseField(desc, ['phone', 'phone number', 'mobile', 'contact number']);
          const city = parseField(desc, ['city', 'location', 'city / location']);
          const solutions = parseField(desc, ['solutions', 'solutions required', 'services required', 'service']);

          const email = customer.email || null;
          const fullName = customer.displayName || email?.split('@')[0] || event.summary || 'Google Appointment';
          const startTime = event.start?.dateTime ? new Date(event.start.dateTime).toISOString() : new Date().toISOString();
          const meetLink = event.conferenceData?.entryPoints?.find((ep: any) => ep.entryPointType === 'video')?.uri || null;

          const { data: existingMeeting } = await (supabase as any)
            .from('meetings')
            .select('id')
            .eq('google_event_id', event.id)
            .maybeSingle();

          const meetingData = {
            title: event.summary || 'Google Appointment',
            description: desc || null,
            meeting_type: meetLink ? 'video' : 'in-person',
            start_time: startTime,
            end_time: event.end?.dateTime ? new Date(event.end.dateTime).toISOString() : null,
            location: event.location || meetLink || null,
            participants: attendees.map((a: any) => a.email).filter(Boolean),
            google_event_id: event.id,
            google_meet_link: meetLink,
            google_html_link: event.htmlLink || null,
            google_status: event.status || 'confirmed',
            booking_source: 'Google Calendar',
            attendee_email: email,
            attendee_name: fullName,
            phone,
            solutions_required: solutions,
            tenant_id: connection.tenant_id,
          };

          if (existingMeeting) {
            await (supabase as any).from('meetings').update(meetingData).eq('id', existingMeeting.id);
            updated++;
          } else {
            const { data: newMeeting } = await (supabase as any)
              .from('meetings')
              .insert({ ...meetingData, created_by: connection.connected_by })
              .select()
              .single();

            created++;

            // Create Lead if email exists
            if (email && newMeeting) {
              const remarks = [
                `📅 Google Calendar Appointment Booking`,
                `Event ID: ${event.id}`,
                `Appointment: ${new Date(startTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
                phone ? `Phone: ${phone}` : null,
                city ? `City: ${city}` : null,
                solutions ? `Solutions: ${solutions}` : null,
                meetLink ? `Meet Link: ${meetLink}` : null,
              ].filter(Boolean).join('\n');

              const { data: newLead, error: leadErr } = await (supabase as any)
                .from('leads')
                .insert({
                  business_name: fullName,
                  contact_person: fullName,
                  mobile: phone || '0000000000',
                  email,
                  city: city || null,
                  call_status: 'new',
                  lead_source: 'custom_api',
                  lead_priority: 'high',
                  booking_source: 'Google Calendar',
                  remarks,
                  assigned_to: connection.connected_by || null,
                  tenant_id: connection.tenant_id,
                })
                .select()
                .single();

              if (leadErr) {
                console.warn('Lead creation notice:', leadErr.message);
              } else if (newLead) {
                await (supabase as any).from('meetings').update({ lead_id: newLead.id }).eq('id', newMeeting.id);
              }
            }
          }
        }

        await (supabase as any)
          .from('google_calendar_connections')
          .update({ last_sync_at: new Date().toISOString() })
          .eq('id', connection.id);

        setSyncResult({ stats: { created, updated, total: events.length } });
        toast.success(`Sync complete: ${created} created, ${updated} updated`);
      }

      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['google_calendar_connection'] });

    } catch (err: any) {
      setSyncResult({ error: err.message });
      toast.error(err.message || 'Sync error.');
    } finally {
      setSyncing(false);
    }
  }, [connection, queryClient]);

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
        <div className="flex flex-wrap gap-2 items-center">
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

          {/* Booking Page button — ALWAYS accessible to Admin & Sales Executive */}
          <Button
            id="google-calendar-booking-page-btn"
            variant="outline"
            size="sm"
            className="gap-2 border-primary/40 text-primary hover:bg-primary/5"
            asChild
          >
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Booking Page
            </a>
          </Button>

          <Button
            id="google-calendar-edit-url-btn"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => {
              setUrlInput(bookingUrl);
              setEditUrlOpen(true);
            }}
            title="Configure Booking Page Link"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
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

      {/* Edit Booking Page URL Dialog */}
      <Dialog open={editUrlOpen} onOpenChange={setEditUrlOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure Booking Page Link</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm">
            <p className="text-xs text-muted-foreground">
              Enter your Google Calendar Appointment Schedule URL. Clicking <strong>Booking Page</strong> will open this URL.
            </p>
            <Input
              id="gc-booking-url-input"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://calendar.app.google/..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUrlOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveUrl} disabled={savingUrl}>
              {savingUrl ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

function parseField(description: string, fieldNames: string[]): string | null {
  const lines = description.split(/\n|<br\s*\/?>|&#10;/i);
  for (const line of lines) {
    const lower = line.toLowerCase().trim();
    for (const name of fieldNames) {
      if (lower.startsWith(name + ':') || lower.startsWith(name + ' :')) {
        return line.substring(line.indexOf(':') + 1).replace(/<[^>]*>/g, '').trim() || null;
      }
    }
  }
  return null;
}

export default GoogleCalendarConnect;
