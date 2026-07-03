import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, FileText, Trash2, GripVertical, Copy, ExternalLink, Eye, Pencil, Link as LinkIcon, Power } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
}

const defaultFields: FormField[] = [
  { id: '1', label: 'Full Name', type: 'text', required: true, placeholder: 'Enter your name' },
  { id: '2', label: 'Email', type: 'email', required: true, placeholder: 'Enter your email' },
  { id: '3', label: 'Phone', type: 'tel', required: false, placeholder: 'Enter your phone' },
  { id: '4', label: 'Service Interest', type: 'select', required: false, placeholder: 'Select service' },
];

const LeadFormBuilder: React.FC = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<FormField[]>(defaultFields);
  const [previewForm, setPreviewForm] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: forms = [], isLoading } = useQuery({
    queryKey: ['dm_lead_forms', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('dm_lead_forms')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  const resetForm = () => {
    setEditingId(null);
    setFormName('');
    setDescription('');
    setFields(defaultFields);
  };

  const saveForm = useMutation({
    mutationFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      if (editingId) {
        const { data, error } = await supabase
          .from('dm_lead_forms')
          .update({ form_name: formName, description, fields_config: fields as any })
          .eq('id', editingId)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from('dm_lead_forms')
        .insert({
          form_name: formName,
          description,
          fields_config: fields as any,
          tenant_id: tenantId!,
          created_by: userData.user.id,
          is_active: true,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dm_lead_forms'] });
      toast.success(editingId ? 'Lead form updated!' : 'Lead form created!');
      setOpen(false);
      resetForm();
    },
    onError: (err: any) => toast.error(err.message),
  });

  const toggleActive = useMutation({
    mutationFn: async (form: any) => {
      const { error } = await supabase
        .from('dm_lead_forms')
        .update({ is_active: !form.is_active })
        .eq('id', form.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dm_lead_forms'] });
      toast.success('Status updated');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteForm = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('dm_lead_forms').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dm_lead_forms'] });
      toast.success('Lead form deleted');
      setDeleteId(null);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const startEdit = (form: any) => {
    setEditingId(form.id);
    setFormName(form.form_name);
    setDescription(form.description || '');
    setFields((form.fields_config as FormField[]) || defaultFields);
    setOpen(true);
  };

  const getHostedUrl = (formId: string) => `${window.location.origin}/forms/${formId}`;

  const copyHostedLink = (form: any) => {
    navigator.clipboard.writeText(getHostedUrl(form.id));
    toast.success('Public form link copied!');
  };


  const addField = () => {
    setFields([...fields, { id: Date.now().toString(), label: '', type: 'text', required: false, placeholder: '' }]);
  };

  const removeField = (id: string) => {
    setFields(fields.filter((f) => f.id !== id));
  };

  const updateField = (id: string, key: keyof FormField, value: any) => {
    setFields(fields.map((f) => (f.id === id ? { ...f, [key]: value } : f)));
  };

  const getEmbedUrl = (formId: string) => {
    return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lead-form-submit`;
  };

  const copyEmbedCode = (form: any) => {
    const endpoint = getEmbedUrl(form.id);
    const formFields = (form.fields_config as FormField[]) || [];
    const code = `<!-- Nova CRM Lead Form: ${form.form_name} -->
<form id="nova-lead-form" onsubmit="submitLeadForm(event)">
${formFields.map((f) => `  <label>${f.label}${f.required ? ' *' : ''}</label>
  <input type="${f.type}" name="${f.label.toLowerCase().replace(/\\s+/g, '_')}" ${f.required ? 'required' : ''} placeholder="${f.placeholder || ''}" />`).join('\n')}
  <button type="submit">Submit</button>
</form>
<script>
async function submitLeadForm(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = Object.fromEntries(fd);
  const res = await fetch("${endpoint}", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ form_id: "${form.id}", submission_data: data })
  });
  const result = await res.json();
  alert(result.message || "Thank you!");
}
</script>`;
    navigator.clipboard.writeText(code);
    toast.success('Embed code copied to clipboard!');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Lead Forms</h2>
          <p className="text-sm text-muted-foreground">Create lead capture forms that auto-create prospects in CRM</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}><Plus className="w-4 h-4 mr-2" /> Create Form</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit Lead Form' : 'Create Lead Capture Form'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Form Name</Label>
                  <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Website Contact Form" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description" />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-medium">Form Fields</Label>
                  <Button variant="outline" size="sm" onClick={addField}><Plus className="w-3 h-3 mr-1" /> Add Field</Button>
                </div>
                {fields.map((field) => (
                  <Card key={field.id}>
                    <CardContent className="py-3">
                      <div className="flex items-center gap-3">
                        <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <Input value={field.label} onChange={(e) => updateField(field.id, 'label', e.target.value)} placeholder="Field name" />
                          <Select value={field.type} onValueChange={(v) => updateField(field.id, 'type', v)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="text">Text</SelectItem>
                              <SelectItem value="email">Email</SelectItem>
                              <SelectItem value="tel">Phone</SelectItem>
                              <SelectItem value="number">Number</SelectItem>
                              <SelectItem value="textarea">Long Text</SelectItem>
                              <SelectItem value="select">Dropdown</SelectItem>
                            </SelectContent>
                          </Select>
                          <div className="flex items-center gap-2">
                            <Switch checked={field.required} onCheckedChange={(v) => updateField(field.id, 'required', v)} />
                            <span className="text-xs text-muted-foreground">Required</span>
                            <Button variant="ghost" size="sm" onClick={() => removeField(field.id)}>
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Button onClick={() => saveForm.mutate()} disabled={!formName || fields.length === 0 || saveForm.isPending} className="w-full">
                {saveForm.isPending ? 'Saving...' : editingId ? 'Update Lead Form' : 'Create Lead Form'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-muted-foreground">Loading forms...</div>
      ) : forms.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium text-foreground mb-2">No lead forms yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Create a lead capture form to start generating leads automatically</p>
            <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" /> Create Form</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {forms.map((form: any) => (
            <Card key={form.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{form.form_name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs font-semibold bg-primary/5 text-primary border-primary/20">
                      {form.submission_count || 0} Submissions
                    </Badge>
                    <Badge variant={form.is_active ? 'default' : 'secondary'}>
                      {form.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
                {form.description && <p className="text-xs text-muted-foreground">{form.description}</p>}
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1 mb-3">
                  {((form.fields_config as FormField[]) || []).map((f, i) => (
                    <Badge key={i} variant="outline" className="text-xs">{f.label}</Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => copyEmbedCode(form)}>
                    <Copy className="w-3 h-3 mr-1" /> Copy Embed
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => copyHostedLink(form)}>
                    <LinkIcon className="w-3 h-3 mr-1" /> Copy Link
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => window.open(getHostedUrl(form.id), '_blank')}>
                    <ExternalLink className="w-3 h-3 mr-1" /> Open
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setPreviewForm(previewForm?.id === form.id ? null : form)}>
                    <Eye className="w-3 h-3 mr-1" /> Preview
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => startEdit(form)}>
                    <Pencil className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => toggleActive.mutate(form)}>
                    <Power className="w-3 h-3 mr-1" /> {form.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDeleteId(form.id)} className="text-destructive hover:text-destructive">
                    <Trash2 className="w-3 h-3 mr-1" /> Delete
                  </Button>
                </div>
                {previewForm?.id === form.id && (
                  <div className="mt-4 p-4 border rounded-md bg-muted/50 space-y-3">
                    <h4 className="font-medium text-sm">Form Preview</h4>
                    {((form.fields_config as FormField[]) || []).map((f, i) => (
                      <div key={i}>
                        <Label className="text-xs">{f.label}{f.required && ' *'}</Label>
                        <Input placeholder={f.placeholder || f.label} disabled className="mt-1" />
                      </div>
                    ))}
                    <Button disabled className="w-full">Submit</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this lead form?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The form will stop accepting submissions immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteForm.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LeadFormBuilder;
