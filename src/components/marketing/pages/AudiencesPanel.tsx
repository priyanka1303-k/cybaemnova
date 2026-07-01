import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Plus, Upload, RefreshCw, Layers, Globe, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Aud = { id:string; name:string; type:'custom'|'lookalike'|'remarketing'|'saved'; source:string; size:number; platforms:string[]; status:'ready'|'building' };

const SEED: Aud[] = [
  { id:'1', name:'Website Visitors (30d)', type:'remarketing', source:'Pixel', size:24500, platforms:['Google','Meta'], status:'ready' },
  { id:'2', name:'CRM: Won Deals FY25', type:'custom', source:'CRM Sync', size:842, platforms:['Google','LinkedIn'], status:'ready' },
  { id:'3', name:'Lookalike – SQL Leads 1%', type:'lookalike', source:'Meta LAL', size:1200000, platforms:['Meta'], status:'ready' },
  { id:'4', name:'Newsletter Subscribers', type:'custom', source:'Uploaded CSV', size:5620, platforms:['Google','Meta','LinkedIn'], status:'ready' },
  { id:'5', name:'Cart Abandoners 7d', type:'remarketing', source:'Pixel', size:1180, platforms:['Meta'], status:'building' },
];

const toneMap = { custom:'bg-blue-500/10 text-blue-700', lookalike:'bg-violet-500/10 text-violet-700', remarketing:'bg-amber-500/10 text-amber-700', saved:'bg-slate-500/10 text-slate-700' };

const AudiencesPanel: React.FC = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<Aud[]>(SEED);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Aud>>({ type:'custom' });

  const create = () => {
    if (!draft.name) { toast({ title:'Name required', variant:'destructive' }); return; }
    setRows(r => [{ id:String(Date.now()), name:draft.name!, type:(draft.type as Aud['type'])||'custom', source:draft.source||'Manual', size:0, platforms:['Google'], status:'building' }, ...r]);
    setOpen(false); setDraft({ type:'custom' });
    toast({ title:'Audience created', description:'Sync will start shortly.' });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l:'Total Audiences', v:rows.length, i:Users, tone:'text-blue-600 bg-blue-50' },
          { l:'Total Reach', v:rows.reduce((s,r)=>s+r.size,0).toLocaleString(), i:Globe, tone:'text-emerald-600 bg-emerald-50' },
          { l:'Lookalikes', v:rows.filter(r=>r.type==='lookalike').length, i:Layers, tone:'text-violet-600 bg-violet-50' },
          { l:'Remarketing', v:rows.filter(r=>r.type==='remarketing').length, i:RefreshCw, tone:'text-amber-600 bg-amber-50' },
        ].map(k => (
          <Card key={k.l} className="rounded-xl shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><k.i className="h-5 w-5"/></div>
              <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-[22px] font-semibold leading-tight">{k.v}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="all">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="custom">Custom</TabsTrigger>
            <TabsTrigger value="lookalike">Lookalike</TabsTrigger>
            <TabsTrigger value="remarketing">Remarketing</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <Button variant="outline" size="sm"><Upload className="h-4 w-4 mr-1"/>Import CSV</Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1"/>New Audience</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Audience</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Name</Label><Input value={draft.name||''} onChange={e=>setDraft({...draft, name:e.target.value})}/></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Type</Label>
                      <Select value={draft.type} onValueChange={v=>setDraft({...draft, type:v as Aud['type']})}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="custom">Custom</SelectItem>
                          <SelectItem value="lookalike">Lookalike</SelectItem>
                          <SelectItem value="remarketing">Remarketing</SelectItem>
                          <SelectItem value="saved">Saved</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>Source</Label>
                      <Select value={draft.source} onValueChange={v=>setDraft({...draft, source:v})}>
                        <SelectTrigger><SelectValue placeholder="Select source"/></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pixel">Website Pixel</SelectItem>
                          <SelectItem value="CRM Sync">CRM Segment</SelectItem>
                          <SelectItem value="CSV">CSV Upload</SelectItem>
                          <SelectItem value="Meta LAL">Meta Lookalike</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={create}>Create</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {(['all','custom','lookalike','remarketing'] as const).map(tab => (
          <TabsContent value={tab} key={tab}>
            <Card className="rounded-xl shadow-sm">
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Audience</TableHead><TableHead>Type</TableHead><TableHead>Source</TableHead>
                    <TableHead className="text-right">Reach</TableHead><TableHead>Platforms</TableHead><TableHead>Status</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {rows.filter(r => tab==='all' || r.type===tab).map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.name}</TableCell>
                        <TableCell><Badge className={toneMap[r.type]}>{r.type}</Badge></TableCell>
                        <TableCell className="text-xs text-muted-foreground">{r.source}</TableCell>
                        <TableCell className="text-right">{r.size.toLocaleString()}</TableCell>
                        <TableCell><div className="flex gap-1 flex-wrap">{r.platforms.map(p => <Badge key={p} variant="outline" className="text-xs">{p}</Badge>)}</div></TableCell>
                        <TableCell><Badge variant={r.status==='ready'?'default':'secondary'}>{r.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      <Card className="rounded-xl shadow-sm bg-gradient-to-br from-violet-50 to-blue-50 border-violet-100">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-violet-500/10 text-violet-700 grid place-items-center"><Sparkles className="h-5 w-5"/></div>
          <div className="flex-1">
            <p className="font-semibold text-sm">AI Suggestion</p>
            <p className="text-xs text-muted-foreground">Create a lookalike from "CRM: Won Deals FY25" — projected reach ~1.4M with 3.2× higher conversion likelihood.</p>
          </div>
          <Button size="sm" variant="outline">Build with AI</Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AudiencesPanel;
