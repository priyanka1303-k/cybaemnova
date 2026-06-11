// Proposal Wizard 2.0 — 7-step editor with live preview
import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  useProposalV2, useUpdateProposalV2, useUpsertSection, useUpsertLineItem,
  useDeleteLineItem, useUpsertPhase, useDeletePhase, useGenerateAISection,
  useShareProposalV2, useRevokeShareV2,
  useTransitionProposalV2, useWorkflowEvents, useProposalSignatures,
} from '@/hooks/useProposalsV2';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ArrowRight, Sparkles, Plus, Trash2, CheckCircle2, FileDown, Link2, Copy, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { downloadProposalV2Pdf } from '@/lib/proposals/proposalV2Pdf';
import { PROPOSAL_TEMPLATE_LIST } from '@/lib/proposals/templates';
import MainLayout from '@/components/layout/MainLayout';
import { getActiveBrand } from '@/lib/branding/getActiveBrand';

const STEPS = [
  { key: 'client', label: 'Client Info' },
  { key: 'scope', label: 'Scope' },
  { key: 'products', label: 'Products & Services' },
  { key: 'phases', label: 'Project Phases' },
  { key: 'pricing', label: 'Pricing' },
  { key: 'terms', label: 'Terms' },
  { key: 'generate', label: 'Generate' },
];

const SCOPE_SECTIONS = [
  { key: 'exec_summary', title: 'Executive Summary' },
  { key: 'project_overview', title: 'Project Overview' },
  { key: 'features', title: 'Features' },
  { key: 'scope', title: 'Scope of Work' },
  { key: 'benefits', title: 'Benefits' },
];

