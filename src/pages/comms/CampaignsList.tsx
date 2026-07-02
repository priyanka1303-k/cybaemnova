import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Copy, Trash2, RefreshCw, Play, Pause, Send, Loader2, ExternalLink } from 'lucide-react';

export default function CampaignsList() {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const tenantId = tenant?.id;
  const [creating, setCreating] = useState(false);
  const [deleteRow, setDeleteRow] = useState<any | null>(null);

  const q = useQuery({
    queryKey: ['comms.campaigns.full', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('marketing_campaigns').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false });
      return data || [];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['comms.campaigns.full', tenantId] });
  const rows = q.data || [];

  const toggleStatus = async (r: any) => {
    const nextStatus = r.status === 'active' || r.status === 'running' ? 'paused' : 'active';
    const { error } = await supabase.from('marketing_campaigns').update({ status: nextStatus }).eq('id', r.id);
    if (error) { toast({ title: 'Failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: `Campaign ${nextStatus}` });
    refresh();
  };

  const duplicate = async (r: any) => {
    if (!tenantId) return;
    const { error } = await supabase.from('marketing_campaigns').insert({
      tenant_id: tenantId,
      campaign_name: `${r.campaign_name} (Copy)`,
      channel: r.channel, description: r.description, target_audience: r.target_audience,
      budget: r.budget, status: 'draft', tags: r.tags, created_by: user?.id ?? null,
    });
    if (error) { toast({ title: 'Duplicate failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Campaign duplicated' });
    refresh();
  };

  const remove = async () => {
    if (!deleteRow) return;
    const { error } = await supabase.from('marketing_campaigns').delete().eq('id', deleteRow.id);
    if (error) { toast({ title: 'Delete failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Campaign deleted' });
    setDeleteRow(null); refresh();
  };

  const openInBuilder = (r: any) => navigate(`/comms/email-marketing/builder?id=${r.id}`);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Campaigns"
        subtitle="All email, WhatsApp, SMS and multichannel campaigns"
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={refresh}><RefreshCw className="h-3.5 w-3.5 mr-1.5" />Refresh</Button>
            <Button size="sm" onClick={() => setCreating(true)}><Plus className="h-3.5 w-3.5 mr-1.5" />New Campaign</Button>
          </div>
        }
      />

      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-3 py-2">Campaign</th>
              <th className="text-left px-3 py-2">Channel</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="text-left px-3 py-2">Leads</th>
              <th className="text-left px-3 py-2">Conversion</th>
              <th className="text-left px-3 py-2">Created</th>
              <th className="text-right px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {q.isLoading && <tr><td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">Loading…</td></tr>}
            {!q.isLoading && rows.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                No campaigns yet. Create one to start reaching your audience.
              </td></tr>
            )}
            {rows.map((r: any) => (
              <tr key={r.id} className="border-t hover:bg-muted/30">
                <td className="px-3 py-2 font-medium">{r.campaign_name}</td>
                <td className="px-3 py-2 text-muted-foreground text-xs capitalize">{r.channel || 'email'}</td>
                <td className="px-3 py-2">
                  <Badge variant={r.status === 'active' || r.status === 'running' ? 'default' : 'outline'} className="text-[10px] capitalize">{r.status}</Badge>
                </td>
                <td className="px-3 py-2">{r.leads_generated || 0}</td>
                <td className="px-3 py-2 text-muted-foreground">{r.conversion_rate ? `${Number(r.conversion_rate).toFixed(1)}%` : '—'}</td>
                <td className="px-3 py-2 text-muted-foreground text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    {r.channel === 'email' && (
                      <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => openInBuilder(r)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" />Open
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => toggleStatus(r)}>
                      {r.status === 'active' || r.status === 'running' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => duplicate(r)}><Copy className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" onClick={() => setDeleteRow(r)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {creating && <NewCampaignDialog onClose={() => setCreating(false)} onCreated={(id) => { refresh(); navigate(`/comms/email-marketing/builder?id=${id}`); }} />}

      <AlertDialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete campaign?</AlertDialogTitle>
            <AlertDialogDescription>"{deleteRow?.campaign_name}" and its analytics will be permanently removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NewCampaignDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('email');
  const [audience, setAudience] = useState('');
  const [saving, setSaving] = useState(false);

  const create = async () => {
    if (!tenant?.id) return;
    if (!name.trim()) { toast({ title: 'Name required', variant: 'destructive' }); return; }
    setSaving(true);
    const { data, error } = await supabase.from('marketing_campaigns').insert({
      tenant_id: tenant.id, campaign_name: name, channel, target_audience: audience || null,
      status: 'draft', created_by: user?.id ?? null,
    }).select('id').single();
    setSaving(false);
    if (error) { toast({ title: 'Create failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Campaign created' });
    onClose();
    if (data?.id) onCreated(data.id);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Send className="h-4 w-4" />New Campaign</DialogTitle>
          <DialogDescription>Create a campaign — you'll be taken to the builder to design content.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Campaign Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Spring Launch Blast" />
          </div>
          <div>
            <Label className="text-xs">Channel</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="push">Push</SelectItem>
                <SelectItem value="multichannel">Multichannel</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Target Audience</Label>
            <Input value={audience} onChange={e => setAudience(e.target.value)} placeholder="Enterprise SaaS decision-makers" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={create} disabled={saving}>
            {saving && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
            Create & Open Builder <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
