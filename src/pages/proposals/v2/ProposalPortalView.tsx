// Customer-facing portal view for shared Proposal v2 links. Public route, no auth required.
import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { usePortalProposalV2, usePortalRespond } from '@/hooks/useProposalsV2';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CheckCircle2, XCircle, MessageSquare, FileDown, Eye } from 'lucide-react';
import { getTemplateConfig } from '@/lib/proposals/templates';
import { downloadProposalV2Pdf } from '@/lib/proposals/proposalV2Pdf';
import EsignDialog from './EsignDialog';

export default function ProposalPortalView() {
  const { token } = useParams<{ token: string }>();
  const { data, isLoading, error } = usePortalProposalV2(token);
  const respond = usePortalRespond();
  const [notes, setNotes] = useState('');
  const [openDlg, setOpenDlg] = useState<null | 'changes' | 'reject' | 'esign'>(null);

  if (isLoading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading proposal…</div>;
  if (error || !data?.proposal) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardHeader><CardTitle>Link not available</CardTitle></CardHeader>
          <CardContent>This share link is invalid or has expired. Please contact the sender for a new link.</CardContent>
        </Card>
      </div>
    );
  }

  const p = data.proposal;
  const tpl = getTemplateConfig(p.template);
  const isClosed = ['customer_accepted', 'customer_rejected', 'won', 'lost'].includes(p.status);

  const totals = {
    subtotal: Number(p.subtotal || 0),
    discount: Number(p.discount || 0),
    tax: Number(p.tax || 0),
    total: Number(p.total_amount || 0),
    recurring: Number(p.recurring_amount || 0),
  };
  const fmt = (n: number) => `${p.currency} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const submit = async (action: 'accept' | 'reject' | 'changes') => {
    await respond.mutateAsync({ token: token!, action, notes });
    setOpenDlg(null); setNotes('');
  };

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Hero header */}
      <div style={{ background: `linear-gradient(135deg, ${tpl.accent} 0%, ${tpl.accent}cc 100%)` }} className="text-white">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="text-xs opacity-80 mb-2">{tpl.tagline.toUpperCase()}</div>
          <h1 className="text-3xl md:text-4xl font-bold">{p.title}</h1>
          <div className="mt-3 flex flex-wrap gap-3 text-sm opacity-90">
            <span>Proposal #{p.proposal_number}</span>
            <span>·</span>
            <span>Prepared for {p.client_company || p.prepared_for || '—'}</span>
            {p.valid_until && (<><span>·</span><span>Valid till {new Date(p.valid_until).toLocaleDateString()}</span></>)}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Status */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <Badge variant={isClosed ? 'secondary' : 'default'} className="text-sm">
            <Eye className="h-3.5 w-3.5 mr-1" /> {p.status.replace(/_/g, ' ')}
          </Badge>
          <Button variant="outline" size="sm" onClick={async () => {
            const { getActiveBrand } = await import('@/lib/branding/getActiveBrand');
            const tenantBrand = await getActiveBrand();
            await downloadProposalV2Pdf({
              proposal: p, sections: data.sections, line_items: data.line_items, phases: data.phases,
              brand: tenantBrand
                ? {
                    name: tenantBrand.name,
                    logo_url: tenantBrand.logo_url,
                    primary_color: tenantBrand.primary_color,
                    footer_text: tenantBrand.footer_text,
                    support_email: tenantBrand.support_email,
                  }
                : { name: p.prepared_by_name || undefined, primary_color: tpl.accent },
              shareUrl: window.location.href,
            });
          }}>
            <FileDown className="h-4 w-4 mr-1" /> Download PDF
          </Button>
        </div>

        {/* Banner */}
        <Card style={{ borderLeftWidth: 4, borderLeftColor: tpl.accent }}>
          <CardContent className="pt-6 italic text-muted-foreground">"{tpl.banner}"</CardContent>
        </Card>

        {/* Sections */}
        {data.sections.filter((s: any) => s.content?.body || s.content?.bullets?.length).map((s: any) => (
          <Card key={s.id}>
            <CardHeader><CardTitle style={{ color: tpl.accent }}>{s.title}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {s.content?.body && <p className="whitespace-pre-line text-sm leading-relaxed">{s.content.body}</p>}
              {Array.isArray(s.content?.bullets) && s.content.bullets.length > 0 && (
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {s.content.bullets.map((b: string, i: number) => <li key={i}>{b}</li>)}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}

        {/* Line items */}
        {data.line_items.length > 0 && (
          <Card>
            <CardHeader><CardTitle style={{ color: tpl.accent }}>Products & Services</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="py-2">Item</th>
                      <th className="text-right py-2">Qty</th>
                      <th className="text-right py-2">Unit</th>
                      <th className="text-right py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.line_items.map((it: any) => (
                      <tr key={it.id} className="border-b last:border-0">
                        <td className="py-2">
                          <div className="font-medium">{it.name}{it.recurring && <Badge variant="secondary" className="ml-2 text-[10px]">recurring</Badge>}</div>
                          {it.description && <div className="text-xs text-muted-foreground">{it.description}</div>}
                        </td>
                        <td className="text-right">{it.quantity}</td>
                        <td className="text-right">{fmt(Number(it.unit_price))}</td>
                        <td className="text-right font-semibold">{fmt(Number(it.line_total))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Phases */}
        {data.phases.length > 0 && (
          <Card>
            <CardHeader><CardTitle style={{ color: tpl.accent }}>Project Timeline</CardTitle></CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {data.phases.map((ph: any, i: number) => (
                  <li key={ph.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: tpl.accent }}>{i + 1}</div>
                    <div className="flex-1">
                      <div className="font-semibold">{ph.phase_name}</div>
                      {ph.description && <div className="text-sm text-muted-foreground">{ph.description}</div>}
                      <div className="text-xs text-muted-foreground mt-1">Start day {ph.start_offset_days || 0} · {ph.duration_days || 0} days</div>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        )}

        {/* Pricing */}
        <Card style={{ background: `${tpl.accent}0d` }}>
          <CardContent className="pt-6 space-y-2">
            <div className="flex justify-between"><span>Subtotal</span><span>{fmt(totals.subtotal)}</span></div>
            {totals.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>- {fmt(totals.discount)}</span></div>}
            {totals.tax > 0 && <div className="flex justify-between"><span>Tax</span><span>{fmt(totals.tax)}</span></div>}
            <div className="flex justify-between text-xl font-bold pt-2 border-t" style={{ color: tpl.accent }}>
              <span>Total Investment</span><span>{fmt(totals.total)}</span>
            </div>
            {totals.recurring > 0 && <div className="text-xs text-muted-foreground">+ {fmt(totals.recurring)} recurring</div>}
          </CardContent>
        </Card>

        {/* Response actions */}
        {!isClosed ? (
          <Card>
            <CardHeader><CardTitle>Your Response</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button style={{ background: tpl.accent }} onClick={() => setOpenDlg('esign')}>
                <CheckCircle2 className="h-4 w-4 mr-1" /> Accept & E-Sign
              </Button>
              <EsignDialog
                open={openDlg === 'esign'}
                onOpenChange={(o) => setOpenDlg(o ? 'esign' : null)}
                shareToken={token!}
                defaultEmail={p.client_email || ''}
                defaultName={p.client_contact_name || ''}
                onSigned={() => window.location.reload()}
              />

              <Dialog open={openDlg === 'changes'} onOpenChange={(o) => setOpenDlg(o ? 'changes' : null)}>
                <DialogTrigger asChild>
                  <Button variant="outline"><MessageSquare className="h-4 w-4 mr-1" /> Request Changes</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Request changes</DialogTitle></DialogHeader>
                  <Textarea placeholder="Describe the changes you'd like…" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <DialogFooter>
                    <Button onClick={() => submit('changes')} disabled={respond.isPending || !notes.trim()}>Send Request</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={openDlg === 'reject'} onOpenChange={(o) => setOpenDlg(o ? 'reject' : null)}>
                <DialogTrigger asChild>
                  <Button variant="ghost"><XCircle className="h-4 w-4 mr-1" /> Decline</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Decline proposal</DialogTitle></DialogHeader>
                  <Textarea placeholder="Reason (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <DialogFooter>
                    <Button variant="destructive" onClick={() => submit('reject')} disabled={respond.isPending}>Confirm Decline</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        ) : (
          <Card><CardContent className="pt-6 text-center text-muted-foreground">
            This proposal is <strong>{p.status.replace(/_/g, ' ')}</strong>. Thank you for your response.
          </CardContent></Card>
        )}

        <div className="text-center text-xs text-muted-foreground pt-6">
          Powered by Nova CRM · Proposal #{p.proposal_number} · v{p.version_number}
        </div>
      </div>
    </div>
  );
}
