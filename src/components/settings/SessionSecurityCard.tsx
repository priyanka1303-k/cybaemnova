import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, Shield, Clock, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const TIMEOUT_OPTIONS = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: '120', label: '2 hours' },
  { value: '480', label: '8 hours' },
];

const SessionSecurityCard: React.FC = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [inactivityTimeout, setInactivityTimeout] = useState('480');
  const [autoLogoutEnabled, setAutoLogoutEnabled] = useState(true);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActiveUpdateRef = useRef<number>(0);
  const [showWarning, setShowWarning] = useState(false);

  // Update last_active in backend (throttled to once per 5 min)
  const updateLastActive = React.useCallback(async () => {
    if (!user) return;
    const now = Date.now();
    if (now - lastActiveUpdateRef.current < 5 * 60 * 1000) return;
    lastActiveUpdateRef.current = now;
    try {
      await supabase.rpc('update_last_active');
    } catch (e) {
      // silent - non-critical
    }
  }, [user]);

  // Auto-logout on inactivity
  useEffect(() => {
    if (!autoLogoutEnabled || !user) return;

    const timeoutMs = parseInt(inactivityTimeout) * 60 * 1000;
    const warningMs = Math.max(timeoutMs - 60000, 0); // 1 minute warning

    const resetTimer = () => {
      setShowWarning(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningRef.current) clearTimeout(warningRef.current);

      updateLastActive();

      warningRef.current = setTimeout(() => {
        setShowWarning(true);
      }, warningMs);

      timeoutRef.current = setTimeout(async () => {
        toast({ title: 'Session expired', description: 'You were logged out due to inactivity.' });
        await signOut();
      }, timeoutMs);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'mousemove'];
    events.forEach(e => window.addEventListener(e, resetTimer));
    resetTimer();

    return () => {
      events.forEach(e => window.removeEventListener(e, resetTimer));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningRef.current) clearTimeout(warningRef.current);
    };
  }, [autoLogoutEnabled, inactivityTimeout, user, updateLastActive]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" /> Session Security
        </CardTitle>
        <CardDescription>Manage session timeout and security preferences</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {showWarning && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Your session will expire in 1 minute due to inactivity. Move your mouse or press a key to stay logged in.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Auto-logout on inactivity</Label>
            <p className="text-xs text-muted-foreground">Automatically sign out after period of inactivity</p>
          </div>
          <Switch checked={autoLogoutEnabled} onCheckedChange={setAutoLogoutEnabled} />
        </div>

        {autoLogoutEnabled && (
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="h-4 w-4" /> Inactivity timeout
            </Label>
            <Select value={inactivityTimeout} onValueChange={setInactivityTimeout}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEOUT_OPTIONS.map(o => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="pt-2 flex items-center gap-3 text-sm">
          <Badge variant="outline" className="gap-1">
            <Lock className="h-3 w-3" /> Secure Session
          </Badge>
          <span className="text-muted-foreground">Sessions persist in encrypted local storage</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default SessionSecurityCard;
