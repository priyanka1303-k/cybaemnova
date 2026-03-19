import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { useProposals } from '@/hooks/useInvoices';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { supabase } from '@/integrations/supabase/client';
import { FileText, Plus, Download, Eye, Loader2, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { openProposalPdf, printProposalPdf, type ProposalPdfConfig } from '@/lib/proposalPdfGenerator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-500/10 text-blue-600 border-blue-200',
  accepted: 'bg-green-500/10 text-green-600 border-green-200',
  rejected: 'bg-destructive/10 text-destructive',
};

const TEMPLATE_DEFAULTS: Record<string, { name: string; sections: Record<string, string> }> = {
  standard: {
    name: 'Standard Proposal',
    sections: {
      'Executive Summary': 'We are pleased to present this proposal for your consideration. Our team brings extensive expertise and a proven track record of delivering high-quality solutions tailored to your business needs.',
      'Scope of Work': '• Requirement analysis and discovery\n• Solution design and architecture\n• Development and implementation\n• Testing and quality assurance\n• Deployment and go-live support\n• Post-launch support (30 days)',
      'Timeline': 'Phase 1: Discovery & Planning — 1 week\nPhase 2: Design & Development — 3 weeks\nPhase 3: Testing & QA — 1 week\nPhase 4: Deployment & Handover — 1 week\n\nTotal estimated duration: 6 weeks',
      'Pricing': 'The total investment for this project is outlined below. Payment terms are flexible and can be discussed further.',
      'Terms & Conditions': '• 50% advance payment upon acceptance\n• 50% upon project completion and sign-off\n• Proposal valid for 30 days from the date of issue\n• Any change requests beyond the agreed scope will be quoted separately',
    },
  },
  web_dev: {
    name: 'Web Development',
    sections: {
      'Project Overview': 'This proposal covers the design and development of a modern, responsive web application built with the latest technologies to ensure performance, scalability, and an exceptional user experience.',
      'Tech Stack': '• Frontend: React.js / Next.js with TypeScript\n• Styling: Tailwind CSS with custom design system\n• Backend: Node.js / Supabase\n• Database: PostgreSQL\n• Hosting: Cloud deployment (AWS/Vercel)',
      'Features': '• Responsive design (mobile, tablet, desktop)\n• User authentication and role-based access\n• Dashboard with analytics\n• Content management system\n• API integrations\n• SEO optimization',
      'Design Approach': 'We follow a user-centered design process:\n1. Wireframes and information architecture\n2. High-fidelity mockups in Figma\n3. Client review and iteration\n4. Pixel-perfect implementation',
      'Milestones': 'Milestone 1: Wireframes & Design (Week 1-2)\nMilestone 2: Core Development (Week 3-5)\nMilestone 3: Integration & Testing (Week 6-7)\nMilestone 4: Launch & Support (Week 8)',
      'Pricing': 'Development costs are structured per milestone to ensure transparency and alignment at every stage.',
      'Support & Maintenance': '• 30-day warranty period post-launch\n• Bug fixes and minor adjustments included\n• Optional monthly maintenance retainer available\n• 24-hour response time for critical issues',
    },
  },
  saas: {
    name: 'SaaS Implementation',
    sections: {
      'Business Needs': 'Based on our initial discussion, your organization requires a scalable cloud-based solution to streamline operations, improve team collaboration, and gain real-time insights into business performance.',
      'Solution Overview': 'Our SaaS platform provides:\n• Cloud-hosted solution with 99.9% uptime SLA\n• Multi-tenant architecture with data isolation\n• Real-time dashboards and reporting\n• API-first architecture for seamless integrations\n• Mobile-responsive interface',
      'Implementation Plan': 'Week 1-2: Environment setup and data migration\nWeek 3-4: Configuration and customization\nWeek 5: User acceptance testing\nWeek 6: Go-live and parallel run\nWeek 7-8: Stabilization and optimization',
      'Training': '• Admin training (2 sessions, 2 hours each)\n• End-user training (3 sessions, 1.5 hours each)\n• Training documentation and video guides\n• Dedicated support channel during onboarding',
      'Pricing Tiers': 'Starter: Up to 10 users\nProfessional: Up to 50 users\nEnterprise: Unlimited users\n\nAll tiers include setup, training, and first-year support.',
      'SLA': '• 99.9% platform uptime guarantee\n• 4-hour response time for critical issues\n• 24-hour response for standard requests\n• Monthly performance reports',
      'Terms': '• Annual subscription with monthly billing option\n• 30-day free trial available\n• Data export available at any time\n• 90-day notice for cancellation',
    },
  },
  marketing: {
    name: 'Marketing Campaign',
    sections: {
      'Objectives': '• Increase brand awareness by 40% in target market\n• Generate 500+ qualified leads per quarter\n• Achieve 15% improvement in conversion rates\n• Build a strong social media presence across key platforms',
      'Strategy': 'Our integrated marketing approach combines:\n• Content marketing and thought leadership\n• Performance-driven digital advertising\n• Social media engagement and community building\n• Email nurture campaigns\n• Strategic partnerships and PR',
      'Channels': '• Google Ads (Search + Display)\n• LinkedIn Ads (B2B targeting)\n• Instagram & Facebook\n• Email marketing\n• Content/blog SEO\n• Webinars and events',
      'Content Plan': 'Monthly deliverables:\n• 8 social media posts per platform\n• 4 blog articles (SEO-optimized)\n• 2 email newsletters\n• 1 case study or whitepaper\n• 1 video/infographic',
      'Budget Breakdown': 'Ad Spend: 40%\nContent Creation: 25%\nTools & Technology: 10%\nManagement & Strategy: 25%',
      'KPIs': '• Website traffic and engagement metrics\n• Lead generation volume and quality\n• Cost per lead (CPL) and cost per acquisition (CPA)\n• Social media follower growth and engagement rate\n• Email open rates and click-through rates',
      'Timeline': 'Month 1: Strategy finalization and setup\nMonth 2-3: Launch and initial optimization\nMonth 4-6: Scale and refine\n\nQuarterly reviews with detailed performance reports.',
    },
  },
};

