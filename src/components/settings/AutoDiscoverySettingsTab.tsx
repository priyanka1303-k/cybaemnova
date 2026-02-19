import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Play, Trash2, Clock, AlertTriangle, CheckCircle, XCircle, Target, Sparkles, Building2 } from 'lucide-react';
import { useAutoDiscoveryEngine } from '@/hooks/useAutoDiscoveryEngine';
import { clearDiscoveredProspects } from '@/lib/discoveryStorage';
import { formatDistanceToNow, format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { DiscoveryCriteriaPanel } from '@/components/discovery/DiscoveryCriteriaPanel';

const AutoDiscoverySettingsTab: React.FC = () => {
  const { config, logs, isRunning, updateConfig, forceRun, toggleEnabled, refreshState } = useAutoDiscoveryEngine();
  const { toast } = useToast();

  const handleClearProspects = () => {
    clearDiscoveredProspects();
    refreshState();
    toast({ title: 'All discovered prospects cleared' });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="criteria" className="space-y-4">
        <TabsList className="bg-muted/50 border">
          <TabsTrigger value="criteria" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Discovery Criteria
          </TabsTrigger>
          <TabsTrigger value="engine" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Engine Control
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Logs
          </TabsTrigger>
        </TabsList>

        {/* STRUCTURED CRITERIA TAB */}
        <TabsContent value="criteria">
          <DiscoveryCriteriaPanel />
        </TabsContent>

        {/* ENGINE CONTROL TAB */}
        <TabsContent value="engine" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                AI Prospect Discovery Engine
              </CardTitle>
              <CardDescription>
                Uses Gemini AI to discover real B2B companies with intent signals based on your structured criteria.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Enable Auto Discovery</Label>
                  <p className="text-sm text-muted-foreground">AI runs on schedule and pushes signal-based prospects automatically</p>
                </div>
                <Switch checked={config.enabled} onCheckedChange={toggleEnabled} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Discovery Frequency</Label>
                  <Select
                    value={String(config.frequencyHours)}
                    onValueChange={(v) => updateConfig({ frequencyHours: Number(v) })}
                    disabled={!config.enabled}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Every 1 hour</SelectItem>
                      <SelectItem value="6">Every 6 hours</SelectItem>
                      <SelectItem value="12">Every 12 hours</SelectItem>
                      <SelectItem value="24">Every 24 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Daily Cap</Label>
                  <Input
                    type="number" min={5} max={200}
                    value={config.dailyCap}
                    onChange={(e) => updateConfig({ dailyCap: Number(e.target.value) || 50 })}
                    disabled={!config.enabled}
                  />
                  <p className="text-xs text-muted-foreground">Today: {config.totalDiscoveredToday}/{config.dailyCap}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button onClick={forceRun} disabled={isRunning || !config.enabled}>
                  <Play className="w-4 h-4 mr-2" />
                  {isRunning ? 'AI Running...' : 'Run Discovery Now'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleClearProspects}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All Discovered
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Engine Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold">
                    {config.enabled
                      ? <Badge variant="outline" className="bg-primary/10 text-primary">Active</Badge>
                      : <Badge variant="outline" className="bg-muted">Paused</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Status</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold">{config.totalDiscoveredToday}</p>
                  <p className="text-xs text-muted-foreground mt-1">Discovered Today</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-sm font-medium">
                    {config.lastRunAt ? formatDistanceToNow(new Date(config.lastRunAt), { addSuffix: true }) : 'Never'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Last Run</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-sm font-medium">
                    {config.nextRunAt ? formatDistanceToNow(new Date(config.nextRunAt), { addSuffix: true }) : 'N/A'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Next Run</p>
                </div>
              </div>
              {config.lastError && (
                <div className="mt-4 p-3 bg-destructive/10 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-destructive" />
                  <span className="text-sm text-destructive">{config.lastError}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* LOGS TAB */}
        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Discovery Logs
              </CardTitle>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No discovery runs yet. Configure criteria and run the engine.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Found</TableHead>
                      <TableHead>Duplicates</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.slice(0, 20).map((log, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs">{format(new Date(log.timestamp), 'MMM dd, HH:mm')}</TableCell>
                        <TableCell>{log.prospectsFound}</TableCell>
                        <TableCell>{log.duplicatesSkipped}</TableCell>
                        <TableCell>
                          {log.status === 'success'
                            ? <CheckCircle className="w-4 h-4 text-primary" />
                            : <XCircle className="w-4 h-4 text-destructive" />}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AutoDiscoverySettingsTab;
