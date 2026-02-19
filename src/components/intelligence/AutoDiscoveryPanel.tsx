import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Bot, Play, Clock, CheckCircle, XCircle, AlertTriangle,
  Settings2, Target, Zap, Layers, RefreshCw, TrendingUp
} from 'lucide-react';
import { useIntelligenceDiscoveryEngine } from '@/hooks/useIntelligenceDiscoveryEngine';
import { useDiscoveryLogs } from '@/hooks/useIntelligenceProspects';
import { format, formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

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

const INDUSTRY_OPTIONS = [
  'IT Services', 'FinTech', 'Healthcare', 'E-Commerce', 'Manufacturing',
  'Logistics', 'BFSI', 'EdTech', 'Real Estate', 'Media & Entertainment',
];

const AutoDiscoveryPanel: React.FC = () => {
  const { isRunning, config, updateConfig, runDiscovery } = useIntelligenceDiscoveryEngine();
  const { logs, isLoading: logsLoading } = useDiscoveryLogs();
  const { toast } = useToast();

  const [criteria, setCriteria] = useState({
    targetIndustry: config.criteria?.targetIndustry || 'IT Services, FinTech, Healthcare',
    targetCountry: config.criteria?.targetCountry || 'India',
    targetCity: config.criteria?.targetCity || 'Mumbai, Bangalore, Delhi, Hyderabad, Pune',
    employeeRange: config.criteria?.employeeRange || '50-500',
    signalTypes: config.criteria?.signalTypes || ['Cloud/DevOps hiring', 'Cybersecurity roles'],
    count: 8,
  });

  const toggleSignal = (signal: string) => {
    setCriteria(prev => ({
      ...prev,
      signalTypes: prev.signalTypes.includes(signal)
        ? prev.signalTypes.filter(s => s !== signal)
        : [...prev.signalTypes, signal],
    }));
  };

  const handleRun = async () => {
    updateConfig({ criteria, status: 'running' });
    await runDiscovery(criteria);
  };

  const handleSaveCriteria = () => {
    updateConfig({ criteria });
    toast({ title: '✅ Criteria saved', description: 'Next discovery run will use these settings.' });
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Bot className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">AI Prospect Discovery Engine</p>
                <p className="text-sm text-muted-foreground">
                  Powered by Gemini · Saves to database · Deduplication enabled
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {config.lastRunAt && (
                <span className="text-xs text-muted-foreground">
                  Last run: {formatDistanceToNow(new Date(config.lastRunAt), { addSuffix: true })}
                </span>
              )}
              <Button
                onClick={handleRun}
                disabled={isRunning}
                className="gap-2"
              >
                {isRunning ? (
                  <><RefreshCw className="w-4 h-4 animate-spin" /> Running...</>
                ) : (
                  <><Play className="w-4 h-4" /> Run Discovery</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Targeting Criteria */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Target Criteria
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Target Industry</Label>
                  <Input
                    value={criteria.targetIndustry}
                    onChange={e => setCriteria(p => ({ ...p, targetIndustry: e.target.value }))}
                    placeholder="IT Services, FinTech, Healthcare..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Target Country</Label>
                  <Select
                    value={criteria.targetCountry}
                    onValueChange={v => setCriteria(p => ({ ...p, targetCountry: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['India', 'UAE', 'USA', 'UK', 'Singapore', 'Australia', 'Canada'].map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Target Cities</Label>
                  <Input
                    value={criteria.targetCity}
                    onChange={e => setCriteria(p => ({ ...p, targetCity: e.target.value }))}
                    placeholder="Mumbai, Bangalore, Delhi..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Employee Range</Label>
                  <Select
                    value={criteria.employeeRange}
                    onValueChange={v => setCriteria(p => ({ ...p, employeeRange: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['10-50', '50-200', '200-500', '500-1000', '1000+', '50-500'].map(r => (
                        <SelectItem key={r} value={r}>{r} employees</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Signal Types to Detect</Label>
                <div className="flex flex-wrap gap-2">
                  {SIGNAL_OPTIONS.map(signal => (
                    <button
                      key={signal}
                      onClick={() => toggleSignal(signal)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        criteria.signalTypes.includes(signal)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-muted-foreground border-border hover:border-primary/50'
                      }`}
                    >
                      {signal}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Prospects per Run</Label>
                <Select
                  value={String(criteria.count)}
                  onValueChange={v => setCriteria(p => ({ ...p, count: Number(v) }))}
                >
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[5, 8, 10, 15, 20].map(n => (
                      <SelectItem key={n} value={String(n)}>{n} prospects</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={handleRun} disabled={isRunning} className="gap-2">
                  {isRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  {isRunning ? 'Running Discovery...' : 'Run Now'}
                </Button>
                <Button variant="outline" onClick={handleSaveCriteria}>
                  <Settings2 className="w-4 h-4 mr-2" />
                  Save Criteria
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Scoring Model */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Intent Scoring Model
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'DevOps/Cloud Hiring', score: '+30', color: 'text-red-600 dark:text-red-400' },
                { label: 'Security Hiring', score: '+25', color: 'text-orange-600 dark:text-orange-400' },
                { label: 'IT Manager Hiring', score: '+20', color: 'text-orange-500 dark:text-orange-400' },
                { label: 'Funding Announcement', score: '+20', color: 'text-green-600 dark:text-green-400' },
                { label: 'AWS/Azure Usage', score: '+15', color: 'text-blue-600 dark:text-blue-400' },
                { label: 'Tech Migration', score: '+10', color: 'text-blue-500 dark:text-blue-400' },
                { label: 'Headcount Growth', score: '+10', color: 'text-purple-600 dark:text-purple-400' },
                { label: 'Office Expansion', score: '+8', color: 'text-muted-foreground' },
                { label: 'Website Change', score: '+5', color: 'text-muted-foreground' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className={`font-bold ${item.color}`}>{item.score}</span>
                </div>
              ))}
              <Separator />
              <div className="space-y-1 text-xs text-muted-foreground pt-1">
                <div className="flex justify-between"><span>🔴 HOT</span><span className="font-semibold">80–100</span></div>
                <div className="flex justify-between"><span>🟠 WARM</span><span className="font-semibold">50–79</span></div>
                <div className="flex justify-between"><span>🔵 COLD</span><span className="font-semibold">&lt;50</span></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Discovery Logs */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            Discovery Run History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {logsLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No discovery runs yet. Run your first discovery above.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Discovered</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>Duplicates</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm">
                      {format(new Date(log.created_at), 'MMM d, HH:mm')}
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-green-600 dark:text-green-400">
                        +{log.prospects_discovered}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{log.prospects_updated}</TableCell>
                    <TableCell className="text-muted-foreground">{log.duplicates_skipped}</TableCell>
                    <TableCell>
                      {log.status === 'success' ? (
                        <Badge className="bg-green-500/10 text-green-700 border-green-200 dark:text-green-400">
                          <CheckCircle className="w-3 h-3 mr-1" /> Success
                        </Badge>
                      ) : log.status === 'partial' ? (
                        <Badge className="bg-amber-500/10 text-amber-700 border-amber-200 dark:text-amber-400">
                          <AlertTriangle className="w-3 h-3 mr-1" /> Partial
                        </Badge>
                      ) : (
                        <Badge className="bg-destructive/10 text-destructive border-destructive/20">
                          <XCircle className="w-3 h-3 mr-1" /> Error
                        </Badge>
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

export default AutoDiscoveryPanel;
