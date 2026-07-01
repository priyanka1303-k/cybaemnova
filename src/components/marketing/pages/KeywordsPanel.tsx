import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Plus, TrendingUp, TrendingDown, DollarSign, Target, Sparkles, Download, Ban } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Match = 'exact' | 'phrase' | 'broad';
type Kw = { id: string; keyword: string; match: Match; campaign: string; adGroup: string; volume: number; cpc: number; competition: 'Low'|'Med'|'High'; clicks: number; impr: number; ctr: number; conv: number; qs: number; status: 'active'|'paused'; };

const SEED: Kw[] = [
  { id:'1', keyword:'crm software india', match:'phrase', campaign:'CRM-Search', adGroup:'CRM Generic', volume:8100, cpc:42, competition:'High', clicks:412, impr:9200, ctr:4.48, conv:18, qs:8, status:'active' },
  { id:'2', keyword:'itsm platform', match:'exact', campaign:'ITSM-Brand', adGroup:'ITSM Core', volume:2400, cpc:78, competition:'Med', clicks:198, impr:3100, ctr:6.39, conv:9, qs:9, status:'active' },
  { id:'3', keyword:'sales pipeline tool', match:'broad', campaign:'CRM-Search', adGroup:'Pipeline', volume:5400, cpc:36, competition:'High', clicks:302, impr:8800, ctr:3.43, conv:11, qs:6, status:'active' },
  { id:'4', keyword:'help desk software', match:'phrase', campaign:'ITSM-Search', adGroup:'Helpdesk', volume:12000, cpc:55, competition:'High', clicks:512, impr:14200, ctr:3.60, conv:22, qs:7, status:'paused' },
  { id:'5', keyword:'lead management system', match:'phrase', campaign:'CRM-Search', adGroup:'Lead Mgmt', volume:3600, cpc:48, competition:'Med', clicks:210, impr:5100, ctr:4.11, conv:8, qs:7, status:'active' },
];

const NEG = ['free', 'download crack', 'jobs', 'salary', 'course', 'tutorial pdf'];

const IDEAS = [
  { kw:'best crm for smb', vol:2900, cpc:38, diff:52 },
  { kw:'itsm vs itil', vol:1100, cpc:22, diff:31 },
  { kw:'ai lead scoring', vol:1800, cpc:65, diff:44 },
  { kw:'marketing automation india', vol:4200, cpc:58, diff:61 },
  { kw:'ticketing tool for msp', vol:880, cpc:71, diff:38 },
];

