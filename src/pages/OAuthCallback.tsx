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
