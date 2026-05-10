/**
 * Branded email helper — looks up tenant's brand email template by key
 * and renders subject/body/signature with variable substitution.
 * Falls back to defaults if no brand template exists.
 */
import { supabase } from '@/integrations/supabase/client';

export interface BrandedEmailRequest {
  tenantId: string;
  brandId?: string | null;
  templateKey: string;
  variables: Record<string, string | number>;
  fallbackSubject?: string;
  fallbackBody?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
}

function fillVars(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => String(vars[k] ?? ''));
}

export async function renderBrandedEmail(req: BrandedEmailRequest): Promise<RenderedEmail> {
  let template: any = null;

  if (req.brandId) {
    const { data } = await supabase
      .from('client_brand_email_templates' as any)
      .select('subject, html_body, signature_html')
      .eq('brand_id', req.brandId)
      .eq('template_key', req.templateKey)
      .eq('is_active', true)
      .maybeSingle();
    template = data;
  }

  if (!template) {
    // Try default brand for tenant
    const { data: defaultBrand } = await supabase
      .from('client_brands' as any)
      .select('id')
      .eq('tenant_id', req.tenantId)
      .eq('is_default', true)
      .eq('is_active', true)
      .maybeSingle();

    if ((defaultBrand as any)?.id) {
      const { data } = await supabase
        .from('client_brand_email_templates' as any)
        .select('subject, html_body, signature_html')
        .eq('brand_id', (defaultBrand as any).id)
        .eq('template_key', req.templateKey)
        .eq('is_active', true)
        .maybeSingle();
      template = data;
    }
  }

  const subject = template?.subject
    ? fillVars(template.subject, req.variables)
    : (req.fallbackSubject ?? `Notification: ${req.templateKey}`);

  const body = template?.html_body
    ? fillVars(template.html_body + (template.signature_html ?? ''), req.variables)
    : (req.fallbackBody ?? `<p>You have a new notification.</p>`);

  return { subject, html: body };
}
