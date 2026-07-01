import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
}

const PublicLeadForm: React.FC = () => {
  const { formId } = useParams<{ formId: string }>();
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<any>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    (async () => {
      if (!formId) return;
      const { data } = await supabase
        .from('dm_lead_forms')
        .select('id, form_name, description, fields_config, is_active')
        .eq('id', formId)
        .maybeSingle();
      setForm(data);
      setLoading(false);
    })();
  }, [formId]);

  const fields: FormField[] = (form?.fields_config as FormField[]) || [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !values[f.label]?.trim()) {
        toast.error(`${f.label} is required`);
        return;
      }
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.functions.invoke('lead-form-submit', {
        body: {
          form_id: formId,
          submission_data: values,
          utm_source: params.get('utm_source'),
          utm_medium: params.get('utm_medium'),
          utm_campaign: params.get('utm_campaign'),
        },
      });
      if (error) throw error;
      setSubmitted(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen grid place-items-center bg-slate-50"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  if (!form || !form.is_active) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <Card className="max-w-md w-full rounded-xl shadow-sm">
          <CardContent className="p-8 text-center">
            <h1 className="text-lg font-semibold mb-2">Form Unavailable</h1>
            <p className="text-sm text-muted-foreground">This form is no longer accepting submissions.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <Card className="max-w-md w-full rounded-xl shadow-sm">
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
            <h1 className="text-lg font-semibold mb-1">Thank you!</h1>
            <p className="text-sm text-muted-foreground">Your submission has been received. We'll be in touch shortly.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-lg mx-auto">
        <Card className="rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{form.form_name}</CardTitle>
            {form.description && <p className="text-sm text-muted-foreground mt-1">{form.description}</p>}
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              {fields.map((f) => (
                <div key={f.id}>
                  <Label className="text-sm">{f.label}{f.required && <span className="text-red-500 ml-0.5">*</span>}</Label>
                  {f.type === 'textarea' ? (
                    <Textarea
                      className="mt-1"
                      placeholder={f.placeholder}
                      value={values[f.label] || ''}
                      onChange={(e) => setValues({ ...values, [f.label]: e.target.value })}
                      required={f.required}
                    />
                  ) : (
                    <Input
                      className="mt-1"
                      type={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text'}
                      placeholder={f.placeholder}
                      value={values[f.label] || ''}
                      onChange={(e) => setValues({ ...values, [f.label]: e.target.value })}
                      required={f.required}
                    />
                  )}
                </div>
              ))}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Submitting...</> : 'Submit'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PublicLeadForm;
