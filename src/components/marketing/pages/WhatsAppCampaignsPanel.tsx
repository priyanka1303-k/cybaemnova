import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MessageCircle, Send, Users, CheckCheck, TrendingUp, Plus, Play, Pause } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Camp = { id:string; name:string; template:string; audience:string; recipients:number; sent:number; delivered:number; read:number; replied:number; status:'draft'|'scheduled'|'running'|'completed'|'paused'; scheduled:string };
type Tmpl = { id:string; name:string; category:'marketing'|'utility'|'auth'; language:string; status:'approved'|'pending'|'rejected'; body:string };

const seedC: Camp[] = [
  { id:'1', name:'Diwali Promo Blast', template:'diwali_offer_v2', audience:'All Customers', recipients:12400, sent:12400, delivered:12180, read:9420, replied:640, status:'completed', scheduled:'2025-10-28 10:00' },
  { id:'2', name:'Q4 Renewal Reminder', template:'renewal_reminder', audience:'Expiring AMC 30d', recipients:840, sent:610, delivered:598, read:412, replied:78, status:'running', scheduled:'2025-11-01 09:00' },
  { id:'3', name:'New Feature Announce', template:'feature_launch', audience:'Active Users', recipients:5200, sent:0, delivered:0, read:0, replied:0, status:'scheduled', scheduled:'2025-11-15 11:00' },
  { id:'4', name:'Cart Abandon Recovery', template:'cart_abandon', audience:'Cart 7d', recipients:280, sent:280, delivered:278, read:198, replied:24, status:'paused', scheduled:'2025-10-30 14:00' },
];

const seedT: Tmpl[] = [
  { id:'1', name:'diwali_offer_v2', category:'marketing', language:'en_IN', status:'approved', body:'Hi {{1}}! 🪔 Diwali Special — flat 25% off. Use code DIWALI25 before {{2}}.' },
  { id:'2', name:'renewal_reminder', category:'utility', language:'en_IN', status:'approved', body:'Hi {{1}}, your subscription expires on {{2}}. Renew now to keep the perks.' },
  { id:'3', name:'feature_launch', category:'marketing', language:'en_IN', status:'pending', body:'Big news, {{1}}! We just launched {{2}}. Try it now →' },
  { id:'4', name:'cart_abandon', category:'marketing', language:'en_IN', status:'approved', body:'Hi {{1}}, you left {{2}} in your cart. Complete checkout in the next 24h for 10% off.' },
];

const statusTone = { draft:'bg-slate-500/10 text-slate-700', scheduled:'bg-blue-500/10 text-blue-700', running:'bg-emerald-500/10 text-emerald-700', completed:'bg-violet-500/10 text-violet-700', paused:'bg-amber-500/10 text-amber-700' };
const tmplTone = { approved:'bg-emerald-500/10 text-emerald-700', pending:'bg-amber-500/10 text-amber-700', rejected:'bg-red-500/10 text-red-700' };

