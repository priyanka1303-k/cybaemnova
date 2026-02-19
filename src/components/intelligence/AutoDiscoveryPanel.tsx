import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Bot, Play, Clock, CheckCircle, XCircle, AlertTriangle,
  RefreshCw, TrendingUp, Globe2, MapPin, Briefcase, Users,
  Zap, Lock, Info, Save, Loader2,
} from 'lucide-react';
import { useIntelligenceDiscoveryEngine } from '@/hooks/useIntelligenceDiscoveryEngine';
import { useDiscoveryLogs } from '@/hooks/useIntelligenceProspects';
import {
  useDiscoveryMasterData, useDiscoveryCriteria,
  PLAN_LIMITS, type DiscoveryCriteria,
} from '@/hooks/useDiscoveryMasterData';
import { MultiSelectDropdown } from '@/components/discovery/MultiSelectDropdown';
import { SingleSelectDropdown } from '@/components/discovery/SingleSelectDropdown';
import { useTenant } from '@/contexts/TenantContext';
import { format, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

const SIGNAL_CATEGORY_COLORS: Record<string, string> = {
  hiring: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300',
  funding: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-950/50 dark:text-green-300',
  migration: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300',
  expansion: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300',
  leadership: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300',
  business: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300',
  compliance: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300',
};

const AutoDiscoveryPanel: React.FC = () => {
  const { isRunning, config, runDiscovery } = useIntelligenceDiscoveryEngine();
  const { logs, isLoading: logsLoading } = useDiscoveryLogs();

  // Master data + tenant criteria
  const { tenant, isTrial } = useTenant();
  const plan = isTrial ? 'trial' : (tenant?.plan || 'starter').toLowerCase();
  const limits = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.starter;

  const { countries, cities, industries, employeeRanges, signalTypes, isLoading } = useDiscoveryMasterData();
  const { criteria, isLoading: criteriaLoading, saveCriteria } = useDiscoveryCriteria();

  const [draft, setDraft] = useState<Partial<DiscoveryCriteria>>({
    country_ids: [],
    city_ids: [],
    industry_ids: [],
    employee_range_id: null,
    signal_type_ids: [],
    daily_cap: 20,
    frequency_hours: 24,
  });

  const [prospectsPerRun, setProspectsPerRun] = useState(8);

  // Sync from saved criteria
  useEffect(() => {
    if (criteria) {
      setDraft({
        country_ids: criteria.country_ids || [],
        city_ids: criteria.city_ids || [],
        industry_ids: criteria.industry_ids || [],
        employee_range_id: criteria.employee_range_id || null,
        signal_type_ids: criteria.signal_type_ids || [],
        daily_cap: criteria.daily_cap || 20,
        frequency_hours: criteria.frequency_hours || 24,
      });
    }
  }, [criteria]);

  // Filter cities by selected countries
  const availableCities = (draft.country_ids?.length || 0) > 0
    ? cities.filter(c => draft.country_ids!.includes(c.country_id))
    : cities;

  const handleCountryChange = (ids: string[]) => {
    const validCities = (draft.city_ids || []).filter(cId =>
      availableCities.some(c => c.id === cId && ids.includes(c.country_id))
    );
    setDraft(d => ({ ...d, country_ids: ids, city_ids: validCities }));
  };

  const toggleSignal = (id: string) => {
    const current = draft.signal_type_ids || [];
    if (current.includes(id)) {
      setDraft(d => ({ ...d, signal_type_ids: current.filter(s => s !== id) }));
    } else {
      if (current.length >= limits.signals) return;
      setDraft(d => ({ ...d, signal_type_ids: [...current, id] }));
    }
  };

  // AI coverage estimate
  const estimateCoverage = () => {
    const base = (draft.country_ids?.length || 0) * 800
      + (draft.city_ids?.length || 0) * 150
      + (draft.industry_ids?.length || 0) * 200;
    const signalFactor = (draft.signal_type_ids?.length || 0) * 0.7;
    return Math.round(base * (signalFactor || 0.5)).toLocaleString();
  };

  const isValid = (draft.country_ids?.length || 0) > 0
    && (draft.industry_ids?.length || 0) > 0
    && !!draft.employee_range_id;

  // Resolve IDs → strings for the edge function
  const buildRunCriteria = () => {
    const selectedCountries = countries.filter(c => draft.country_ids?.includes(c.id));
    const selectedCities = cities.filter(c => draft.city_ids?.includes(c.id));
    const selectedIndustries = industries.filter(i => draft.industry_ids?.includes(i.id));
    const selectedRange = employeeRanges.find(r => r.id === draft.employee_range_id);
    const selectedSignals = signalTypes.filter(s => draft.signal_type_ids?.includes(s.id));

    return {
      targetCountry: selectedCountries.map(c => c.country_name).join(', '),
      targetCity: selectedCities.map(c => c.city_name).join(', '),
      targetIndustry: selectedIndustries.map(i => i.industry_name).join(', '),
      employeeRange: selectedRange?.range_label || '',
      signalTypes: selectedSignals.map(s => s.signal_name),
      count: prospectsPerRun,
    };
  };

  const handleRun = async () => {
    if (!isValid) return;
    const resolved = buildRunCriteria();
    await runDiscovery(resolved);
  };

  const handleSave = () => {
    if (!isValid) return;
    saveCriteria.mutate(draft);
  };

  // Option mappings
  const countryOptions = countries.map(c => ({
    id: c.id, label: c.country_name, sublabel: c.iso_code_2, prefix: c.flag_emoji || '',
  }));
  const cityOptions = availableCities.map(c => {
    const country = countries.find(co => co.id === c.country_id);
    return { id: c.id, label: c.city_name, sublabel: c.state || country?.country_name, prefix: c.is_major ? '⭐' : '' };
  });
  const industryOptions = industries.map(i => ({
    id: i.id, label: i.industry_name, sublabel: i.industry_code, group: i.category,
  }));
  const rangeOptions = employeeRanges.map(r => ({
    id: r.id, label: r.range_label, sublabel: r.segment_type.replace('_', '-'),
  }));

  if (isLoading || criteriaLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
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
              <Button onClick={handleRun} disabled={isRunning || !isValid} className="gap-2">
                {isRunning
                  ? <><RefreshCw className="w-4 h-4 animate-spin" /> Running...</>
                  : <><Play className="w-4 h-4" /> Run Discovery</>}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Structured criteria */}
        <div className="lg:col-span-2 space-y-4">

          {/* Coverage estimate */}
          {isValid && (
            <Alert className="border-primary/30 bg-primary/5">
              <TrendingUp className="h-4 w-4 text-primary" />
              <AlertDescription className="text-sm">
                <span className="font-semibold text-primary">~{estimateCoverage()} companies</span>
                {' '}estimated to match your criteria. Run discovery to pull the best prospects.
              </AlertDescription>
            </Alert>
          )}

          {/* Plan limits */}
          <Alert className="border-muted">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <span className="capitalize font-medium">{plan}</span> plan limits:{' '}
              {limits.countries === 999 ? 'Unlimited' : limits.countries} countries,{' '}
              {limits.cities === 999 ? 'Unlimited' : limits.cities} cities,{' '}
              {limits.industries === 999 ? 'Unlimited' : limits.industries} industries,{' '}
              {limits.signals === 999 ? 'All' : limits.signals} signals.
              {plan === 'starter' && <span className="ml-1 text-amber-600 font-medium">Upgrade to Growth for broader targeting.</span>}
            </AlertDescription>
          </Alert>

          {/* Countries */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-primary" />
                Target Countries
                <Badge variant="secondary" className="ml-auto text-xs">
                  {draft.country_ids?.length || 0}/{limits.countries === 999 ? '∞' : limits.countries} selected
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MultiSelectDropdown
                options={countryOptions}
                selected={draft.country_ids || []}
                onChange={handleCountryChange}
                placeholder="Select target countries..."
                maxSelect={limits.countries}
                showCount={true}
              />
              {(draft.country_ids?.length || 0) >= limits.countries && limits.countries < 999 && (
                <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                  <Lock className="h-3 w-3" /> Country limit reached for your plan.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Cities */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Target Cities
                <Badge variant="secondary" className="ml-auto text-xs">
                  {draft.city_ids?.length || 0}/{limits.cities === 999 ? '∞' : limits.cities} selected
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MultiSelectDropdown
                options={cityOptions}
                selected={draft.city_ids || []}
                onChange={ids => setDraft(d => ({ ...d, city_ids: ids }))}
                placeholder={(draft.country_ids?.length || 0) === 0 ? 'Select countries first...' : 'Select target cities...'}
                maxSelect={limits.cities}
                disabled={(draft.country_ids?.length || 0) === 0}
                showCount={true}
              />
            </CardContent>
          </Card>

          {/* Industries */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" />
                Target Industries
                <Badge variant="secondary" className="ml-auto text-xs">
                  {draft.industry_ids?.length || 0}/{limits.industries === 999 ? '∞' : limits.industries} selected
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MultiSelectDropdown
                options={industryOptions}
                selected={draft.industry_ids || []}
                onChange={ids => setDraft(d => ({ ...d, industry_ids: ids }))}
                placeholder="Select target industries..."
                maxSelect={limits.industries}
                groupByField={true}
                showCount={true}
              />
            </CardContent>
          </Card>

          {/* Employee Range */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Employee Range
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SingleSelectDropdown
                options={rangeOptions}
                value={draft.employee_range_id || null}
                onChange={id => setDraft(d => ({ ...d, employee_range_id: id }))}
                placeholder="Select employee range..."
              />
            </CardContent>
          </Card>

          {/* Signal Types */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                Signal Types to Detect
                <Badge variant="secondary" className="ml-auto text-xs">
                  {draft.signal_type_ids?.length || 0}/{limits.signals === 999 ? '∞' : limits.signals} active
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {['hiring', 'funding', 'migration', 'expansion', 'leadership', 'business', 'compliance'].map(cat => {
                const catSignals = signalTypes.filter(s => s.ai_category === cat);
                if (catSignals.length === 0) return null;
                return (
                  <div key={cat}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2 capitalize">{cat}</p>
                    <div className="flex flex-wrap gap-2">
                      {catSignals.map(signal => {
                        const isSelected = (draft.signal_type_ids || []).includes(signal.id);
                        const isDisabled = !isSelected && (draft.signal_type_ids?.length || 0) >= limits.signals;
                        return (
                          <button
                            key={signal.id}
                            onClick={() => toggleSignal(signal.id)}
                            disabled={isDisabled}
                            title={signal.signal_description || signal.signal_name}
                            className={cn(
                              'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all',
                              isSelected
                                ? SIGNAL_CATEGORY_COLORS[cat] + ' shadow-sm'
                                : 'bg-background border-border text-muted-foreground hover:border-primary/50',
                              isDisabled && 'opacity-40 cursor-not-allowed',
                            )}
                          >
                            <span>{signal.icon}</span>
                            {signal.signal_name}
                            {isSelected && (
                              <span className="text-[10px] font-bold opacity-70">+{signal.weight}pts</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {limits.signals < 999 && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 pt-1">
                  <Lock className="h-3 w-3" /> Upgrade to Growth plan for all signal types
                </p>
              )}
            </CardContent>
          </Card>

          {/* Prospects per Run */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Bot className="h-4 w-4 text-primary" />
                Prospects per Run
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={String(prospectsPerRun)} onValueChange={v => setProspectsPerRun(Number(v))}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 8, 10, 15, 20].map(n => (
                    <SelectItem key={n} value={String(n)}>{n} prospects</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Action bar */}
          <Card className="border-primary/20 shadow-sm">
            <CardContent className="py-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1 text-sm">
                  {!isValid ? (
                    <div className="flex items-center gap-2 text-amber-600">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Select at least 1 country, 1 industry, and an employee range</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">{draft.country_ids?.length} countries</Badge>
                      <Badge variant="outline" className="text-xs">{draft.city_ids?.length || 0} cities</Badge>
                      <Badge variant="outline" className="text-xs">{draft.industry_ids?.length} industries</Badge>
                      <Badge variant="outline" className="text-xs">{draft.signal_type_ids?.length || 0} signals</Badge>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleRun} disabled={isRunning || !isValid} className="gap-2">
                    {isRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    {isRunning ? 'Running...' : 'Run Now'}
                  </Button>
                  <Button variant="outline" onClick={handleSave} disabled={!isValid || saveCriteria.isPending}>
                    {saveCriteria.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                    Save Criteria
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: Intent scoring model */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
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
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            Discovery Run History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {logsLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : !logs || logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No discovery runs yet. Configure criteria and run the engine.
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