const ProposalBuilder: React.FC = () => {
  const { proposals, isLoading, createProposal, updateProposalStatus } = useProposals();
  const { companyInfo } = useOrganizationSettings();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('standard');
  const [form, setForm] = useState({
    closure_id: '', title: '', amount: '', currency: 'INR',
    clientName: '', clientCompany: '', clientEmail: '', clientPhone: '', clientAddress: '',
    sections: { ...TEMPLATE_DEFAULTS.standard.sections },
  });

  // Fetch deals for the dropdown
  const { data: deals = [] } = useQuery({
    queryKey: ['deals-for-proposals'],
    queryFn: async () => {
      const { data } = await supabase
        .from('closures')
        .select('id, deal_number, business_name, amount, client_email, mobile')
        .eq('is_archived', false)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(100);
      return data || [];
    },
  });

  // When template changes, load its default data
  useEffect(() => {
    const tmpl = TEMPLATE_DEFAULTS[selectedTemplate];
    if (tmpl) {
      setForm(prev => ({ ...prev, sections: { ...tmpl.sections } }));
    }
  }, [selectedTemplate]);

  // When deal is selected, auto-fill client info
  const handleDealChange = (dealId: string) => {
    setForm(prev => ({ ...prev, closure_id: dealId === 'none' ? '' : dealId }));
    if (dealId !== 'none') {
      const deal = deals.find((d: any) => d.id === dealId);
      if (deal) {
        setForm(prev => ({
          ...prev,
          closure_id: dealId,
          clientCompany: (deal as any).business_name || prev.clientCompany,
          clientEmail: (deal as any).client_email || prev.clientEmail,
          clientPhone: (deal as any).mobile || prev.clientPhone,
        }));
      }
    }
  };

  const handleCreate = async () => {
    await createProposal.mutateAsync({
      closure_id: form.closure_id || undefined as any,
      title: form.title,
      amount: Number(form.amount),
      currency: form.currency,
      content: {
        template: selectedTemplate,
        sections: form.sections,
        client: {
          name: form.clientName,
          company: form.clientCompany,
          email: form.clientEmail,
          phone: form.clientPhone,
          address: form.clientAddress,
        },
      },
    });
    setShowCreate(false);
    setForm({
      closure_id: '', title: '', amount: '', currency: 'INR',
      clientName: '', clientCompany: '', clientEmail: '', clientPhone: '', clientAddress: '',
      sections: { ...TEMPLATE_DEFAULTS.standard.sections },
    });
    setSelectedTemplate('standard');
  };

  const buildPdfConfig = (proposal: any): ProposalPdfConfig => {
    const content = proposal.content || {};
    const client = content.client || {};
    return {
      companyName: companyInfo?.name || 'Company',
      companyLogo: companyInfo?.logo_url || undefined,
      proposalNumber: proposal.proposal_number,
      proposalTitle: proposal.title,
      createdAt: proposal.created_at,
      currency: proposal.currency || 'INR',
      amount: Number(proposal.amount),
      status: proposal.status,
      clientName: client.name || '',
      clientCompany: client.company || '',
      clientEmail: client.email || '',
      clientPhone: client.phone || '',
      clientAddress: client.address || '',
      sections: content.sections || {},
      primaryColor: '#1e3a5f',
    };
  };

  const sectionKeys = Object.keys(TEMPLATE_DEFAULTS[selectedTemplate]?.sections || {});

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
              <DialogHeader>
                <DialogTitle>Create Proposal</DialogTitle>
                <DialogDescription>Fill in proposal details and select a template to get started.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {/* Proposal basics */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Proposal Title *</Label>
                    <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="CRM Implementation Proposal" />
                  </div>
                  <div>
                    <Label>Template</Label>
                    <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(TEMPLATE_DEFAULTS).map(([id, t]) => (
                          <SelectItem key={id} value={id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>Amount *</Label>
                    <Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="100000" />
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR (₹)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Link to Deal</Label>
                    <Select value={form.closure_id || 'none'} onValueChange={handleDealChange}>
                      <SelectTrigger><SelectValue placeholder="No deal linked" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No deal linked</SelectItem>
                        {deals.map((d: any) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.business_name} {d.deal_number ? `(#${d.deal_number})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Client Details */}
                <div className="border border-border rounded-lg p-3 space-y-3">
                  <p className="text-sm font-medium text-muted-foreground">Client Details (appears on PDF)</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Contact Person</Label>
                      <Input value={form.clientName} onChange={e => setForm(p => ({ ...p, clientName: e.target.value }))} placeholder="John Doe" />
                    </div>
                    <div>
                      <Label className="text-xs">Company Name</Label>
                      <Input value={form.clientCompany} onChange={e => setForm(p => ({ ...p, clientCompany: e.target.value }))} placeholder="Acme Corp" />
                    </div>
                    <div>
                      <Label className="text-xs">Email</Label>
                      <Input value={form.clientEmail} onChange={e => setForm(p => ({ ...p, clientEmail: e.target.value }))} placeholder="john@acme.com" />
                    </div>
                    <div>
                      <Label className="text-xs">Phone</Label>
                      <Input value={form.clientPhone} onChange={e => setForm(p => ({ ...p, clientPhone: e.target.value }))} placeholder="+91 98765 43210" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Address</Label>
                    <Input value={form.clientAddress} onChange={e => setForm(p => ({ ...p, clientAddress: e.target.value }))} placeholder="123 Business Park, City" />
                  </div>
                </div>

                {/* Template Sections */}
                <div className="border border-border rounded-lg p-3 space-y-4">
                  <p className="text-sm font-medium text-muted-foreground">Proposal Sections — edit as needed</p>
                  {sectionKeys.map(section => (
                    <div key={section}>
                      <Label className="text-sm">{section}</Label>
                      <Textarea
                        rows={4}
                        value={form.sections[section] || ''}
                        onChange={e => setForm(p => ({ ...p, sections: { ...p.sections, [section]: e.target.value } }))}
                        placeholder={`Enter ${section.toLowerCase()} details...`}
                      />
                    </div>
                  ))}
                </div>

                <Button onClick={handleCreate} disabled={!form.title || !form.amount || createProposal.isPending} className="w-full">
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
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="outline">
                          <FileText className="h-4 w-4 mr-1" /> PDF
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openProposalPdf(buildPdfConfig(p))}>
                          <Eye className="h-4 w-4 mr-2" /> Preview
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => printProposalPdf(buildPdfConfig(p))}>
                          <Printer className="h-4 w-4 mr-2" /> Print / Download
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