export default function ProposalWizard() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useProposalV2(id);
  const update = useUpdateProposalV2();
  const upsertSection = useUpsertSection();
  const upsertItem = useUpsertLineItem();
  const deleteItem = useDeleteLineItem();
  const upsertPhase = useUpsertPhase();
  const deletePhase = useDeletePhase();
  const aiGen = useGenerateAISection();

  const [step, setStep] = useState(0);

  const totals = useMemo(() => {
    if (!data?.line_items) return { subtotal: 0, total: 0, recurring: 0 };
    const subtotal = data.line_items.reduce((s: number, i: any) => s + Number(i.line_total || 0), 0);
    const recurring = data.line_items.filter((i: any) => i.recurring).reduce((s: number, i: any) => s + Number(i.line_total || 0), 0);
    return { subtotal, total: subtotal, recurring };
  }, [data?.line_items]);

  if (isLoading || !data?.proposal) {
    return <MainLayout><div className="p-8 text-muted-foreground">Loading…</div></MainLayout>;
  }
  const p = data.proposal;

  const persistTotals = () => {
    update.mutate({ id: p.id, patch: { subtotal: totals.subtotal, total_amount: totals.total, recurring_amount: totals.recurring } });
  };

  return (
    <MainLayout>
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/proposals/v2"><ArrowLeft className="h-4 w-4 mr-1" /> Back</Link>
          </Button>
          <div>
            <div className="text-xs text-muted-foreground">#{p.proposal_number} · v{p.version_number} · {p.template.replace(/_/g, ' ')}</div>
            <h1 className="text-2xl font-bold">{p.title}</h1>
          </div>
        </div>
        <Badge>{p.status.replace(/_/g, ' ')}</Badge>
      </div>

      {/* Step strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {STEPS.map((s, i) => (
          <button key={s.key} onClick={() => setStep(i)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm whitespace-nowrap border transition-colors ${
              i === step ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-accent'
            }`}>
            {i < step && <CheckCircle2 className="h-3.5 w-3.5" />}
            <span className="font-medium">{i + 1}.</span> {s.label}
          </button>
        ))}
      </div>

      {/* STEP 1: Client */}
      {step === 0 && (
        <Card>
          <CardHeader><CardTitle>Client Information</CardTitle></CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            {[
              ['client_company', 'Company'],
              ['client_contact_name', 'Contact Person'],
              ['client_email', 'Email'],
              ['client_mobile', 'Mobile'],
              ['client_address', 'Address'],
              ['client_website', 'Website'],
              ['client_gst', 'GST / Tax ID'],
              ['client_industry', 'Industry'],
            ].map(([key, label]) => (
              <div key={key}>
                <Label>{label}</Label>
                <Input defaultValue={(p as any)[key] || ''}
                  onBlur={(e) => update.mutate({ id: p.id, patch: { [key]: e.target.value } as any })} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* STEP 2: Scope sections w/ AI */}
      {step === 1 && (
        <div className="space-y-4">
          {SCOPE_SECTIONS.map((sc) => {
            const existing = data.sections.find((s: any) => s.section_key === sc.key);
            return (
              <Card key={sc.key}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">{sc.title}</CardTitle>
                  <Button size="sm" variant="outline" disabled={aiGen.isPending}
                    onClick={async () => {
                      const generated = await aiGen.mutateAsync({
                        section_key: sc.key,
                        source_type: p.source_type || undefined,
                        source_id: p.source_id || undefined,
                        client_name: p.client_company || undefined,
                        industry: p.client_industry || undefined,
                        template: p.template,
                      });
                      await upsertSection.mutateAsync({
                        id: existing?.id,
                        proposal_id: p.id,
                        section_key: sc.key,
                        title: generated.title || sc.title,
                        content: generated,
                      });
                      toast.success(`${sc.title} generated`);
                    }}>
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    {existing ? 'Regenerate' : 'AI Generate'}
                  </Button>
                </CardHeader>
                <CardContent>
                  <Textarea rows={5} defaultValue={existing?.content?.body || ''}
                    placeholder={`Write or AI-generate ${sc.title.toLowerCase()}…`}
                    onBlur={(e) => upsertSection.mutate({
                      id: existing?.id,
                      proposal_id: p.id,
                      section_key: sc.key,
                      title: existing?.title || sc.title,
                      content: { ...(existing?.content || {}), body: e.target.value, ai_generated: false },
                    })} />
                  {existing?.content?.bullets?.length > 0 && (
                    <ul className="mt-3 list-disc list-inside text-sm space-y-1">
                      {existing.content.bullets.map((b: string, i: number) => <li key={i}>{b}</li>)}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* STEP 3: Products & Services */}
      {step === 2 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Products & Services</CardTitle>
            <Button size="sm" onClick={() => upsertItem.mutate({
              proposal_id: p.id, category: 'service', name: 'New Item', quantity: 1, unit_price: 0,
              discount_percent: 0, tax_percent: 0, display_order: data.line_items.length,
            } as any)}>
              <Plus className="h-4 w-4 mr-1" /> Add Item
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.line_items.length === 0 && <div className="text-sm text-muted-foreground">No items yet.</div>}
            {data.line_items.map((it: any) => (
              <div key={it.id} className="grid grid-cols-12 gap-2 items-center border rounded-md p-2">
                <Input className="col-span-3" defaultValue={it.name}
                  onBlur={(e) => upsertItem.mutate({ ...it, name: e.target.value })} />
                <Select defaultValue={it.category} onValueChange={(v) => upsertItem.mutate({ ...it, category: v })}>
                  <SelectTrigger className="col-span-2"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['product','service','license','implementation','support','recurring'].map(c =>
                      <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input className="col-span-1" type="number" defaultValue={it.quantity}
                  onBlur={(e) => upsertItem.mutate({ ...it, quantity: Number(e.target.value) })} placeholder="Qty" />
                <Input className="col-span-2" type="number" defaultValue={it.unit_price}
                  onBlur={(e) => upsertItem.mutate({ ...it, unit_price: Number(e.target.value) })} placeholder="Unit price" />
                <Input className="col-span-1" type="number" defaultValue={it.tax_percent}
                  onBlur={(e) => upsertItem.mutate({ ...it, tax_percent: Number(e.target.value) })} placeholder="Tax %" />
                <div className="col-span-2 text-right font-semibold">
                  {p.currency} {Number(it.line_total).toLocaleString()}
                </div>
                <Button variant="ghost" size="icon" className="col-span-1"
                  onClick={() => deleteItem.mutate({ id: it.id, proposal_id: p.id })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex justify-end pt-3 border-t">
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Subtotal</div>
                <div className="text-2xl font-bold">{p.currency} {totals.subtotal.toLocaleString()}</div>
                {totals.recurring > 0 && (
                  <div className="text-xs text-muted-foreground mt-1">Recurring: {p.currency} {totals.recurring.toLocaleString()}</div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 4: Phases */}
      {step === 3 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Project Phases</CardTitle>
            <Button size="sm" onClick={() => upsertPhase.mutate({
              proposal_id: p.id, phase_name: 'New Phase', duration_days: 14, display_order: data.phases.length,
            } as any)}>
              <Plus className="h-4 w-4 mr-1" /> Add Phase
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.phases.length === 0 && <div className="text-sm text-muted-foreground">No phases yet.</div>}
            {data.phases.map((ph: any) => (
              <div key={ph.id} className="border rounded-md p-3 space-y-2">
                <div className="grid grid-cols-12 gap-2">
                  <Input className="col-span-5" defaultValue={ph.phase_name}
                    onBlur={(e) => upsertPhase.mutate({ ...ph, phase_name: e.target.value })} />
                  <Input className="col-span-3" type="number" defaultValue={ph.duration_days}
                    onBlur={(e) => upsertPhase.mutate({ ...ph, duration_days: Number(e.target.value) })} placeholder="Duration (days)" />
                  <Input className="col-span-3" type="number" defaultValue={ph.start_offset_days || 0}
                    onBlur={(e) => upsertPhase.mutate({ ...ph, start_offset_days: Number(e.target.value) })} placeholder="Start offset (days)" />
                  <Button variant="ghost" size="icon" className="col-span-1"
                    onClick={() => deletePhase.mutate({ id: ph.id, proposal_id: p.id })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Textarea rows={2} defaultValue={ph.description || ''} placeholder="Phase description"
                  onBlur={(e) => upsertPhase.mutate({ ...ph, description: e.target.value })} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* STEP 5: Pricing */}
      {step === 4 && (
        <Card>
          <CardHeader><CardTitle>Pricing Summary</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <Label>Currency</Label>
                <Select defaultValue={p.currency} onValueChange={(v) => update.mutate({ id: p.id, patch: { currency: v } })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['INR','USD','SGD','AED','EUR','GBP'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Discount</Label>
                <Input type="number" defaultValue={p.discount}
                  onBlur={(e) => update.mutate({ id: p.id, patch: { discount: Number(e.target.value) } })} />
              </div>
              <div>
                <Label>Tax</Label>
                <Input type="number" defaultValue={p.tax}
                  onBlur={(e) => update.mutate({ id: p.id, patch: { tax: Number(e.target.value) } })} />
              </div>
            </div>
            <div className="rounded-md bg-muted p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground">Total Investment</div>
                <div className="text-3xl font-bold">{p.currency} {(totals.subtotal - Number(p.discount) + Number(p.tax)).toLocaleString()}</div>
              </div>
              <Button onClick={persistTotals}>Recalculate & Save</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 6: Terms */}
      {step === 5 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Commercial Terms</CardTitle>
            <Button size="sm" variant="outline" disabled={aiGen.isPending}
              onClick={async () => {
                const g = await aiGen.mutateAsync({
                  section_key: 'commercial_notes',
                  source_type: p.source_type || undefined,
                  source_id: p.source_id || undefined,
                  client_name: p.client_company || undefined,
                  template: p.template,
                });
                const existing = data.sections.find((s: any) => s.section_key === 'commercial_notes');
                await upsertSection.mutateAsync({
                  id: existing?.id, proposal_id: p.id, section_key: 'commercial_notes',
                  title: 'Commercial Terms', content: g,
                });
              }}>
              <Sparkles className="h-3.5 w-3.5 mr-1" /> AI Generate
            </Button>
          </CardHeader>
          <CardContent>
            <Textarea rows={10}
              defaultValue={data.sections.find((s: any) => s.section_key === 'commercial_notes')?.content?.body || ''}
              placeholder="Payment terms, milestones, AMC, renewal, license terms…"
              onBlur={(e) => {
                const existing = data.sections.find((s: any) => s.section_key === 'commercial_notes');
                upsertSection.mutate({
                  id: existing?.id, proposal_id: p.id, section_key: 'commercial_notes',
                  title: 'Commercial Terms',
                  content: { ...(existing?.content || {}), body: e.target.value },
                });
              }} />
          </CardContent>
        </Card>
      )}

      {/* STEP 7: Generate */}
      {step === 6 && <GenerateStep p={p} data={data} totals={totals} update={update} />}

      {/* Nav */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <Button disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}>
          Next <ArrowRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
    </MainLayout>
  );
}


// ============ Generate / Share / PDF step ============
function GenerateStep({ p, data, totals, update }: any) {
  const share = useShareProposalV2();
  const revoke = useRevokeShareV2();
  const [generating, setGenerating] = useState(false);

  const shareUrl = p.share_token ? `${window.location.origin}/p/proposal/${p.share_token}` : null;

  const downloadPdf = async () => {
    try {
      setGenerating(true);
      const { supabase } = await import('@/integrations/supabase/client');
      const [tenantBrand, orgRes] = await Promise.all([
        getActiveBrand(),
        supabase
          .from('tenant_organization_profile')
          .select('company_name, logo_url, brand_color_primary, primary_email, website')
          .maybeSingle(),
      ]);
      const org = orgRes.data;
      const brand = {
        name: tenantBrand?.name || org?.company_name || p.prepared_for || undefined,
        logo_url: tenantBrand?.logo_url || org?.logo_url || null,
        primary_color: tenantBrand?.primary_color || org?.brand_color_primary || undefined,
        footer_text: tenantBrand?.footer_text || undefined,
        support_email: tenantBrand?.support_email || org?.primary_email || undefined,
        website: org?.website || undefined,
      };
      await downloadProposalV2Pdf({
        proposal: p, sections: data.sections, line_items: data.line_items, phases: data.phases,
        shareUrl: shareUrl || undefined,
        brand,
      });
      toast.success('PDF downloaded');
    } catch (e: any) {
      toast.error(e.message || 'PDF failed');
    } finally { setGenerating(false); }
  };

  const copyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    toast.success('Link copied');
  };

  return (
    <Card>
      <CardHeader><CardTitle>Generate & Share</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md border p-4 space-y-2">
          <div className="text-sm text-muted-foreground">Summary</div>
          <div className="grid md:grid-cols-2 gap-2 text-sm">
            <div><strong>Client:</strong> {p.client_company || '—'}</div>
            <div><strong>Template:</strong> {p.template.replace(/_/g, ' ')}</div>
            <div><strong>Sections:</strong> {data.sections.length}</div>
            <div><strong>Items:</strong> {data.line_items.length}</div>
            <div><strong>Phases:</strong> {data.phases.length}</div>
            <div><strong>Total:</strong> {p.currency} {(totals.subtotal - Number(p.discount) + Number(p.tax)).toLocaleString()}</div>
            <div><strong>Views:</strong> {p.view_count || 0}</div>
            <div><strong>Status:</strong> {p.status.replace(/_/g, ' ')}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={downloadPdf} disabled={generating}>
            <FileDown className="h-4 w-4 mr-1" /> {generating ? 'Generating…' : 'Download Branded PDF'}
          </Button>
          {!shareUrl ? (
            <Button variant="outline" onClick={() => share.mutate({ id: p.id })} disabled={share.isPending}>
              <Link2 className="h-4 w-4 mr-1" /> Create Customer Share Link
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={copyLink}><Copy className="h-4 w-4 mr-1" /> Copy Link</Button>
              <Button variant="outline" asChild>
                <a href={shareUrl} target="_blank" rel="noreferrer"><Eye className="h-4 w-4 mr-1" /> Preview Portal</a>
              </Button>
              <Button variant="ghost" onClick={() => revoke.mutate(p.id)}>Revoke</Button>
            </>
          )}
        </div>

        {shareUrl && (
          <div className="rounded-md bg-muted p-3 text-xs break-all">
            {shareUrl}
            {p.share_expires_at && (
              <div className="text-muted-foreground mt-1">Expires {new Date(p.share_expires_at).toLocaleString()}</div>
            )}
          </div>
        )}

        <ApprovalWorkflowPanel proposal={p} />
      </CardContent>
    </Card>
  );
}

// ============ Approval Workflow + Signatures ============
function ApprovalWorkflowPanel({ proposal }: { proposal: any }) {
  const transition = useTransitionProposalV2();
  const { data: events = [] } = useWorkflowEvents(proposal.id);
  const { data: signatures = [] } = useProposalSignatures(proposal.id);

  const can = (from: string[]) => from.includes(proposal.status);
  const run = (action: any) => transition.mutate({
    id: proposal.id, action, currentStatus: proposal.status,
  });

  return (
    <div className="border rounded-md p-4 space-y-4 mt-2">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-sm">Approval Workflow</div>
        <Badge variant="outline">{proposal.status.replace(/_/g, ' ')}</Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        {can(['draft']) && (
          <Button size="sm" onClick={() => run('submit_internal_review')}>Submit for Internal Review</Button>
        )}
        {can(['internal_review']) && (
          <>
            <Button size="sm" onClick={() => run('submit_management_approval')}>Send for Management Approval</Button>
            <Button size="sm" variant="ghost" onClick={() => run('reject_internal')}>Send back to Draft</Button>
          </>
        )}
        {can(['management_approval']) && (
          <>
            <Button size="sm" onClick={() => run('approve')}>Approve → Ready to Share</Button>
            <Button size="sm" variant="ghost" onClick={() => run('reject_internal')}>Send back to Draft</Button>
          </>
        )}
        {can(['customer_accepted']) && (
          <Button size="sm" onClick={() => run('mark_won')}>Mark as Won</Button>
        )}
        {can(['customer_rejected', 'customer_shared']) && (
          <Button size="sm" variant="ghost" onClick={() => run('mark_lost')}>Mark as Lost</Button>
        )}
      </div>

      {signatures.length > 0 && (
        <div>
          <div className="text-xs font-semibold text-muted-foreground mb-2">Signatures</div>
          <div className="grid md:grid-cols-2 gap-2">
            {signatures.map((s: any) => (
              <div key={s.id} className="border rounded p-2 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold capitalize">{s.party}</span>
                  {s.otp_verified && <Badge className="text-[10px]">OTP verified</Badge>}
                </div>
                <div>{s.signer_name}{s.signer_title ? `, ${s.signer_title}` : ''}</div>
                {s.signer_email && <div className="text-muted-foreground">{s.signer_email}</div>}
                <div className="text-muted-foreground">{new Date(s.signed_at).toLocaleString()}</div>
                {s.signature_image && (
                  <img src={s.signature_image} alt="signature" className="h-12 mt-1 bg-white border rounded" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="text-xs font-semibold text-muted-foreground mb-2">Audit Trail</div>
        {events.length === 0 ? (
          <div className="text-xs text-muted-foreground">No workflow events yet.</div>
        ) : (
          <ol className="space-y-1.5">
            {events.map((e: any) => (
              <li key={e.id} className="text-xs flex gap-2">
                <span className="text-muted-foreground whitespace-nowrap">
                  {new Date(e.created_at).toLocaleString()}
                </span>
                <span className="font-medium">{e.event_type.replace(/_/g, ' ')}</span>
                {e.from_status && e.to_status && (
                  <span className="text-muted-foreground">{e.from_status} → {e.to_status}</span>
                )}
                {e.actor_name && <span className="text-muted-foreground">by {e.actor_name}</span>}
                {e.notes && <span className="italic text-muted-foreground">— {e.notes}</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
