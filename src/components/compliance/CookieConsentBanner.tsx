import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Shield, Cookie, ChevronDown, ChevronUp } from 'lucide-react';
import { logDPDPAction } from '@/lib/dpdpAudit';
import { motion, AnimatePresence } from 'framer-motion';

const COOKIE_CONSENT_KEY = 'futura_it_cookie_consent';

interface CookiePrefs {
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  consentedAt: string;
}

export function getCookieConsent(): CookiePrefs | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function isAnalyticsAllowed(): boolean {
  return getCookieConsent()?.analytics ?? false;
}

const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [prefs, setPrefs] = useState({ functional: true, analytics: false, marketing: false });

  useEffect(() => {
    const existing = getCookieConsent();
    if (!existing) {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const saveConsent = (acceptAll?: boolean) => {
    const finalPrefs = acceptAll
      ? { functional: true, analytics: true, marketing: true }
      : prefs;

    const consent: CookiePrefs = {
      ...finalPrefs,
      consentedAt: new Date().toISOString(),
    };

    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
    setVisible(false);

    logDPDPAction('cookie', acceptAll ? 'accept_all' : 'custom_consent', 
      `Cookie consent: analytics=${finalPrefs.analytics}, marketing=${finalPrefs.marketing}`
    );

    // Enable/disable tracking based on consent
    if (finalPrefs.analytics && typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        analytics_storage: 'granted',
      });
    }
  };

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-0 left-0 right-0 z-[9999] p-4 pointer-events-none"
      >
        <div className="max-w-2xl mx-auto bg-card border border-border rounded-xl shadow-2xl p-5 pointer-events-auto">
          <div className="flex items-start gap-3 mb-3">
            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
              <Cookie className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground text-sm">Cookie & Privacy Settings</h3>
              <p className="text-xs text-muted-foreground mt-1">
                We use cookies to improve your experience. Under India's DPDP Act, we require your
                consent before enabling non-essential cookies.{' '}
                <a href="/cookie-policy" className="text-primary underline">Learn more</a>
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1 text-xs text-primary hover:underline mb-3"
          >
            {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showDetails ? 'Hide details' : 'Customize preferences'}
          </button>

          <AnimatePresence>
            {showDetails && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mb-3"
              >
                <div className="space-y-2 rounded-lg border p-3 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-foreground">Essential Cookies</p>
                      <p className="text-[10px] text-muted-foreground">Required for the app to work</p>
                    </div>
                    <Switch checked disabled className="opacity-50" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-foreground">Analytics Cookies</p>
                      <p className="text-[10px] text-muted-foreground">Help us improve the product</p>
                    </div>
                    <Switch checked={prefs.analytics} onCheckedChange={(v) => setPrefs({ ...prefs, analytics: v })} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-foreground">Marketing Cookies</p>
                      <p className="text-[10px] text-muted-foreground">Personalized content & ads</p>
                    </div>
                    <Switch checked={prefs.marketing} onCheckedChange={(v) => setPrefs({ ...prefs, marketing: v })} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="flex-1 text-xs h-8" onClick={() => saveConsent(false)}>
              Save Preferences
            </Button>
            <Button size="sm" className="flex-1 text-xs h-8" onClick={() => saveConsent(true)}>
              Accept All
            </Button>
          </div>

          <p className="text-[10px] text-muted-foreground text-center mt-2 flex items-center justify-center gap-1">
            <Shield className="w-3 h-3" /> DPDP Act 2023 Compliant
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CookieConsentBanner;
