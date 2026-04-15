import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Monitor, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEmailVariables } from '@/hooks/useEmailVariables';
import { generateSignatureHtml, generateBrandingHeaderHtml, generateBrandingFooterHtml } from '@/hooks/useEmailBranding';

interface ProspectEmailPreviewProps {
  subject: string;
  body: string;
  industryIntro?: string;
  industryServices?: string;
  industryCta?: string;
}

const ProspectEmailPreview: React.FC<ProspectEmailPreviewProps> = ({
  subject,
  body,
  industryIntro,
  industryServices,
  industryCta,
}) => {
  const { variables, branding, signatureHtml, brandingHeaderHtml, brandingFooterHtml } = useEmailVariables({
    name: 'John Doe',
    company: 'Acme Corp',
    email: 'john@acme.com',
  });

  const [viewMode, setViewMode] = React.useState<'desktop' | 'mobile'>('desktop');

  const previewHtml = useMemo(() => {
    let processedSubject = subject || 'Introduction – {{company_name}}';
    let processedBody = body || '';

    // Replace all variables
    const replacements: Record<string, string> = {
      '{{name}}': 'John Doe',
      '{{contact_name}}': 'John Doe',
      '{{company}}': 'Acme Corp',
      '{{email}}': 'john@acme.com',
      '{{company_name}}': variables.company_name,
      '{{sender_name}}': variables.user_name,
      '{{user_name}}': variables.user_name,
      '{{user_email}}': variables.user_email,
      '{{designation}}': variables.designation,
      '{{phone}}': variables.phone,
      '{{website}}': variables.website,
      '{{company_email}}': variables.company_email,
      '{{company_phone}}': variables.company_phone,
      '{{industry_intro}}': industryIntro || '<em style="color:#888">[Industry introduction will appear here]</em>',
      '{{industry_services}}': industryServices || '<em style="color:#888">[Industry services will appear here]</em>',
      '{{industry_cta}}': industryCta || '<em style="color:#888">[Industry CTA will appear here]</em>',
      '{{signature}}': signatureHtml,
    };

    for (const [key, value] of Object.entries(replacements)) {
      const escaped = key.replace(/[{}]/g, '\\$&');
      processedSubject = processedSubject.replace(new RegExp(escaped, 'g'), value);
      processedBody = processedBody.replace(new RegExp(escaped, 'g'), value);
    }

    const isHtml = /<[a-z][\s\S]*>/i.test(processedBody);
    const bodyContent = isHtml ? processedBody : processedBody.split('\n').map(l => l.trim() ? `<p style="margin:0 0 12px">${l}</p>` : '<br/>').join('');

    const font = branding?.font_family || 'Inter';
    const maxWidth = viewMode === 'mobile' ? '375px' : (branding?.email_width ? `${branding.email_width}px` : '640px');

    return `
      <div style="width:100%;background-color:#f4f5f7;padding:24px 12px;font-family:${font},Arial,sans-serif">
        <div style="max-width:${maxWidth};margin:0 auto;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08),0 4px 12px rgba(0,0,0,0.04)">
          ${brandingHeaderHtml}
          <div style="padding:24px 28px;font-size:15px;line-height:1.7;color:#1a1a2e">
            ${bodyContent}
            ${signatureHtml}
          </div>
          ${brandingFooterHtml}
        </div>
      </div>
    `;
  }, [subject, body, variables, signatureHtml, brandingHeaderHtml, brandingFooterHtml, branding, viewMode, industryIntro, industryServices, industryCta]);

  const previewSubject = useMemo(() => {
    let s = subject || 'Introduction – {{company_name}}';
    s = s.replace(/\{\{company_name\}\}/g, variables.company_name)
      .replace(/\{\{contact_name\}\}/g, 'John Doe')
      .replace(/\{\{name\}\}/g, 'John Doe')
      .replace(/\{\{company\}\}/g, 'Acme Corp');
    return s;
  }, [subject, variables]);

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            Email Preview
            <Badge variant="outline" className="text-[10px]">Sample Data</Badge>
          </CardTitle>
          <div className="flex gap-1">
            <Button size="xs" variant={viewMode === 'desktop' ? 'default' : 'ghost'} onClick={() => setViewMode('desktop')}>
              <Monitor className="h-3.5 w-3.5" />
            </Button>
            <Button size="xs" variant={viewMode === 'mobile' ? 'default' : 'ghost'} onClick={() => setViewMode('mobile')}>
              <Smartphone className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        {/* Subject preview */}
        <div className="rounded-lg bg-muted/50 px-3 py-2">
          <p className="text-[10px] text-muted-foreground mb-0.5">Subject</p>
          <p className="text-sm font-medium">{previewSubject}</p>
        </div>

        {/* Email body preview */}
        <div
          className="rounded-lg border overflow-hidden"
          style={{ maxHeight: '500px', overflowY: 'auto' }}
        >
          <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>
      </CardContent>
    </Card>
  );
};

export default ProspectEmailPreview;
