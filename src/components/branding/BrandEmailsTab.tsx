import { useState } from 'react';
import { useBrandEmailTemplates, useUpsertEmailTemplate, TEMPLATE_KEYS } from '@/hooks/useBranding';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';

export function BrandEmailsTab({ brandId }: { brandId: string }) {
  const { data: templates = [] } = useBrandEmailTemplates(brandId);
  const upsert = useUpsertEmailTemplate();
  const [key, setKey] = useState(TEMPLATE_KEYS[0].key);
  const existing = templates.find(t => t.template_key === key);

  const [subject, setSubject] = useState(existing?.subject || '');
  const [body, setBody] = useState(existing?.html_body || '');
  const [signature, setSignature] = useState(existing?.signature_html || '');

  // sync when key changes
  const onKeyChange = (v: string) => {
    setKey(v);
    const t = templates.find(t => t.template_key === v);
    setSubject(t?.subject || '');
    setBody(t?.html_body || '');
    setSignature(t?.signature_html || '');
  };

  const save = () =>
    upsert.mutate({
      id: existing?.id,
      brand_id: brandId,
      template_key: key,
      subject,
      html_body: body,
      signature_html: signature,
    });

  const variables = ['{{ticket_id}}', '{{ticket_subject}}', '{{customer_name}}', '{{company_name}}', '{{support_email}}', '{{action_url}}'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="space-y-3">
        <div>
          <Label>Template</Label>
          <Select value={key} onValueChange={onKeyChange}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TEMPLATE_KEYS.map(t => (<SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div><Label>Subject</Label><Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="[Ticket #{{ticket_id}}] {{ticket_subject}}" /></div>
        <div>
          <Label>HTML Body</Label>
          <Textarea rows={10} value={body} onChange={e => setBody(e.target.value)} placeholder="<p>Hi {{customer_name}},</p>..." className="font-mono text-xs" />
        </div>
        <div><Label>Signature HTML</Label><Textarea rows={3} value={signature} onChange={e => setSignature(e.target.value)} className="font-mono text-xs" /></div>
        <div className="flex flex-wrap gap-1">
          {variables.map(v => (
            <button key={v} onClick={() => setBody(b => b + ' ' + v)} className="text-xs px-2 py-1 bg-muted rounded hover:bg-accent">{v}</button>
          ))}
        </div>
        <Button onClick={save} disabled={upsert.isPending}>
          {upsert.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />} Save Template
        </Button>
      </div>

      <Card className="p-4">
        <div className="text-xs uppercase text-muted-foreground mb-2">Preview</div>
        <div className="border-b pb-2 mb-2"><div className="text-xs text-muted-foreground">Subject</div><div className="font-semibold">{subject || '(no subject)'}</div></div>
        <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: (body || '<p class="text-muted-foreground">Email body preview...</p>') + (signature || '') }} />
      </Card>
    </div>
  );
}
