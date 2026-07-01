import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, ArrowLeft, Search, LayoutGrid, ShoppingCart, Zap, Video, Rocket, Smartphone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AdPlatform, platformLabel } from './types';
import { cn } from '@/lib/utils';

const CAMPAIGN_TYPES = [
  { id: 'search', label: 'Search', icon: Search, description: 'Text ads on search results' },
  { id: 'display', label: 'Display', icon: LayoutGrid, description: 'Banner ads across the web' },
  { id: 'shopping', label: 'Shopping', icon: ShoppingCart, description: 'Product listing ads' },
  { id: 'performance_max', label: 'Performance Max', icon: Zap, description: 'AI-driven all channels' },
  { id: 'video', label: 'Video', icon: Video, description: 'YouTube and video partners' },
  { id: 'demand_gen', label: 'Demand Gen', icon: Rocket, description: 'Discovery-style creative' },
  { id: 'app', label: 'App', icon: Smartphone, description: 'Promote mobile app installs' },
];

const STEPS = [
  '1. Type', '2. Details', '3. Budget', '4. Audience',
  '5. Keywords', '6. Ads', '7. Landing', '8. Review',
];

const AdsCampaignWizardStub: React.FC<{ platform: AdPlatform }> = ({ platform }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const [step, setStep] = useState(0);
  const [type, setType] = useState<string>('search');
  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');
  const [dailyBudget, setDailyBudget] = useState<string>('');
  const [monthlyBudget, setMonthlyBudget] = useState<string>('');
  const [biddingStrategy, setBiddingStrategy] = useState<string>('max_conversions');
  const [landingUrl, setLandingUrl] = useState('');

  const create = useMutation({
    mutationFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Not signed in');
      const { data, error } = await supabase
        .from('ad_campaigns')
        .insert({
          tenant_id: tenant?.id,
          platform,
          name,
          campaign_type: type as any,
          objective,
          bidding_strategy: biddingStrategy,
          daily_budget: dailyBudget ? Number(dailyBudget) : null,
          monthly_budget: monthlyBudget ? Number(monthlyBudget) : null,
          landing_page_url: landingUrl || null,
          status: 'draft',
          created_by: user.user.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ad_campaigns'] });
      toast.success('Campaign created as draft');
      navigate(`/marketing/ads/${platform}/campaigns/${data.id}`);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/marketing/ads/${platform}/campaigns`)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-xl font-semibold">Create {platformLabel(platform)} Campaign</h1>
          <p className="text-xs text-muted-foreground">8-step guided wizard · Nova AI assists at every step</p>
        </div>
      </div>

      {/* Stepper */}
      <Card className="p-3 rounded-xl">
        <div className="flex flex-wrap gap-1">
          {STEPS.map((s, i) => (
            <button
              key={s}
              onClick={() => setStep(i)}
              className={cn(
                'flex-1 min-w-[100px] px-3 py-2 text-[11px] font-medium rounded-md text-center transition-colors',
                i === step ? 'bg-primary text-primary-foreground' :
                i < step ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-6 rounded-xl min-h-[400px]">
        {step === 0 && (
          <div>
            <h2 className="text-base font-semibold mb-1">Choose campaign type</h2>
            <p className="text-sm text-muted-foreground mb-5">What kind of results do you want to drive?</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CAMPAIGN_TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setType(t.id)}
                  className={cn(
                    'p-4 rounded-xl border text-left transition-all hover:border-primary hover:shadow-sm',
                    type === t.id ? 'border-primary bg-primary/5' : 'border-border',
                  )}
                >
                  <t.icon className="w-5 h-5 mb-2 text-primary" />
                  <h3 className="text-sm font-semibold">{t.label}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{t.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 max-w-2xl">
            <h2 className="text-base font-semibold">Campaign details</h2>
            <div>
              <Label>Campaign name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Q1 Lead Generation" />
            </div>
            <div>
              <Label>Objective</Label>
              <Textarea value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Generate qualified leads for our enterprise product..." rows={3} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 max-w-2xl">
            <h2 className="text-base font-semibold">Budget & bidding</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Daily budget (USD)</Label>
                <Input type="number" value={dailyBudget} onChange={(e) => setDailyBudget(e.target.value)} placeholder="100" />
              </div>
              <div>
                <Label>Monthly budget (USD)</Label>
                <Input type="number" value={monthlyBudget} onChange={(e) => setMonthlyBudget(e.target.value)} placeholder="3000" />
              </div>
            </div>
            <div>
              <Label>Bidding strategy</Label>
              <Select value={biddingStrategy} onValueChange={setBiddingStrategy}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="max_conversions">Maximize conversions</SelectItem>
                  <SelectItem value="max_conversion_value">Maximize conversion value</SelectItem>
                  <SelectItem value="target_cpa">Target CPA</SelectItem>
                  <SelectItem value="target_roas">Target ROAS</SelectItem>
                  <SelectItem value="manual_cpc">Manual CPC</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4 max-w-2xl">
            <h2 className="text-base font-semibold">Landing page & tracking</h2>
            <div>
              <Label>Landing page URL</Label>
              <Input value={landingUrl} onChange={(e) => setLandingUrl(e.target.value)} placeholder="https://example.com/landing" />
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold">Review & publish</h2>
            <Card className="p-4 bg-gradient-to-br from-primary/5 to-transparent">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold">Nova AI Campaign Score</h3>
              </div>
              <p className="text-3xl font-semibold">72<span className="text-sm text-muted-foreground">/100</span></p>
              <p className="text-xs text-muted-foreground mt-2">Preliminary estimate. Full scoring engine ships in Phase 5.</p>
            </Card>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg border"><span className="text-muted-foreground">Type</span><p className="font-medium capitalize">{type.replace(/_/g, ' ')}</p></div>
              <div className="p-3 rounded-lg border"><span className="text-muted-foreground">Name</span><p className="font-medium">{name || '—'}</p></div>
              <div className="p-3 rounded-lg border"><span className="text-muted-foreground">Daily budget</span><p className="font-medium">${dailyBudget || '—'}</p></div>
              <div className="p-3 rounded-lg border"><span className="text-muted-foreground">Monthly budget</span><p className="font-medium">${monthlyBudget || '—'}</p></div>
            </div>
          </div>
        )}

        {(step === 3 || step === 4 || step === 5) && (
          <div className="py-16 text-center">
            <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">{STEPS[step]}</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
              This step's full builder (targeting, keyword planner, ad composer) arrives in Phase 4. You can save as draft now and configure later.
            </p>
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={back} disabled={step === 0}>Back</Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={next} disabled={step === 1 && !name}>Continue</Button>
        ) : (
          <Button onClick={() => create.mutate()} disabled={!name || create.isPending}>
            {create.isPending ? 'Publishing...' : 'Publish Campaign'}
          </Button>
        )}
      </div>
    </div>
  );
};

export default AdsCampaignWizardStub;