const WhatsAppCampaignsPanel: React.FC = () => {
  const { toast } = useToast();
  const [camps, setCamps] = useState<Camp[]>(seedC);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Camp>>({});

  const toggle = (id:string) => setCamps(c => c.map(x => x.id===id ? { ...x, status: x.status==='running' ? 'paused' : x.status==='paused' ? 'running' : x.status } : x));
  const create = () => {
    if (!draft.name || !draft.template) { toast({ title:'Name and template required', variant:'destructive' }); return; }
    setCamps(c => [{ id:String(Date.now()), name:draft.name!, template:draft.template!, audience:draft.audience||'All Contacts', recipients:0, sent:0, delivered:0, read:0, replied:0, status:'draft', scheduled:new Date().toISOString().slice(0,16).replace('T',' ') }, ...c]);
    setOpen(false); setDraft({});
    toast({ title:'Campaign created' });
  };

  const totals = {
    sent: camps.reduce((s,c)=>s+c.sent,0),
    delivered: camps.reduce((s,c)=>s+c.delivered,0),
    read: camps.reduce((s,c)=>s+c.read,0),
    replied: camps.reduce((s,c)=>s+c.replied,0),
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l:'Messages Sent', v:totals.sent.toLocaleString(), i:Send, tone:'text-blue-600 bg-blue-50' },
          { l:'Delivered', v:`${((totals.delivered/(totals.sent||1))*100).toFixed(1)}%`, i:CheckCheck, tone:'text-emerald-600 bg-emerald-50' },
          { l:'Read Rate', v:`${((totals.read/(totals.delivered||1))*100).toFixed(1)}%`, i:Users, tone:'text-violet-600 bg-violet-50' },
          { l:'Reply Rate', v:`${((totals.replied/(totals.read||1))*100).toFixed(1)}%`, i:TrendingUp, tone:'text-amber-600 bg-amber-50' },
        ].map(k => (
          <Card key={k.l} className="rounded-xl shadow-sm"><CardContent className="p-4 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><k.i className="h-5 w-5"/></div>
            <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-[22px] font-semibold leading-tight">{k.v}</p></div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs defaultValue="campaigns">
        <div className="flex items-center justify-between">
          <TabsList><TabsTrigger value="campaigns">Campaigns</TabsTrigger><TabsTrigger value="templates">Templates</TabsTrigger><TabsTrigger value="settings">Settings</TabsTrigger></TabsList>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1"/>New Campaign</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create WhatsApp Campaign</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Campaign Name</Label><Input value={draft.name||''} onChange={e=>setDraft({...draft, name:e.target.value})}/></div>
                <div><Label>Template</Label>
                  <Select value={draft.template} onValueChange={v=>setDraft({...draft, template:v})}>
                    <SelectTrigger><SelectValue placeholder="Choose approved template"/></SelectTrigger>
                    <SelectContent>{seedT.filter(t=>t.status==='approved').map(t => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Audience</Label>
                  <Select value={draft.audience} onValueChange={v=>setDraft({...draft, audience:v})}>
                    <SelectTrigger><SelectValue placeholder="Select audience"/></SelectTrigger>
                    <SelectContent><SelectItem value="All Customers">All Customers</SelectItem><SelectItem value="Active Leads">Active Leads</SelectItem><SelectItem value="Expiring AMC">Expiring AMC</SelectItem><SelectItem value="Newsletter">Newsletter</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={create}>Create Draft</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="campaigns">
          <Card className="rounded-xl shadow-sm"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow><TableHead>Campaign</TableHead><TableHead>Audience</TableHead><TableHead className="text-right">Sent</TableHead><TableHead className="text-right">Delivered</TableHead><TableHead className="text-right">Read</TableHead><TableHead className="text-right">Replied</TableHead><TableHead>Status</TableHead><TableHead/></TableRow></TableHeader>
              <TableBody>
                {camps.map(c => (
                  <TableRow key={c.id}>
                    <TableCell><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.template} · {c.scheduled}</p></TableCell>
                    <TableCell>{c.audience} <span className="text-xs text-muted-foreground">({c.recipients.toLocaleString()})</span></TableCell>
                    <TableCell className="text-right">{c.sent.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{c.delivered.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{c.read.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{c.replied.toLocaleString()}</TableCell>
                    <TableCell><Badge className={statusTone[c.status]}>{c.status}</Badge></TableCell>
                    <TableCell>{(c.status==='running' || c.status==='paused') && <Button size="sm" variant="ghost" onClick={()=>toggle(c.id)}>{c.status==='running' ? <><Pause className="h-4 w-4 mr-1"/>Pause</> : <><Play className="h-4 w-4 mr-1"/>Resume</>}</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="templates">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {seedT.map(t => (
              <Card key={t.id} className="rounded-xl shadow-sm">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center justify-between"><span className="font-mono">{t.name}</span><Badge className={tmplTone[t.status]}>{t.status}</Badge></CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex gap-2"><Badge variant="outline" className="capitalize">{t.category}</Badge><Badge variant="outline">{t.language}</Badge></div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100 text-sm"><MessageCircle className="h-4 w-4 text-emerald-600 inline mr-2"/>{t.body}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base">WhatsApp Business API</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Phone Number ID</Label><Input placeholder="1234567890" className="font-mono"/></div>
                <div><Label>Business Account ID</Label><Input placeholder="9876543210" className="font-mono"/></div>
              </div>
              <div><Label>Access Token</Label><Input type="password" placeholder="•••••••••••" className="font-mono"/></div>
              <div><Label>Webhook Verify Token</Label><Input placeholder="nova-verify-xxx" className="font-mono"/></div>
              <Button size="sm">Save & Test Connection</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WhatsAppCampaignsPanel;
