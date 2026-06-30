import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, CheckCircle2, AlertTriangle, Clock, Server, Trash2, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const LAST_REBUILD_KEY = 'lovable:last-rebuild-at';

const MaintenanceSection: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [dbStatus, setDbStatus] = useState<'checking' | 'healthy' | 'error'>('checking');
  const [lastRebuild, setLastRebuild] = useState<string>('Never');
  const [serverStatus, setServerStatus] = useState<any>(null);

  const formatAgo = (ts: number) => {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  useEffect(() => {
    // Read last rebuild from localStorage as the source of truth
    const stored = localStorage.getItem(LAST_REBUILD_KEY);
    if (stored) {
      const ts = Number(stored);
      if (!Number.isNaN(ts)) setLastRebuild(formatAgo(ts));
    }

    const fetchStatus = async () => {
      try {
        const response = await fetch(`/update-status.json?_=${Date.now()}`, { cache: 'no-store' });
        if (response.ok) {
          const data = await response.json();
          setServerStatus(data);
          if (data.lastUpdate) {
            setLastRebuild(formatAgo(new Date(data.lastUpdate).getTime()));
          }
        }
      } catch {
        // Endpoint is optional on hosted; ignore.
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);

    // Live DB ping
    (async () => {
      try {
        const { error } = await supabase.from('tenants').select('id').limit(1);
        setDbStatus(error ? 'error' : 'healthy');
      } catch {
        setDbStatus('error');
      }
    })();

    return () => clearInterval(interval);
  }, []);

  const handleRebuild = async () => {
    setIsRebuilding(true);
    try {
      // 1) Invalidate query cache
      queryClient.clear();

      // 2) Unregister service workers (PWA can serve stale assets on hosted)
      if ('serviceWorker' in navigator) {
        try {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
        } catch {}
      }

      // 3) Purge browser caches (Cache Storage)
      if ('caches' in window) {
        try {
          const names = await caches.keys();
          await Promise.all(names.map((n) => caches.delete(n)));
        } catch {}
      }

      const now = Date.now().toString();
      localStorage.setItem(LAST_REBUILD_KEY, now);
      setLastRebuild('Just now');

      toast({ title: 'Pulling latest version…', description: 'Reloading the app with fresh assets.' });

      // 4) Hard reload with cache-bust query so hosted CDN serves a fresh index.html
      setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.set('_v', Date.now().toString());
        window.location.replace(url.toString());
      }, 600);
    } catch (e: any) {
      toast({ title: 'Refresh failed', description: e.message ?? 'Unknown error', variant: 'destructive' });
      setIsRebuilding(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    try {
      // Clear React Query cache
      queryClient.clear();
      // Clear non-auth localStorage keys
      Object.keys(localStorage).forEach((key) => {
        if (!key.startsWith('sb-') && !key.includes('auth') && key !== LAST_REBUILD_KEY) {
          localStorage.removeItem(key);
        }
      });
      // Clear sessionStorage
      sessionStorage.clear();
      // Clear browser caches (Service Worker / PWA)
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
      toast({ title: 'Cache cleared', description: 'All cached data has been purged. Reloading…' });
      setTimeout(() => window.location.reload(), 800);
    } catch (e: any) {
      toast({ title: 'Clear failed', description: e.message ?? 'Unknown error', variant: 'destructive' });
      setIsClearingCache(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Maintenance</h2>
        <p className="text-sm text-muted-foreground">System health, rebuild & cache management</p>
      </div>

      {/* System Status */}
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Server className="h-4 w-4" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
              <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
              <div>
                <p className="text-sm font-medium">Application</p>
                <p className="text-xs text-muted-foreground">Running</p>
              </div>
              <Badge variant="outline" className="ml-auto text-success border-success/40 text-[10px]">Healthy</Badge>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
              {dbStatus === 'error' ? (
                <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
              ) : (
                <CheckCircle2 className={`h-5 w-5 shrink-0 ${dbStatus === 'checking' ? 'text-muted-foreground animate-pulse' : 'text-success'}`} />
              )}
              <div>
                <p className="text-sm font-medium">Database</p>
                <p className="text-xs text-muted-foreground">
                  {dbStatus === 'checking' ? 'Checking…' : dbStatus === 'error' ? 'Disconnected' : 'Connected'}
                </p>
              </div>
              <Badge
                variant="outline"
                className={`ml-auto text-[10px] ${dbStatus === 'error' ? 'text-destructive border-destructive/40' : 'text-success border-success/40'}`}
              >
                {dbStatus === 'error' ? 'Error' : 'Healthy'}
              </Badge>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
              <Clock className="h-5 w-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium">Last Refresh</p>
                <p className="text-xs text-muted-foreground">{lastRebuild}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Build & Deploy */}
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Build & Deploy
          </CardTitle>
          <p className="text-xs text-muted-foreground">Pull latest changes and trigger a fresh rebuild of the application</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-primary/20 bg-primary/5">
            <AlertTriangle className="h-4 w-4 text-primary" />
            <AlertDescription className="text-xs text-foreground/80">
              This invalidates all cached queries and refetches fresh data from the backend. Brief loading states may appear across the app.
            </AlertDescription>
          </Alert>

          {serverStatus?.status === 'error' && (
            <Alert variant="destructive" className="py-2">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Automatic update failed: {serverStatus.error}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
            <div>
              <p className="text-sm font-medium">Auto-Update Status</p>
              <p className="text-xs text-muted-foreground">
                {serverStatus?.status === 'success' ? 'Fully synchronized' : serverStatus?.status === 'updating' ? 'Updating now...' : 'Idle'}
              </p>
            </div>
            <Badge variant="outline" className={`text-[10px] ${serverStatus?.status === 'error' ? 'text-destructive border-destructive/40' : 'text-success border-success/40'}`}>
              {serverStatus?.status?.toUpperCase() || 'IDLE'}
            </Badge>
          </div>
          <Button
            onClick={handleRebuild}
            disabled={isRebuilding}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRebuilding ? 'animate-spin' : ''}`} />
            {isRebuilding ? 'Pulling data…' : 'Pull Latest Data Now'}
          </Button>
        </CardContent>
      </Card>

      {/* Cache Management */}
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Trash2 className="h-4 w-4" />
            Cache Management
          </CardTitle>
          <p className="text-xs text-muted-foreground">Clear cached data to resolve stale content issues</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border">
            <div>
              <p className="text-sm font-medium">Application Cache</p>
              <p className="text-xs text-muted-foreground">Query cache, static assets & session data</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearCache}
              disabled={isClearingCache}
              className="gap-2"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${isClearingCache ? 'animate-spin' : ''}`} />
              {isClearingCache ? 'Clearing…' : 'Clear Cache'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MaintenanceSection;
