import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Copy, Pencil, RefreshCw, FileCode2, Loader2 } from 'lucide-react';

type TplType = 'email' | 'sms' | 'whatsapp' | 'push';

export default function TemplatesManager() {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteRow, setDeleteRow] = useState<any | null>(null);

  const q = useQuery({
    queryKey: ['comms.templates.full', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase.from('message_templates').select('*').eq('tenant_id', tenantId!).order('created_at', { ascending: false });
      return data || [];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['comms.templates.full', tenantId] });
  const rows = q.data || [];

  const duplicate = async (r: any) => {
    if (!tenantId) return;
    const { error } = await supabase.from('message_templates').insert({
      tenant_id: tenantId, template_name: `${r.template_name} (Copy)`,
      template_type: r.template_type, message_content: r.message_content,
      email_subject: r.email_subject, email_body: r.email_body,
      is_active: r.is_active, is_email_template: r.is_email_template, layout_style: r.layout_style,
    });
    if (error) { toast({ title: 'Duplicate failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Template duplicated' });
    refresh();
  };

  const remove = async () => {
    if (!deleteRow) return;
    const { error } = await supabase.from('message_templates').delete().eq('id', deleteRow.id);
    if (error) { toast({ title: 'Delete failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Template removed' });
    setDeleteRow(null);
    refresh();
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Templates"
        subtitle="Reusable email, SMS, WhatsApp and push templates with merge tags"
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={refresh}><RefreshCw className="h-3.5 w-3.5 mr-1.5" />Refresh</Button>
            <Button size="sm" onClick={() => setEditing({})}><Plus className="h-3.5 w-3.5 mr-1.5" />New Template</Button>
          </div>
        }
      />

      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-3 py-2">Name</th>
              <th className="text-left px-3 py-2">Type</th>
              <th className="text-left px-3 py-2">Subject / Preview</th>
              <th className="text-left px-3 py-2">Status</th>
              <th className="text-left px-3 py-2">Updated</th>
              <th className="text-right px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {q.isLoading && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">Loading…</td></tr>}
            {!q.isLoading && rows.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                No templates yet. Create your first reusable message.
              </td></tr>
            )}
            {rows.map((r: any) => (
              <tr key={r.id} className="border-t hover:bg-muted/30">
                <td className="px-3 py-2 font-medium">{r.template_name}</td>
                <td className="px-3 py-2"><Badge variant="outline" className="text-[10px] capitalize">{r.template_type}</Badge></td>
                <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[380px]">
                  {r.email_subject || r.message_content?.slice(0, 90) || '—'}
                </td>
                <td className="px-3 py-2">
                  <Badge variant={r.is_active ? 'default' : 'outline'} className="text-[10px]">{r.is_active ? 'Active' : 'Draft'}</Badge>
                </td>
                <td className="px-3 py-2 text-muted-foreground text-xs">{new Date(r.updated_at).toLocaleDateString()}</td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setEditing(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => duplicate(r)}><Copy className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" onClick={() => setDeleteRow(r)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <TemplateDialog row={editing} onClose={() => setEditing(null)} onSaved={refresh} />}

      <AlertDialog open={!!deleteRow} onOpenChange={(o) => !o && setDeleteRow(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template?</AlertDialogTitle>
            <AlertDialogDescription>"{deleteRow?.template_name}" will be permanently removed.</AlertDialogDescription>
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

function TemplateDialog({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const isEdit = !!row?.id;
  const [f, setF] = useState({
    template_name: row?.template_name || '',
    template_type: (row?.template_type as TplType) || 'email',
    email_subject: row?.email_subject || '',
    email_body: row?.email_body || '',
    message_content: row?.message_content || '',
    is_active: row?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!tenant?.id) return;
    if (!f.template_name) { toast({ title: 'Name required', variant: 'destructive' }); return; }
    setSaving(true);
    const payload: any = {
      tenant_id: tenant.id,
      template_name: f.template_name,
      template_type: f.template_type,
      email_subject: f.email_subject || null,
      email_body: f.email_body || null,
      message_content: f.message_content || f.email_body || f.email_subject || '',
      is_active: f.is_active,
      is_email_template: f.template_type === 'email',
    };
    const { error } = isEdit
      ? await supabase.from('message_templates').update(payload).eq('id', row.id)
      : await supabase.from('message_templates').insert(payload);
    setSaving(false);
    if (error) { toast({ title: 'Save failed', description: error.message, variant: 'destructive' }); return; }
    toast({ title: isEdit ? 'Template updated' : 'Template created' });
    onSaved();
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FileCode2 className="h-4 w-4" />{isEdit ? 'Edit Template' : 'New Template'}</DialogTitle>
          <DialogDescription>Use merge tags like {'{{first_name}}'} and {'{{company}}'} for personalization.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Template Name</Label>
            <Input value={f.template_name} onChange={e => setF({ ...f, template_name: e.target.value })} placeholder="Welcome Email" />
          </div>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={f.template_type} onValueChange={(v: TplType) => setF({ ...f, template_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="push">Push</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={f.is_active ? 'active' : 'draft'} onValueChange={v => setF({ ...f, is_active: v === 'active' })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {f.template_type === 'email' && (
            <div className="col-span-2">
              <Label className="text-xs">Subject</Label>
              <Input value={f.email_subject} onChange={e => setF({ ...f, email_subject: e.target.value })} placeholder="Welcome to {{company}}" />
            </div>
          )}
          <div className="col-span-2">
            <Label className="text-xs">{f.template_type === 'email' ? 'Body (HTML supported)' : 'Message'}</Label>
            <Textarea rows={8} value={f.template_type === 'email' ? f.email_body : f.message_content}
              onChange={e => setF(f.template_type === 'email' ? { ...f, email_body: e.target.value } : { ...f, message_content: e.target.value })}
              placeholder={f.template_type === 'email' ? '<p>Hi {{first_name}}, ...</p>' : 'Hi {{first_name}}, ...'} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
            {isEdit ? 'Save Changes' : 'Create Template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
