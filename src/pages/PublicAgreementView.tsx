import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, FileText, CheckCircle2, AlertTriangle, Download, PenLine } from 'lucide-react';
import { renderTemplate, bodyToHtml } from '@/lib/agreements/renderTemplate';
import { generateAgreementPdf } from '@/lib/agreements/generatePdf';
import { useToast } from '@/hooks/use-toast';

const PublicAgreementView: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<any>(null);
  const [agreement, setAgreement] = useState<any>(null);
  const [sections, setSections] = useState<any[]>([]);
  const [parties, setParties] = useState<any[]>([]);
  const [signing, setSigning] = useState(false);
  const [signaturePartyId, setSignaturePartyId] = useState<string>('');
  const [signatureName, setSignatureName] = useState('');
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        // 1. Validate share link
        const { data: linkRow, error: linkErr } = await (supabase as any)
          .from('agreement_share_links')
          .select('*')
          .eq('share_token', token)
          .eq('is_active', true)
          .maybeSingle();

        if (linkErr || !linkRow) {
          setError('This share link is invalid or has been revoked.');
          setLoading(false);
          return;
        }
        if (linkRow.expires_at && new Date(linkRow.expires_at) < new Date()) {
          setError('This share link has expired.');
          setLoading(false);
          return;
        }
        setLink(linkRow);

        // 2. Bump view count
        await (supabase as any)
          .from('agreement_share_links')
          .update({
            view_count: (linkRow.view_count || 0) + 1,
            last_viewed_at: new Date().toISOString(),
          })
          .eq('id', linkRow.id);

        // Log activity
        await (supabase as any).from('agreement_activity').insert({
          tenant_id: linkRow.tenant_id,
          agreement_id: linkRow.agreement_id,
          activity_type: 'viewed',
          actor_name: linkRow.recipient_name || 'External viewer',
          description: 'Public link viewed',
        });

        // Mark agreement as viewed if currently sent
        await (supabase as any)
          .from('agreements')
          .update({ status: 'viewed' })
          .eq('id', linkRow.agreement_id)
          .in('status', ['sent']);

        // 3. Fetch agreement, sections, parties
        const [agRes, secRes, prtRes] = await Promise.all([
          (supabase as any).from('agreements').select('*').eq('id', linkRow.agreement_id).single(),
          (supabase as any).from('agreement_sections').select('*').eq('agreement_id', linkRow.agreement_id).order('display_order'),
          (supabase as any).from('agreement_parties').select('*').eq('agreement_id', linkRow.agreement_id).order('signing_order'),
        ]);

        if (agRes.error) throw agRes.error;
        setAgreement(agRes.data);
        setSections(secRes.data || []);
        setParties(prtRes.data || []);
      } catch (e: any) {
        setError(e.message || 'Failed to load agreement');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const variables = agreement ? {
    company_legal_name: 'Cybaem Tech Pvt. Ltd.',
    company_address: 'Hyderabad, Telangana, India',
    counterparty_legal_name: agreement.counterparty_legal_name || agreement.counterparty_name || '',
    counterparty_address: agreement.counterparty_address || '',
    effective_date: agreement.effective_date || '',
    contract_value: agreement.contract_value ? `₹${Number(agreement.contract_value).toLocaleString('en-IN')}` : '',
    governing_law: agreement.governing_law || 'India',
    jurisdiction: agreement.jurisdiction || 'Hyderabad, Telangana',
    ...(agreement.variables || {}),
  } : {};

  const handleSign = async () => {
    if (!signaturePartyId || !signatureName.trim() || !link) return;
    setSigning(true);
    try {
      await (supabase as any)
        .from('agreement_parties')
        .update({
          signed: true,
          signed_at: new Date().toISOString(),
          signature_data: signatureName.trim(),
          signature_method: 'typed_public_link',
        })
        .eq('id', signaturePartyId);

      await (supabase as any).from('agreement_activity').insert({
        tenant_id: link.tenant_id,
        agreement_id: link.agreement_id,
        activity_type: 'signed',
        actor_name: signatureName.trim(),
        description: 'Signed via public link',
      });

      // Check if all signed
      const { data: allParties } = await (supabase as any)
        .from('agreement_parties')
        .select('signed')
        .eq('agreement_id', link.agreement_id);
      if (allParties && allParties.length > 0 && allParties.every((p: any) => p.signed)) {
        await (supabase as any)
          .from('agreements')
          .update({ status: 'signed', signed_date: new Date().toISOString().slice(0, 10) })
          .eq('id', link.agreement_id);
      }

      setSigned(true);
      toast({ title: 'Signature submitted', description: 'Thank you. The sender has been notified.' });
    } catch (e: any) {
      toast({ title: 'Signing failed', description: e.message, variant: 'destructive' });
    } finally {
      setSigning(false);
    }
  };

  const handleDownload = () => {
    if (!agreement) return;
    generateAgreementPdf({
      agreement,
      sections,
      brand: {
        company_legal_name: 'Cybaem Tech Pvt. Ltd.',
        company_address: 'Hyderabad, Telangana, India',
        primary_color: '#4f46e5',
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-3">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
            <h2 className="text-xl font-bold">Cannot Open Agreement</h2>
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const unsignedParties = parties.filter(p => !p.signed);

  return (
    <div className="min-h-screen bg-muted/30 py-8">
      <div className="max-w-4xl mx-auto px-4 space-y-4">
        {/* Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">{agreement.title}</h1>
                  <div className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap mt-1">
                    <Badge variant="outline" className="font-mono text-xs">{agreement.agreement_number}</Badge>
                    <span>· Cybaem Tech Pvt. Ltd. ↔ {agreement.counterparty_name}</span>
                  </div>
                </div>
              </div>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" /> Download PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Document */}
        <Card>
          <CardContent className="p-8 prose prose-sm dark:prose-invert max-w-none bg-background">
            {sections.filter(s => !s.is_annexure).map((s, idx) => (
              <section key={s.id}>
                <h3>{idx + 1}. {s.section_title}</h3>
                <div dangerouslySetInnerHTML={{ __html: bodyToHtml(renderTemplate(s.section_body, variables)) }} />
              </section>
            ))}
            {sections.some(s => s.is_annexure) && (
              <>
                <hr />
                <h2>Annexures</h2>
                {sections.filter(s => s.is_annexure).map(s => (
                  <section key={s.id}>
                    <h3>{s.section_title}</h3>
                    <div dangerouslySetInnerHTML={{ __html: bodyToHtml(renderTemplate(s.section_body, variables)) }} />
                  </section>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        {/* Signatures */}
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-3">Signatures</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              {parties.map(p => (
                <div key={p.id} className="border rounded-lg p-3">
                  <div className="text-xs text-muted-foreground capitalize">{p.role}</div>
                  <div className="font-medium">{p.party_name}</div>
                  {p.designation && <div className="text-xs text-muted-foreground">{p.designation}</div>}
                  {p.signed ? (
                    <div className="mt-2">
                      <Badge className="text-xs gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> Signed
                      </Badge>
                      <div className="italic font-serif text-sm mt-1">/s/ {p.signature_data}</div>
                    </div>
                  ) : (
                    <Badge variant="outline" className="text-xs mt-2">Pending</Badge>
                  )}
                </div>
              ))}
            </div>

            {link?.allow_signing && unsignedParties.length > 0 && !signed && (
              <div className="border-t pt-4 space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <PenLine className="h-4 w-4" /> Sign this Agreement
                </h4>
                <div>
                  <Label>Signing as</Label>
                  <select
                    className="w-full border rounded px-3 py-2 text-sm bg-background mt-1"
                    value={signaturePartyId}
                    onChange={(e) => setSignaturePartyId(e.target.value)}
                  >
                    <option value="">Select your name...</option>
                    {unsignedParties.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.party_name} ({p.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Type your full legal name</Label>
                  <Input
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder="Your full name"
                    className="font-serif italic"
                  />
                </div>
                <div className="text-xs text-muted-foreground">
                  By clicking "Submit Signature", you confirm that this constitutes your legal electronic signature under the Information Technology Act, 2000.
                </div>
                <Button
                  onClick={handleSign}
                  disabled={!signaturePartyId || !signatureName.trim() || signing}
                  className="w-full"
                >
                  {signing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <PenLine className="h-4 w-4 mr-2" />}
                  Submit Signature
                </Button>
              </div>
            )}

            {signed && (
              <div className="border-t pt-4 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto mb-2" />
                <div className="font-medium">Signature submitted successfully</div>
                <div className="text-sm text-muted-foreground">The sender will be notified shortly.</div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center text-xs text-muted-foreground py-4">
          Powered by Cybaem Nova · Secure Agreement Sharing
        </div>
      </div>
    </div>
  );
};

export default PublicAgreementView;
