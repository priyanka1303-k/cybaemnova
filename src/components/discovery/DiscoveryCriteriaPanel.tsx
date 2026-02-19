import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Loader2, Save, Globe2, MapPin, Briefcase, Users, Zap, Lock,
  TrendingUp, AlertTriangle, Info,
} from 'lucide-react';
import { MultiSelectDropdown } from './MultiSelectDropdown';
import { SingleSelectDropdown } from './SingleSelectDropdown';
import {
  useDiscoveryMasterData, useDiscoveryCriteria,
  PLAN_LIMITS, DiscoveryCriteria,
} from '@/hooks/useDiscoveryMasterData';
import { useTenant } from '@/contexts/TenantContext';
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

export const DiscoveryCriteriaPanel: React.FC = () => {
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
  });

  useEffect(() => {
    if (criteria) {
      setDraft({
        country_ids: criteria.country_ids || [],
        city_ids: criteria.city_ids || [],
        industry_ids: criteria.industry_ids || [],
        employee_range_id: criteria.employee_range_id || null,
        signal_type_ids: criteria.signal_type_ids || [],
      });
    }
  }, [criteria]);

  // Filter cities by selected countries
  const availableCities = draft.country_ids && draft.country_ids.length > 0
    ? cities.filter(c => draft.country_ids!.includes(c.country_id))
    : cities;

  // When countries change, remove cities that no longer belong to selected countries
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

  // AI coverage estimate (heuristic)
  const estimateCoverage = () => {
    const countryFactor = (draft.country_ids?.length || 0) * 800;
    const cityFactor = (draft.city_ids?.length || 0) * 150;
    const industryFactor = (draft.industry_ids?.length || 0) * 200;
    const signalFactor = (draft.signal_type_ids?.length || 0) * 0.7;
    const base = countryFactor + cityFactor + industryFactor;
    const filtered = Math.round(base * (signalFactor || 0.5));
    return filtered.toLocaleString();
  };

  const isValid = (draft.country_ids?.length || 0) > 0
    && (draft.industry_ids?.length || 0) > 0
    && !!draft.employee_range_id;

  const handleSave = () => {
    if (!isValid) return;
    saveCriteria.mutate(draft);
  };

  const countryOptions = countries.map(c => ({
    id: c.id, label: c.country_name, sublabel: c.iso_code_2, prefix: c.flag_emoji || '',
  }));

  const cityOptions = availableCities.map(c => {
    const country = countries.find(co => co.id === c.country_id);
    return {
      id: c.id, label: c.city_name,
      sublabel: c.state || country?.country_name,
      prefix: c.is_major ? '⭐' : '',
    };
  });

  const industryOptions = industries.map(i => ({
    id: i.id, label: i.industry_name, sublabel: i.industry_code, group: i.category,
  }));

  const rangeOptions = employeeRanges.map(r => ({
    id: r.id, label: r.range_label, sublabel: r.segment_type.replace('_', '-'),
  }));

  if (isLoading || criteriaLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* AI Coverage Estimate */}
      {isValid && (
        <Alert className="border-primary/30 bg-primary/5">
          <TrendingUp className="h-4 w-4 text-primary" />
          <AlertDescription className="text-sm">
            <span className="font-semibold text-primary">~{estimateCoverage()} companies</span>
            {' '}estimated to match your current criteria. Run discovery to pull the best prospects.
          </AlertDescription>
        </Alert>
      )}

      {/* Plan Limits Info */}
      <Alert className="border-muted">
        <Info className="h-4 w-4" />
        <AlertDescription className="text-xs">
          <span className="capitalize font-medium">{plan}</span> plan limits:
          {' '}{limits.countries === 999 ? 'Unlimited' : limits.countries} countries,
          {' '}{limits.cities === 999 ? 'Unlimited' : limits.cities} cities,
          {' '}{limits.industries === 999 ? 'Unlimited' : limits.industries} industries,
          {' '}{limits.signals === 999 ? 'All' : limits.signals} signals.
          {plan === 'starter' && <span className="ml-1 text-amber-600 font-medium">Upgrade to Growth for broader targeting.</span>}
        </AlertDescription>
      </Alert>

      {/* Country Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-primary" />
            Target Countries
            <Badge variant="secondary" className="ml-auto">
              {draft.country_ids?.length || 0}/{limits.countries === 999 ? '∞' : limits.countries} selected
            </Badge>
          </CardTitle>
          <CardDescription>Select countries for B2B prospect discovery. Mapped to ISO codes for API enrichment.</CardDescription>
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

      {/* City Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Target Cities
            <Badge variant="secondary" className="ml-auto">
              {draft.city_ids?.length || 0}/{limits.cities === 999 ? '∞' : limits.cities} selected
            </Badge>
          </CardTitle>
          <CardDescription>
            {(draft.country_ids?.length || 0) === 0
              ? 'Select countries first to filter available cities'
              : `Showing cities for ${draft.country_ids?.length} selected country/countries`
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MultiSelectDropdown
            options={cityOptions}
            selected={draft.city_ids || []}
            onChange={ids => setDraft(d => ({ ...d, city_ids: ids }))}
            placeholder={
              (draft.country_ids?.length || 0) === 0
                ? 'Select countries first...'
                : 'Select target cities...'
            }
            maxSelect={limits.cities}
            disabled={(draft.country_ids?.length || 0) === 0}
            showCount={true}
          />
        </CardContent>
      </Card>

      {/* Industry Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-primary" />
            Target Industries
            <Badge variant="secondary" className="ml-auto">
              {draft.industry_ids?.length || 0}/{limits.industries === 999 ? '∞' : limits.industries} selected
            </Badge>
          </CardTitle>
          <CardDescription>Standardized LinkedIn/NAICS taxonomy. Used for precise filtering in enrichment APIs.</CardDescription>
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
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Employee Range
          </CardTitle>
          <CardDescription>Mapped to Apollo / Clearbit segment filters for accurate company sizing.</CardDescription>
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
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            Intent Signal Types
            <Badge variant="secondary" className="ml-auto">
              {draft.signal_type_ids?.length || 0}/{limits.signals === 999 ? '∞' : limits.signals} active
            </Badge>
          </CardTitle>
          <CardDescription>
            Each signal adds a scoring weight to prospects. Higher weight signals boost HOT classification.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Group signals by category */}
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
              <Lock className="h-3 w-3" />
              Upgrade to Growth plan for all signal types
            </p>
          )}
        </CardContent>
      </Card>

      {/* Validation + Save */}
      <div className="sticky bottom-4 z-10">
        <Card className="border-primary/20 shadow-lg">
          <CardContent className="py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1 text-sm">
                {!isValid ? (
                  <div className="flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Select at least 1 country, 1 industry, and an employee range</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      {draft.country_ids?.length} {draft.country_ids?.length === 1 ? 'country' : 'countries'}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {draft.city_ids?.length || 0} cities
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {draft.industry_ids?.length} industries
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {draft.signal_type_ids?.length || 0} signals
                    </Badge>
                  </div>
                )}
              </div>
              <Button onClick={handleSave} disabled={!isValid || saveCriteria.isPending} className="shrink-0">
                {saveCriteria.isPending
                  ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  : <Save className="h-4 w-4 mr-2" />
                }
                Save Criteria
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
