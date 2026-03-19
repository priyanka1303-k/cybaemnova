import React, { useState, useRef } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProposals } from '@/hooks/useInvoices';
import { FileText, Plus, Download, Eye, Loader2, Copy, Check } from 'lucide-react';
import { format } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-500/10 text-blue-600 border-blue-200',
  accepted: 'bg-green-500/10 text-green-600 border-green-200',
  rejected: 'bg-destructive/10 text-destructive',
};

const TEMPLATES = [
  { id: 'standard', name: 'Standard Proposal', sections: ['Executive Summary', 'Scope of Work', 'Timeline', 'Pricing', 'Terms & Conditions'] },
  { id: 'web_dev', name: 'Web Development', sections: ['Project Overview', 'Tech Stack', 'Features', 'Design Approach', 'Milestones', 'Pricing', 'Support & Maintenance'] },
  { id: 'saas', name: 'SaaS Implementation', sections: ['Business Needs', 'Solution Overview', 'Implementation Plan', 'Training', 'Pricing Tiers', 'SLA', 'Terms'] },
  { id: 'marketing', name: 'Marketing Campaign', sections: ['Objectives', 'Strategy', 'Channels', 'Content Plan', 'Budget Breakdown', 'KPIs', 'Timeline'] },
];

const ProposalBuilder: React.FC = () => {
  const { proposals, isLoading, createProposal, updateProposalStatus } = useProposals();
  const [showCreate, setShowCreate] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState('standard');
  const [form, setForm] = useState({
    closure_id: '', title: '', amount: '', currency: 'INR',
    sections: {} as Record<string, string>,
  });
  const printRef = useRef<HTMLDivElement>(null);

  const template = TEMPLATES.find(t => t.id === selectedTemplate) || TEMPLATES[0];

  const handleCreate = async () => {
    await createProposal.mutateAsync({
      closure_id: form.closure_id,
      title: form.title,
      amount: Number(form.amount),
      currency: form.currency,
      content: { template: selectedTemplate, sections: form.sections },
    });
    setShowCreate(false);
    setForm({ closure_id: '', title: '', amount: '', currency: 'INR', sections: {} });
  };

  const handleGeneratePDF = (proposal: any) => {
    const content = proposal.content || {};
    const sections = content.sections || {};
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${proposal.title}</title>
        <style>
          body { font-family: 'Segoe UI', system-ui, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; color: #1a1a1a; }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 12px; }
          h2 { color: #374151; margin-top: 32px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
          .meta { display: flex; justify-content: space-between; color: #6b7280; font-size: 14px; margin-bottom: 24px; }
          .amount { font-size: 24px; font-weight: bold; color: #059669; margin: 16px 0; }
          .section-content { line-height: 1.7; white-space: pre-wrap; }
          .footer { margin-top: 48px; padding-top: 16px; border-top: 2px solid #e5e7eb; color: #9ca3af; font-size: 12px; text-align: center; }
          @media print { body { margin: 0; padding: 20px; } }
        </style>
      </head>
      <body>
        <h1>${proposal.title}</h1>
        <div class="meta">
          <span>Proposal #${proposal.proposal_number}</span>
          <span>Date: ${format(new Date(proposal.created_at), 'dd MMM yyyy')}</span>
        </div>
        <div class="amount">${proposal.currency === 'INR' ? '₹' : '$'}${Number(proposal.amount).toLocaleString()}</div>
        ${Object.entries(sections).map(([key, val]) => `
          <h2>${key}</h2>
          <div class="section-content">${val}</div>
        `).join('')}
        <div class="footer">Generated on ${format(new Date(), 'dd MMM yyyy, HH:mm')}</div>
      </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  const previewProposal = proposals.find(p => p.id === previewId);

  return (
    <MainLayout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" />
              Proposal Builder
            </h1>
            <p className="text-muted-foreground text-sm">Create, manage and send professional proposals</p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" /> New Proposal</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create Proposal</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Title</Label>
                    <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Website Redesign Proposal" />
                  </div>
                  <div>
                    <Label>Deal ID</Label>
                    <Input value={form.closure_id} onChange={e => setForm(p => ({ ...p, closure_id: e.target.value }))} placeholder="Deal UUID" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Amount</Label>
                    <Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="100000" />
                  </div>
                  <div>
                    <Label>Template</Label>
                    <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TEMPLATES.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="border border-border rounded-lg p-3 space-y-4">
                  <p className="text-sm font-medium text-muted-foreground">Sections</p>
                  {template.sections.map(section => (
                    <div key={section}>
                      <Label className="text-sm">{section}</Label>
                      <Textarea
                        rows={3}
                        value={form.sections[section] || ''}
                        onChange={e => setForm(p => ({ ...p, sections: { ...p.sections, [section]: e.target.value } }))}
                        placeholder={`Enter ${section.toLowerCase()} details...`}
                      />
                    </div>
                  ))}
                </div>

                <Button onClick={handleCreate} disabled={!form.title || !form.closure_id || !form.amount || createProposal.isPending}>
                  {createProposal.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                  Create Proposal
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-bold">{proposals.length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Draft</p><p className="text-2xl font-bold">{proposals.filter(p => p.status === 'draft').length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Sent</p><p className="text-2xl font-bold text-blue-600">{proposals.filter(p => p.status === 'sent').length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Accepted</p><p className="text-2xl font-bold text-green-600">{proposals.filter(p => p.status === 'accepted').length}</p></CardContent></Card>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="grid gap-4">
            {proposals.map(p => (
              <Card key={p.id} className="hover:border-primary/30 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        #{p.proposal_number} • {format(new Date(p.created_at), 'dd MMM yyyy')}
                        • {p.currency === 'INR' ? '₹' : '$'}{Number(p.amount).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={STATUS_COLORS[p.status] || ''} variant="outline">{p.status}</Badge>
                    {p.status === 'draft' && (
                      <Button size="sm" variant="outline" onClick={() => updateProposalStatus.mutate({ id: p.id, status: 'sent' })}>
                        Mark Sent
                      </Button>
                    )}
                    {p.status === 'sent' && (
                      <>
                        <Button size="sm" variant="outline" className="text-green-600" onClick={() => updateProposalStatus.mutate({ id: p.id, status: 'accepted' })}>Accept</Button>
                        <Button size="sm" variant="outline" className="text-destructive" onClick={() => updateProposalStatus.mutate({ id: p.id, status: 'rejected' })}>Reject</Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleGeneratePDF(p)}>
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {proposals.length === 0 && (
              <p className="text-center text-muted-foreground py-12">No proposals yet. Create your first proposal above.</p>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default ProposalBuilder;
