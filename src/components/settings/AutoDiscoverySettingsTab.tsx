import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Zap, Play, Trash2, Clock, AlertTriangle, CheckCircle, XCircle, Target, Sparkles, Building2 } from 'lucide-react';
import { useAutoDiscoveryEngine } from '@/hooks/useAutoDiscoveryEngine';
import { clearDiscoveredProspects } from '@/lib/discoveryStorage';
import { formatDistanceToNow, format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';

const SIGNAL_OPTIONS = [
  'Cloud/DevOps hiring',
  'Cybersecurity roles',
  'IT Manager hiring',
  'Funding announcements',
  'Tech stack migration',
  'Office expansion',
  'Headcount growth',
  'New CTO/VP Engineering',
];

const AutoDiscoverySettingsTab: React.FC = () => {
  const { config, logs, isRunning, updateConfig, forceRun, toggleEnabled, refreshState } = useAutoDiscoveryEngine();
  const { toast } = useToast();
  const [localCriteria, setLocalCriteria] = useState(config.criteria || {
    targetIndustry: 'IT Services, FinTech, Healthcare, E-Commerce',
    targetCountry: 'India',
    targetCity: 'Mumbai, Bangalore, Delhi, Hyderabad, Pune',
    employeeRange: '50-500',
    signalTypes: ['Cloud/DevOps hiring', 'Cybersecurity roles', 'IT Manager hiring', 'Funding announcements'],
  });

  const handleClearProspects = () => {
    clearDiscoveredProspects();
    refreshState();
    toast({ title: 'All discovered prospects cleared' });
  };

  const handleSaveCriteria = () => {
    updateConfig({ criteria: localCriteria });
    toast({ title: '✅ Criteria saved', description: 'Next discovery run will use updated targeting.' });
  };

  const toggleSignal = (signal: string) => {
    setLocalCriteria(prev => ({
      ...prev,
      signalTypes: prev.signalTypes.includes(signal)
        ? prev.signalTypes.filter(s => s !== signal)
        : [...prev.signalTypes, signal],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Engine Control */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Prospect Discovery Engine
          </CardTitle>
          <CardDescription>
            Uses Gemini AI to discover real B2B companies with intent signals. No dummy data — every prospect is contextually generated based on your targeting criteria.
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
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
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
                type="number"
                min={5}
                max={200}
                value={config.dailyCap}
                onChange={(e) => updateConfig({ dailyCap: Number(e.target.value) || 50 })}
                disabled={!config.enabled}
              />
              <p className="text-xs text-muted-foreground">
                Today: {config.totalDiscoveredToday}/{config.dailyCap}
              </p>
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

      {/* Target Criteria */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="w-4 h-4 text-primary" />
            Discovery Target Criteria
          </CardTitle>
          <CardDescription>Configure what the AI looks for. More specific criteria = higher quality prospects.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Target Industries</Label>
              <Textarea
                placeholder="e.g. IT Services, FinTech, Healthcare"
                value={localCriteria.targetIndustry}
                onChange={e => setLocalCriteria(prev => ({ ...prev, targetIndustry: e.target.value }))}
                rows={2}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">Comma-separated list of industries</p>
            </div>
            <div className="space-y-2">
              <Label>Target Country</Label>
              <Input
                placeholder="e.g. India"
                value={localCriteria.targetCountry}
                onChange={e => setLocalCriteria(prev => ({ ...prev, targetCountry: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Target Cities</Label>
              <Input
                placeholder="e.g. Mumbai, Bangalore, Delhi"
                value={localCriteria.targetCity}
                onChange={e => setLocalCriteria(prev => ({ ...prev, targetCity: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Employee Range</Label>
              <Select
                value={localCriteria.employeeRange}
                onValueChange={v => setLocalCriteria(prev => ({ ...prev, employeeRange: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10-50">10–50 employees</SelectItem>
                  <SelectItem value="50-200">50–200 employees</SelectItem>
                  <SelectItem value="200-500">200–500 employees</SelectItem>
                  <SelectItem value="500-1000">500–1000 employees</SelectItem>
                  <SelectItem value="50-500">50–500 employees (Mid-market)</SelectItem>
                  <SelectItem value="100-5000">100–5000 employees (All sizes)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Intent Signal Types to Detect</Label>
            <div className="flex flex-wrap gap-2">
              {SIGNAL_OPTIONS.map(signal => (
                <Badge
                  key={signal}
                  variant={localCriteria.signalTypes.includes(signal) ? 'default' : 'outline'}
                  className="cursor-pointer select-none"
                  onClick={() => toggleSignal(signal)}
                >
                  {signal}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Click to toggle. Selected signals are actively scored by the AI engine.</p>
          </div>

          <Button onClick={handleSaveCriteria} size="sm">
            Save Criteria
          </Button>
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
                {config.enabled ? (
                  <Badge variant="outline" className="bg-primary/10 text-primary">Active</Badge>
                ) : (
                  <Badge variant="outline" className="bg-muted">Paused</Badge>
                )}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Status</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">{config.totalDiscoveredToday}</p>
              <p className="text-xs text-muted-foreground mt-1">Discovered Today</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <p className="text-sm font-medium">
                {config.lastRunAt
                  ? formatDistanceToNow(new Date(config.lastRunAt), { addSuffix: true })
                  : 'Never'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Last Run</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <p className="text-sm font-medium">
                {config.nextRunAt
                  ? formatDistanceToNow(new Date(config.nextRunAt), { addSuffix: true })
                  : 'N/A'}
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

      {/* Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Discovery Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No discovery runs yet. Enable the engine and click "Run Discovery Now" to start.</p>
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
                    <TableCell className="text-xs">
                      {format(new Date(log.timestamp), 'MMM dd, HH:mm')}
                    </TableCell>
                    <TableCell>{log.prospectsFound}</TableCell>
                    <TableCell>{log.duplicatesSkipped}</TableCell>
                    <TableCell>
                      {log.status === 'success' ? (
                        <CheckCircle className="w-4 h-4 text-primary" />
                      ) : (
                        <XCircle className="w-4 h-4 text-destructive" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AutoDiscoverySettingsTab;
