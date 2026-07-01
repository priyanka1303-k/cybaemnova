import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Wand2, Target, DollarSign, Users, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const AiCampaignGeneratorPanel: React.FC = () => {
  const { toast } = useToast();
  const [goal, setGoal] = useState('leads');
  const [prod, setProd] = useState('');
  const [audience, setAudience] = useState('');
  const [budget, setBudget] = useState('50000');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [copied, setCopied] = useState<string|null>(null);

  const generate = () => {
    if (!prod) { toast({ title:'Describe your product', variant:'destructive' }); return; }
    setLoading(true);
    setTimeout(() => {
      setResult({
        name: `AI · ${prod.slice(0,30)} · ${goal}`,
        channels: goal==='awareness' ? ['Meta','LinkedIn','YouTube'] : ['Google Ads','Meta','LinkedIn'],
        budgetSplit: [
          { ch:'Google Ads', pct:45, amt: Math.round(Number(budget)*0.45) },
          { ch:'Meta', pct:35, amt: Math.round(Number(budget)*0.35) },
          { ch:'LinkedIn', pct:20, amt: Math.round(Number(budget)*0.20) },
        ],
        headlines: [
          `Transform your business with ${prod}`,
          `The #1 ${prod} trusted by growing teams`,
          `Save 40% time with AI-powered ${prod}`,
        ],
        descriptions: [
          `Get started in minutes. Purpose-built for ${audience||'modern teams'}. Free trial, no credit card.`,
          `Join 5,000+ companies using our platform. Enterprise-grade security. 24/7 support.`,
        ],
        keywords: ['best '+prod.toLowerCase(), prod.toLowerCase()+' software', prod.toLowerCase()+' pricing', prod.toLowerCase()+' demo'],
        audiences: [audience||'Business decision makers', 'Website visitors 30d', 'Lookalike – customers 1%'],
        expected: { impressions: 480000, clicks: 12800, leads: 640, cpl: Math.round(Number(budget)/640) },
      });
      setLoading(false);
      toast({ title:'Campaign generated' });
    }, 1200);
  };

  const copy = (k:string, txt:string) => { navigator.clipboard.writeText(txt); setCopied(k); setTimeout(()=>setCopied(null), 1200); };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="rounded-xl shadow-sm lg:col-span-1">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Wand2 className="h-4 w-4 text-primary"/>Campaign Brief</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div><Label>Goal</Label>
            <Select value={goal} onValueChange={setGoal}>
              <SelectTrigger><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="leads">Generate Leads</SelectItem>
                <SelectItem value="sales">Drive Sales</SelectItem>
                <SelectItem value="awareness">Brand Awareness</SelectItem>
                <SelectItem value="traffic">Website Traffic</SelectItem>
                <SelectItem value="app">App Installs</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Product / Service</Label><Input placeholder="e.g. CRM Platform" value={prod} onChange={e=>setProd(e.target.value)}/></div>
          <div><Label>Target Audience</Label><Textarea rows={3} placeholder="e.g. SMB founders in India, 25-45" value={audience} onChange={e=>setAudience(e.target.value)}/></div>
          <div><Label>Monthly Budget (₹)</Label><Input type="number" value={budget} onChange={e=>setBudget(e.target.value)}/></div>
          <Button className="w-full" onClick={generate} disabled={loading}>
            {loading ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin mr-2"/>Generating…</> : <><Sparkles className="h-4 w-4 mr-1"/>Generate Campaign</>}
          </Button>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-4">
        {!result ? (
          <Card className="rounded-xl shadow-sm h-full min-h-[400px] grid place-items-center">
            <div className="text-center p-8">
              <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 text-primary grid place-items-center mb-3"><Sparkles className="h-8 w-8"/></div>
              <p className="font-semibold">AI Campaign Generator</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">Describe your goal, product, and budget. Nova will design a complete multi-channel campaign with copy, keywords, audiences, and forecasted results.</p>
            </div>
          </Card>
        ) : (
          <>
            <Card className="rounded-xl shadow-sm">
              <CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle className="text-base">{result.name}</CardTitle><Button size="sm">Launch Campaign</Button></CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { l:'Est. Impressions', v: result.expected.impressions.toLocaleString(), i:Users, tone:'text-blue-600 bg-blue-50' },
                  { l:'Est. Clicks', v: result.expected.clicks.toLocaleString(), i:Target, tone:'text-emerald-600 bg-emerald-50' },
                  { l:'Est. Leads', v: result.expected.leads, i:Sparkles, tone:'text-violet-600 bg-violet-50' },
                  { l:'Avg. CPL', v:`₹${result.expected.cpl}`, i:DollarSign, tone:'text-amber-600 bg-amber-50' },
                ].map(k => (
                  <div key={k.l} className="flex items-center gap-2">
                    <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><k.i className="h-5 w-5"/></div>
                    <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-lg font-semibold">{k.v}</p></div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="rounded-xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Budget Split</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {result.budgetSplit.map((b:any) => (
                    <div key={b.ch}>
                      <div className="flex items-center justify-between text-sm mb-1"><span className="font-medium">{b.ch}</span><span>₹{b.amt.toLocaleString()} ({b.pct}%)</span></div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary" style={{width:`${b.pct}%`}}/></div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="rounded-xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Audiences</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {result.audiences.map((a:string) => (
                    <div key={a} className="flex items-center gap-2 p-2 rounded-lg border"><Users className="h-4 w-4 text-muted-foreground"/><span className="text-sm">{a}</span></div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <Card className="rounded-xl shadow-sm">
              <CardHeader><CardTitle className="text-base">Ad Copy</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">HEADLINES</p>
                  {result.headlines.map((h:string, i:number) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg border mb-1">
                      <span className="text-sm flex-1">{h}</span>
                      <Button size="sm" variant="ghost" onClick={()=>copy('h'+i, h)}>{copied==='h'+i ? <Check className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}</Button>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">DESCRIPTIONS</p>
                  {result.descriptions.map((d:string, i:number) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg border mb-1">
                      <span className="text-sm flex-1">{d}</span>
                      <Button size="sm" variant="ghost" onClick={()=>copy('d'+i, d)}>{copied==='d'+i ? <Check className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}</Button>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">KEYWORDS</p>
                  <div className="flex flex-wrap gap-1">{result.keywords.map((k:string) => <Badge key={k} variant="secondary">{k}</Badge>)}</div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default AiCampaignGeneratorPanel;
