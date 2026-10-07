import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

const OAuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [message, setMessage] = useState('Connecting your account...');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');

    if (error) {
      setStatus('error');
      setMessage(error === 'access_denied' ? 'Access denied by user.' : `Error: ${error}`);
      return;
    }

    if (code && state) {
      try {
        const stateData = JSON.parse(atob(state));

        // Check if this is Google Calendar OAuth callback
        if (stateData.provider === 'google_calendar') {
          setMessage('Exchanging Google authorization code...');
          (async () => {
            try {
              const redirectUri = `${window.location.origin}/oauth/callback`;
              const clientId = '946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com';
              const clientSecret = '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';

              const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                  code,
                  client_id: clientId,
                  client_secret: clientSecret,
                  redirect_uri: redirectUri,
                  grant_type: 'authorization_code',
                }),
              });

              if (!tokenRes.ok) {
                const errText = await tokenRes.text();
                console.error('Google token exchange error:', errText);
                throw new Error('Failed to exchange authorization code with Google.');
              }

              const tokens = await tokenRes.json();

              // Get Google user email
              let googleEmail = 'Google Calendar Account';
              try {
                const uRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                  headers: { Authorization: `Bearer ${tokens.access_token}` },
                });
                if (uRes.ok) {
                  const u = await uRes.json();
                  googleEmail = u.email || googleEmail;
                }
              } catch (_) {}

              const expiresAt = new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString();
              const { supabase } = await import('@/integrations/supabase/client');

              // Upsert connection into database
              const { error: upsertErr } = await (supabase as any)
                .from('google_calendar_connections')
                .upsert({
                  tenant_id: stateData.tenant_id,
                  connected_by: stateData.user_id,
                  google_email: googleEmail,
                  access_token: tokens.access_token,
                  refresh_token: tokens.refresh_token || null,
                  token_expires_at: expiresAt,
                  calendar_id: 'primary',
                  status: 'connected',
                  updated_at: new Date().toISOString(),
                }, { onConflict: 'tenant_id' });

              if (upsertErr) {
                console.error('Database upsert error:', upsertErr);
                throw new Error(upsertErr.message);
              }

              setStatus('success');
              setMessage(`Google Calendar connected (${googleEmail})! Closing window...`);

              if (window.opener) {
                window.opener.postMessage({ type: 'google-calendar-oauth', success: true }, '*');
              }
              setTimeout(() => window.close(), 1500);
            } catch (err: any) {
              setStatus('error');
              setMessage(err.message || 'Failed to complete Google Calendar connection.');
            }
          })();
          return;
        }

        // Check if this is a social OAuth callback
        if (stateData.provider && ['facebook', 'instagram', 'linkedin', 'twitter', 'youtube'].includes(stateData.provider)) {
          setMessage(`Connecting ${stateData.provider}...`);

          if (window.opener) {
            window.opener.postMessage({
              type: 'social_oauth_callback',
              code,
              provider: stateData.provider,
              account_id: stateData.account_id,
              state: stateData,
            }, window.location.origin);
            setStatus('success');
            setMessage('Account connected! This window will close.');
            setTimeout(() => window.close(), 2000);
          } else {
            sessionStorage.setItem('social_oauth_callback', JSON.stringify({
              code,
              provider: stateData.provider,
              account_id: stateData.account_id,
              state: stateData,
            }));
            setStatus('success');
            setMessage('Account connected! Redirecting...');
            setTimeout(() => { window.location.href = '/marketing/digital'; }, 1000);
          }
          return;
        }

        // Email OAuth flow (existing)
        if (window.opener) {
          window.opener.postMessage({
            type: 'oauth_callback',
            code,
            provider: stateData.provider,
            state: stateData,
          }, window.location.origin);
          setStatus('success');
          setMessage('Connected! This window will close.');
          setTimeout(() => window.close(), 2000);
        } else {
          sessionStorage.setItem('oauth_callback', JSON.stringify({ code, provider: stateData.provider, state: stateData }));
          setStatus('success');
          setTimeout(() => { window.location.href = '/settings'; }, 1000);
        }
      } catch {
        setStatus('error');
        setMessage('Invalid callback data.');
      }
    } else {
      setStatus('error');
      setMessage('Missing required parameters.');
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4 p-8">
        {status === 'processing' && (
          <>
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <h2 className="text-xl font-semibold text-foreground">{message}</h2>
            <p className="text-muted-foreground">Please wait while we complete the authentication.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
            <h2 className="text-xl font-semibold text-foreground">Connected!</h2>
            <p className="text-muted-foreground">{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h2 className="text-xl font-semibold text-foreground">Connection Failed</h2>
            <p className="text-muted-foreground">{message}</p>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthCallback;
