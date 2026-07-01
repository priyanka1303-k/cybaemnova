import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Image as ImageIcon, Video, Type, Plus, Sparkles, Eye, MousePointer, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Creative = { id:string; name:string; format:'image'|'video'|'carousel'|'text'; platform:string; status:'draft'|'active'|'paused'|'rejected'; impr:number; clicks:number; ctr:number; thumb:string };

const seed: Creative[] = [
  { id:'1', name:'CRM Hero Banner v2', format:'image', platform:'Google', status:'active', impr:45200, clicks:1240, ctr:2.74, thumb:'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400' },
  { id:'2', name:'ITSM Demo Video 30s', format:'video', platform:'Meta', status:'active', impr:82000, clicks:3100, ctr:3.78, thumb:'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400' },
  { id:'3', name:'Lead Gen Carousel Q4', format:'carousel', platform:'LinkedIn', status:'active', impr:18400, clicks:640, ctr:3.48, thumb:'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400' },
  { id:'4', name:'Text Ad – Free Trial', format:'text', platform:'Google', status:'paused', impr:22100, clicks:410, ctr:1.85, thumb:'' },
  { id:'5', name:'Retargeting Static', format:'image', platform:'Meta', status:'rejected', impr:0, clicks:0, ctr:0, thumb:'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400' },
];

const formatIcon = { image:ImageIcon, video:Video, carousel:ImageIcon, text:Type };
const statusTone = { draft:'bg-slate-500/10 text-slate-700', active:'bg-emerald-500/10 text-emerald-700', paused:'bg-amber-500/10 text-amber-700', rejected:'bg-red-500/10 text-red-700' };

const AdCreativesPanel: React.FC = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<Creative[]>(seed);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Creative>>({ format:'image', platform:'Google' });

  const create = () => {
    if (!draft.name) return;
    setRows(r => [{ id:String(Date.now()), name:draft.name!, format:(draft.format as any)||'image', platform:draft.platform||'Google', status:'draft', impr:0, clicks:0, ctr:0, thumb:'' }, ...r]);
    setOpen(false); setDraft({ format:'image', platform:'Google' });
    toast({ title:'Creative saved as draft' });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l:'Total Creatives', v:rows.length, i:ImageIcon, tone:'text-blue-600 bg-blue-50' },
          { l:'Impressions', v:rows.reduce((s,r)=>s+r.impr,0).toLocaleString(), i:Eye, tone:'text-emerald-600 bg-emerald-50' },
          { l:'Clicks', v:rows.reduce((s,r)=>s+r.clicks,0).toLocaleString(), i:MousePointer, tone:'text-violet-600 bg-violet-50' },
          { l:'Avg. CTR', v:`${(rows.reduce((s,r)=>s+r.ctr,0)/rows.length).toFixed(2)}%`, i:TrendingUp, tone:'text-amber-600 bg-amber-50' },
        ].map(k => (
          <Card key={k.l} className="rounded-xl shadow-sm"><CardContent className="p-4 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><k.i className="h-5 w-5"/></div>
            <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-[22px] font-semibold leading-tight">{k.v}</p></div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs defaultValue="library">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="library">Library</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="ai">AI Generator</TabsTrigger>
          </TabsList>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1"/>New Creative</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Ad Creative</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Name</Label><Input value={draft.name||''} onChange={e=>setDraft({...draft, name:e.target.value})}/></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Format</Label>
                    <Select value={draft.format} onValueChange={v=>setDraft({...draft, format:v as any})}>
                      <SelectTrigger><SelectValue/></SelectTrigger>
                      <SelectContent><SelectItem value="image">Image</SelectItem><SelectItem value="video">Video</SelectItem><SelectItem value="carousel">Carousel</SelectItem><SelectItem value="text">Text</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div><Label>Platform</Label>
                    <Select value={draft.platform} onValueChange={v=>setDraft({...draft, platform:v})}>
                      <SelectTrigger><SelectValue/></SelectTrigger>
                      <SelectContent><SelectItem value="Google">Google</SelectItem><SelectItem value="Meta">Meta</SelectItem><SelectItem value="LinkedIn">LinkedIn</SelectItem><SelectItem value="Microsoft">Microsoft</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={create}>Save Draft</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="library">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {rows.map(c => { const I = formatIcon[c.format]; return (
              <Card key={c.id} className="rounded-xl shadow-sm overflow-hidden">
                <div className="aspect-video bg-slate-100 relative overflow-hidden">
                  {c.thumb ? <img src={c.thumb} alt={c.name} className="w-full h-full object-cover"/> : <div className="w-full h-full grid place-items-center text-slate-400"><Type className="h-10 w-10"/></div>}
                  <Badge className={`absolute top-2 right-2 ${statusTone[c.status]}`}>{c.status}</Badge>
                </div>
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm leading-tight">{c.name}</p>
                    <I className="h-4 w-4 text-muted-foreground flex-shrink-0"/>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs">{c.platform}</Badge>
                    <span>{c.impr.toLocaleString()} impr</span>
                    <span>·</span>
                    <span>{c.ctr.toFixed(2)}% CTR</span>
                  </div>
                </CardContent>
              </Card>
            );})}
          </div>
        </TabsContent>

        <TabsContent value="performance">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base">Top Performing Creatives</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {[...rows].sort((a,b)=>b.ctr-a.ctr).slice(0,5).map((r,i) => (
                <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                  <div className="h-8 w-8 rounded-full bg-primary/10 text-primary grid place-items-center font-semibold text-sm">{i+1}</div>
                  <div className="flex-1"><p className="text-sm font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.platform} · {r.format}</p></div>
                  <div className="text-right"><p className="text-sm font-semibold">{r.ctr.toFixed(2)}%</p><p className="text-xs text-muted-foreground">CTR</p></div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary"/>AI Creative Generator</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div><Label>Product / Campaign brief</Label><Textarea rows={4} placeholder="Describe the product, target audience, and desired tone…"/></div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Format</Label><Select defaultValue="image"><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="image">Static Image</SelectItem><SelectItem value="video">Video Ad</SelectItem><SelectItem value="carousel">Carousel</SelectItem></SelectContent></Select></div>
                <div><Label>Tone</Label><Select defaultValue="pro"><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="pro">Professional</SelectItem><SelectItem value="urgent">Urgent</SelectItem><SelectItem value="friendly">Friendly</SelectItem></SelectContent></Select></div>
                <div><Label>Platform</Label><Select defaultValue="google"><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="google">Google</SelectItem><SelectItem value="meta">Meta</SelectItem><SelectItem value="linkedin">LinkedIn</SelectItem></SelectContent></Select></div>
              </div>
              <Button className="w-full"><Sparkles className="h-4 w-4 mr-1"/>Generate 5 variants</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdCreativesPanel;
