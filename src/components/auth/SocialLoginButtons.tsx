import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { lovable } from '@/integrations/lovable/index';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface SocialLoginButtonsProps {
  disabled?: boolean;
}

interface ProviderConfig {
  provider: string;
  is_enabled: boolean;
  display_name: string;
  display_order: number;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 mr-2" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const AppleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 mr-2 fill-current" aria-hidden="true">
    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
  </svg>
);

const providerIcons: Record<string, React.FC> = {
  google: GoogleIcon,
  apple: AppleIcon,
};

const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({ disabled = false }) => {
  const { toast } = useToast();
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);

  useEffect(() => {
    const fetchProviders = async () => {
      const { data } = await (supabase as any)
        .from('social_provider_settings')
        .select('provider, is_enabled, display_name, display_order')
        .eq('is_enabled', true)
        .order('display_order');
      
      if (data) {
        setProviders(data);
      }
      setLoadingProviders(false);
    };
    fetchProviders();
  }, []);

  const handleSocialLogin = async (provider: 'google' | 'apple') => {
    setLoadingProvider(provider);
    try {
      const { error } = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });

      if (error) {
        // Log failure
        await (supabase as any).from('oauth_login_audit').insert({
          provider,
          event_type: 'login_failure',
          error_message: error.message,
        });

        toast({
          title: 'Login Failed',
          description: error.message || `Failed to sign in with ${provider}`,
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Login Failed',
        description: 'An unexpected error occurred. Please try again or use email/password login.',
        variant: 'destructive',
      });
    } finally {
      setLoadingProvider(null);
    }
  };

  if (loadingProviders || providers.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
        </div>
      </div>

      {providers.map((p) => {
        const Icon = providerIcons[p.provider];
        return (
          <Button
            key={p.provider}
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => handleSocialLogin(p.provider as 'google' | 'apple')}
            disabled={disabled || loadingProvider !== null}
          >
            {loadingProvider === p.provider ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : Icon ? (
              <Icon />
            ) : null}
            Continue with {p.display_name || p.provider}
          </Button>
        );
      })}
    </div>
  );
};

export default SocialLoginButtons;
