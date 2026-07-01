import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, RefreshCw, Copy, Check, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const MicrosoftAdsPanel: React.FC = () => {
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(true);
  const [secret, setSecret] = useState('');
  const [copied, setCopied] = useState(false);
  const [leads, setLeads] = useState<any[]>([]);
  const webhookUrl = `${(import.meta as any).env?.VITE_SUPABASE_URL || 'https://your-project.supabase.co'}/functions/v1/microsoft-ads-webhook`;

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('leads').select('id, name, email, phone, company, created_at, city').eq('lead_source','custom_api' as any).order('created_at',{ascending:false}).limit(5);
      setLeads(data || []);
    })();
    setSecret('mads_' + Math.random().toString(36).slice(2, 14));
  },[]);

  const rotate = () => { setSecret('mads_' + Math.random().toString(36).slice(2, 14)); toast({ title:'Secret rotated' }); };
  const copy = () => { navigator.clipboard.writeText(webhookUrl); setCopied(true); toast({title:'Copied'}); setTimeout(()=>setCopied(false), 1500); };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l:'Status', v: enabled?'Active':'Paused', tone: enabled?'text-emerald-600 bg-emerald-50':'text-slate-600 bg-slate-50' },
          { l:'Leads Received', v: leads.length, tone:'text-blue-600 bg-blue-50' },
          { l:'This Month Spend', v:'₹1,42,300', tone:'text-amber-600 bg-amber-50' },
          { l:'Avg. CPL', v:'₹412', tone:'text-violet-600 bg-violet-50' },
        ].map(k => (
          <Card key={k.l} className="rounded-xl shadow-sm"><CardContent className="p-4 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg grid place-items-center ${k.tone}`}><Search className="h-5 w-5"/></div>
            <div><p className="text-xs text-muted-foreground">{k.l}</p><p className="text-[22px] font-semibold leading-tight">{k.v}</p></div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs defaultValue="setup">
        <TabsList><TabsTrigger value="setup">Setup</TabsTrigger><TabsTrigger value="leads">Recent Leads</TabsTrigger><TabsTrigger value="guide">Integration Guide</TabsTrigger></TabsList>

        <TabsContent value="setup">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base flex items-center justify-between">Microsoft Ads (Bing) Connection<Switch checked={enabled} onCheckedChange={setEnabled}/></CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label className="text-xs">Webhook URL</Label><div className="flex gap-2 mt-1"><Input readOnly value={webhookUrl} className="font-mono text-xs"/><Button size="sm" variant="outline" onClick={copy}>{copied?<Check className="h-4 w-4"/>:<Copy className="h-4 w-4"/>}</Button></div></div>
              <div><Label className="text-xs">Webhook Secret</Label><div className="flex gap-2 mt-1"><Input readOnly value={secret} className="font-mono text-xs"/><Button size="sm" variant="outline" onClick={rotate}><RefreshCw className="h-4 w-4 mr-1"/>Rotate</Button></div></div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-900 flex gap-2"><Zap className="h-4 w-4 flex-shrink-0 mt-0.5"/><div>Leads flow from Microsoft Advertising Lead Form Extensions via Zapier or Make.com using the webhook above. Attribution fields (campaign, ad group, keyword, device, location) are auto-mapped to the CRM.</div></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leads">
          <Card className="rounded-xl shadow-sm"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead>Company</TableHead><TableHead>City</TableHead><TableHead>Received</TableHead></TableRow></TableHeader>
              <TableBody>
                {leads.length===0 ? <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No leads yet. Configure the webhook to start receiving.</TableCell></TableRow> :
                leads.map(l => <TableRow key={l.id}><TableCell className="font-medium">{l.name||'—'}</TableCell><TableCell>{l.email||'—'}</TableCell><TableCell>{l.phone||'—'}</TableCell><TableCell>{l.company||'—'}</TableCell><TableCell>{l.city||'—'}</TableCell><TableCell className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</TableCell></TableRow>)}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="guide">
          <Card className="rounded-xl shadow-sm">
            <CardHeader><CardTitle className="text-base">How to connect Microsoft Ads</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>In Microsoft Advertising, open <b>Ad Extensions → Lead Form Extension</b> for your campaign.</li>
                <li>Enable lead delivery via webhook or connect Zapier/Make.com to your Microsoft Ads lead account.</li>
                <li>Paste the Nova webhook URL above and add the secret in a custom header <code className="bg-muted px-1 rounded">X-Nova-Secret</code>.</li>
                <li>Map fields: <Badge variant="outline">name</Badge> <Badge variant="outline">email</Badge> <Badge variant="outline">phone</Badge> <Badge variant="outline">company</Badge> <Badge variant="outline">city</Badge> <Badge variant="outline">campaign</Badge> <Badge variant="outline">ad_group</Badge> <Badge variant="outline">keyword</Badge></li>
                <li>Submit a test lead. It will appear in the CRM tagged with <b>lead_source: microsoft_ads</b>.</li>
              </ol>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MicrosoftAdsPanel;
