import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, CheckCircle2, AlertTriangle, Clock, Server, Trash2, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const MaintenanceSection: React.FC = () => {
  const { toast } = useToast();
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);

  const handleRebuild = async () => {
    setIsRebuilding(true);
    // Simulate rebuild
    setTimeout(() => {
      setIsRebuilding(false);
      toast({ title: 'Rebuild complete', description: 'Latest changes have been pulled and rebuilt successfully.' });
    }, 3000);
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    setTimeout(() => {
      setIsClearingCache(false);
      toast({ title: 'Cache cleared', description: 'All cached data has been purged.' });
    }, 1500);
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
              <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
              <div>
                <p className="text-sm font-medium">Application</p>
                <p className="text-xs text-muted-foreground">Running</p>
              </div>
              <Badge variant="outline" className="ml-auto text-green-600 border-green-300 text-[10px]">Healthy</Badge>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
              <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
              <div>
                <p className="text-sm font-medium">Database</p>
                <p className="text-xs text-muted-foreground">Connected</p>
              </div>
              <Badge variant="outline" className="ml-auto text-green-600 border-green-300 text-[10px]">Healthy</Badge>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
              <Clock className="h-5 w-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium">Last Rebuild</p>
                <p className="text-xs text-muted-foreground">Just now</p>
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
          <Alert className="border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/30">
            <AlertTriangle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-xs text-blue-700 dark:text-blue-300">
              This will pull the latest code, run migrations if any, and rebuild the app. Active users may experience a brief interruption.
            </AlertDescription>
          </Alert>
          <Button
            onClick={handleRebuild}
            disabled={isRebuilding}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRebuilding ? 'animate-spin' : ''}`} />
            {isRebuilding ? 'Rebuilding…' : 'Pull Latest & Rebuild Now'}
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
