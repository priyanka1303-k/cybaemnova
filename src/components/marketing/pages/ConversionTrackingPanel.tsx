import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Copy, Target, TrendingUp, MousePointer, ShoppingCart, PhoneCall, FileText, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Conv = { id:string; name:string; category:'lead'|'purchase'|'call'|'signup'|'download'; value:number; count:number; rate:number; source:string; active:boolean };
const SEED: Conv[] = [
  { id:'1', name:'Demo Request Submitted', category:'lead', value:2500, count:186, rate:4.2, source:'Website Form', active:true },
  { id:'2', name:'Quotation Downloaded', category:'download', value:800, count:412, rate:9.1, source:'Landing Page', active:true },
  { id:'3', name:'Call from Ads', category:'call', value:1500, count:94, rate:2.1, source:'Call Extension', active:true },
  { id:'4', name:'Newsletter Signup', category:'signup', value:100, count:1240, rate:15.8, source:'Footer', active:true },
  { id:'5', name:'Purchase Complete', category:'purchase', value:12000, count:38, rate:0.8, source:'Checkout', active:false },
];

const icon = { lead:Target, purchase:ShoppingCart, call:PhoneCall, signup:FileText, download:FileText } as const;
const tone = { lead:'text-blue-600 bg-blue-50', purchase:'text-emerald-600 bg-emerald-50', call:'text-amber-600 bg-amber-50', signup:'text-violet-600 bg-violet-50', download:'text-slate-600 bg-slate-50' } as const;

const PIXEL_SNIPPET = `<!-- Nova Conversion Pixel -->
<script>
  window.novaTrack=window.novaTrack||function(){(novaTrack.q=novaTrack.q||[]).push(arguments)};
  novaTrack('init','NV-XXXXXX');
  novaTrack('track','PageView');
</script>`;

const ConversionTrackingPanel: React.FC = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<Conv[]>(SEED);
  const [copied, setCopied] = useState(false);

  const toggle = (id:string) => setRows(r => r.map(x => x.id===id ? { ...x, active:!x.active } : x));
  const copy = () => { navigator.clipboard.writeText(PIXEL_SNIPPET); setCopied(true); toast({title:'Copied'}); setTimeout(()=>setCopied(false),1500); };

  const totalConv = rows.reduce((s,r)=>s+r.count,0);
  const totalVal = rows.reduce((s,r)=>s+r.count*r.value,0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l:'Active Goals', v:rows.filter(r=>r.active).length, i:Target, tone:'text-blue-600 bg-blue-50' },
          { l:'Conversions (30d)', v:totalConv.toLocaleString(), i:TrendingUp, tone:'text-emerald-600 bg-emerald-50' },
          { l:'Conv. Value', v:`₹${(totalVal/100000).toFixed(1)}L`, i:ShoppingCart, tone:'text-violet-600 bg-violet-50' },
          { l:'Avg. Conv. Rate', v:`${(rows.reduce((s,r)=>s+r.rate,0)/rows.length).toFixed(1)}%`, i:MousePointer, tone:'text-amber-600 bg-amber-50' },
        ].map(k => (
          <Card key={k.l} className="rounded-xl shadow-sm"><CardContent className="p-4 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><k.i className="h-5 w-5"/></div>
            <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-[22px] font-semibold leading-tight">{k.v}</p></div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs defaultValue="goals">
        <TabsList>
          <TabsTrigger value="goals">Conversion Goals</TabsTrigger>
          <TabsTrigger value="pixel">Pixel & Tags</TabsTrigger>
          <TabsTrigger value="attribution">Attribution</TabsTrigger>
        </TabsList>

        <TabsContent value="goals">
          <Card className="rounded-xl shadow-sm"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Goal</TableHead><TableHead>Category</TableHead><TableHead>Source</TableHead>
                <TableHead className="text-right">Value</TableHead><TableHead className="text-right">Count</TableHead>
                <TableHead className="text-right">Rate</TableHead><TableHead>Active</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {rows.map(r => { const I = icon[r.category]; return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium flex items-center gap-2"><div className={`h-8 w-8 rounded-lg grid place-items-center ${tone[r.category]}`}><I className="h-4 w-4"/></div>{r.name}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{r.category}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.source}</TableCell>
                    <TableCell className="text-right">₹{r.value.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{r.count}</TableCell>
                    <TableCell className="text-right">{r.rate}%</TableCell>
                    <TableCell><Switch checked={r.active} onCheckedChange={()=>toggle(r.id)}/></TableCell>
                  </TableRow>
                );})}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="pixel">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base">Tracking Pixel</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label className="text-xs">Pixel ID</Label><Input value="NV-XXXXXX" readOnly className="font-mono text-xs"/></div>
              <div>
                <Label className="text-xs">Install on all pages, before &lt;/head&gt;</Label>
                <pre className="mt-1 bg-slate-950 text-slate-100 rounded-lg p-3 text-xs overflow-x-auto">{PIXEL_SNIPPET}</pre>
                <Button size="sm" variant="outline" onClick={copy} className="mt-2">{copied?<Check className="h-4 w-4 mr-1"/>:<Copy className="h-4 w-4 mr-1"/>}{copied?'Copied':'Copy Snippet'}</Button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {['Google Ads','Meta Pixel','LinkedIn Insight','GA4'].map(p => (
                  <div key={p} className="p-3 rounded-lg border flex items-center justify-between">
                    <span className="text-sm font-medium">{p}</span><Badge className="bg-emerald-500/10 text-emerald-700">Connected</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attribution">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base">Attribution Model</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { name:'Last Click', desc:'100% credit to the final touch', active:true },
                { name:'First Click', desc:'100% credit to the first touch', active:false },
                { name:'Linear', desc:'Even credit across all touches', active:false },
                { name:'Time Decay', desc:'More credit to recent touches', active:false },
              ].map(m => (
                <div key={m.name} className={`p-4 rounded-lg border ${m.active?'border-primary bg-primary/5':''}`}>
                  <div className="flex items-center justify-between mb-1"><p className="font-semibold text-sm">{m.name}</p>{m.active && <Badge>Current</Badge>}</div>
                  <p className="text-xs text-muted-foreground">{m.desc}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ConversionTrackingPanel;