const KeywordsPanel: React.FC = () => {
  const { toast } = useToast();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Kw[]>(SEED);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Kw>>({ match:'phrase', status:'active' });

  const filtered = useMemo(()=> rows.filter(r=> r.keyword.toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const totals = useMemo(()=>({
    clicks: rows.reduce((s,r)=>s+r.clicks,0),
    impr: rows.reduce((s,r)=>s+r.impr,0),
    conv: rows.reduce((s,r)=>s+r.conv,0),
    spend: rows.reduce((s,r)=>s+r.clicks*r.cpc,0),
  }),[rows]);

  const add = () => {
    if (!draft.keyword) { toast({ title:'Keyword required', variant:'destructive' }); return; }
    setRows(r => [{ id:String(Date.now()), keyword:draft.keyword!, match:(draft.match as Match)||'phrase', campaign:draft.campaign||'—', adGroup:draft.adGroup||'—', volume:0, cpc:0, competition:'Med', clicks:0, impr:0, ctr:0, conv:0, qs:7, status:'active' }, ...r]);
    setOpen(false); setDraft({ match:'phrase', status:'active' });
    toast({ title:'Keyword added' });
  };

  const toggle = (id:string) => setRows(r => r.map(x => x.id===id ? { ...x, status: x.status==='active'?'paused':'active' } : x));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l:'Impressions', v: totals.impr.toLocaleString(), i: TrendingUp, tone:'text-blue-600 bg-blue-50' },
          { l:'Clicks', v: totals.clicks.toLocaleString(), i: Target, tone:'text-emerald-600 bg-emerald-50' },
          { l:'Conversions', v: totals.conv, i: Sparkles, tone:'text-violet-600 bg-violet-50' },
          { l:'Est. Spend', v: `₹${totals.spend.toLocaleString()}`, i: DollarSign, tone:'text-amber-600 bg-amber-50' },
        ].map(k => (
          <Card key={k.l} className="rounded-xl shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><k.i className="h-5 w-5"/></div>
              <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-[22px] font-semibold leading-tight">{k.v}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="kw">
        <TabsList>
          <TabsTrigger value="kw">Keywords</TabsTrigger>
          <TabsTrigger value="neg">Negative Keywords</TabsTrigger>
          <TabsTrigger value="ideas">Ideas & Planner</TabsTrigger>
        </TabsList>

        <TabsContent value="kw" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
              <Input placeholder="Search keywords…" value={q} onChange={e=>setQ(e.target.value)} className="pl-9"/>
            </div>
            <Button variant="outline" size="sm"><Download className="h-4 w-4 mr-1"/>Export</Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1"/>Add Keyword</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Keyword</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Keyword</Label><Input value={draft.keyword||''} onChange={e=>setDraft({...draft, keyword:e.target.value})}/></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Match Type</Label>
                      <Select value={draft.match} onValueChange={v=>setDraft({...draft, match:v as Match})}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent><SelectItem value="exact">Exact</SelectItem><SelectItem value="phrase">Phrase</SelectItem><SelectItem value="broad">Broad</SelectItem></SelectContent>
                      </Select>
                    </div>
                    <div><Label>Campaign</Label><Input value={draft.campaign||''} onChange={e=>setDraft({...draft, campaign:e.target.value})}/></div>
                  </div>
                  <div><Label>Ad Group</Label><Input value={draft.adGroup||''} onChange={e=>setDraft({...draft, adGroup:e.target.value})}/></div>
                </div>
                <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={add}>Add</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="rounded-xl shadow-sm">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Keyword</TableHead><TableHead>Match</TableHead><TableHead>Campaign</TableHead>
                    <TableHead className="text-right">Vol</TableHead><TableHead className="text-right">CPC</TableHead>
                    <TableHead className="text-right">Clicks</TableHead><TableHead className="text-right">CTR</TableHead>
                    <TableHead className="text-right">Conv</TableHead><TableHead className="text-right">QS</TableHead>
                    <TableHead>Status</TableHead><TableHead/>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(r => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.keyword}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{r.match}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.campaign} / {r.adGroup}</TableCell>
                      <TableCell className="text-right">{r.volume.toLocaleString()}</TableCell>
                      <TableCell className="text-right">₹{r.cpc}</TableCell>
                      <TableCell className="text-right">{r.clicks}</TableCell>
                      <TableCell className="text-right">{r.ctr.toFixed(2)}%</TableCell>
                      <TableCell className="text-right">{r.conv}</TableCell>
                      <TableCell className="text-right"><Badge className={r.qs>=8?'bg-emerald-500/10 text-emerald-700':r.qs>=6?'bg-amber-500/10 text-amber-700':'bg-red-500/10 text-red-700'}>{r.qs}/10</Badge></TableCell>
                      <TableCell><Badge variant={r.status==='active'?'default':'secondary'}>{r.status}</Badge></TableCell>
                      <TableCell><Button variant="ghost" size="sm" onClick={()=>toggle(r.id)}>{r.status==='active'?'Pause':'Resume'}</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="neg">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Ban className="h-4 w-4"/>Negative Keywords</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {NEG.map(n => <Badge key={n} variant="secondary" className="text-sm py-1 px-3">−{n}</Badge>)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ideas">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary"/>AI Keyword Ideas</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow><TableHead>Suggestion</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">CPC</TableHead><TableHead className="text-right">Difficulty</TableHead><TableHead/></TableRow></TableHeader>
                <TableBody>
                  {IDEAS.map(i => (
                    <TableRow key={i.kw}>
                      <TableCell className="font-medium">{i.kw}</TableCell>
                      <TableCell className="text-right">{i.vol.toLocaleString()}</TableCell>
                      <TableCell className="text-right">₹{i.cpc}</TableCell>
                      <TableCell className="text-right"><Badge className={i.diff<40?'bg-emerald-500/10 text-emerald-700':i.diff<60?'bg-amber-500/10 text-amber-700':'bg-red-500/10 text-red-700'}>{i.diff}</Badge></TableCell>
                      <TableCell><Button size="sm" variant="outline" onClick={()=>{ setRows(r=>[{ id:String(Date.now()), keyword:i.kw, match:'phrase', campaign:'—', adGroup:'—', volume:i.vol, cpc:i.cpc, competition:'Med', clicks:0, impr:0, ctr:0, conv:0, qs:7, status:'active' }, ...r]); toast({title:`Added "${i.kw}"`}); }}>Add</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default KeywordsPanel;
