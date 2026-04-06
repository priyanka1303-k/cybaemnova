import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

const OAuthCallback: React.FC = () => {
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');

    if (error) {
      setStatus('error');
      return;
    }

    if (code && state) {
      try {
        const stateData = JSON.parse(atob(state));
        // Send message to parent window
        if (window.opener) {
          window.opener.postMessage({
            type: 'oauth_callback',
            code,
            provider: stateData.provider,
            state: stateData,
          }, window.location.origin);
          setStatus('success');
          setTimeout(() => window.close(), 2000);
        } else {
          // If no opener (direct redirect), store in sessionStorage and redirect
          sessionStorage.setItem('oauth_callback', JSON.stringify({ code, provider: stateData.provider, state: stateData }));
          setStatus('success');
          setTimeout(() => {
            window.location.href = '/settings';
          }, 1000);
        }
      } catch {
        setStatus('error');
      }
    } else {
      setStatus('error');
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4 p-8">
        {status === 'processing' && (
          <>
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Connecting your email...</h2>
            <p className="text-muted-foreground">Please wait while we complete the authentication.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
            <h2 className="text-xl font-semibold text-foreground">Email Connected!</h2>
            <p className="text-muted-foreground">This window will close automatically.</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h2 className="text-xl font-semibold text-foreground">Connection Failed</h2>
            <p className="text-muted-foreground">Something went wrong. Please try again.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthCallback;
