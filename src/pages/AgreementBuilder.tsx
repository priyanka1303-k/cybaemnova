import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  ChevronLeft, Download, Lock, Loader2, Save, Eye, Edit3, Share2,
  Users, Server, ArrowUp, PanelLeft, PanelRight, FileSignature, Stamp, ChevronDown,
  FileText, FileType2, Code2, Settings2,
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ExportAgreementDialog } from '@/components/agreements/ExportAgreementDialog';
import { exportDocx, exportHtml, exportPdf, exportTxt, DEFAULT_PAGE_SETUP, type ExportFormat } from '@/lib/agreements/exportFormats';
import { useAgreement } from '@/hooks/useAgreements';
import { useCompanyProfile, resolveCompanyAddress } from '@/hooks/useCompanyProfile';
import { generateAgreementPdf } from '@/lib/agreements/generatePdf';
import { renderTemplate, bodyToHtml } from '@/lib/agreements/renderTemplate';
import { useToast } from '@/hooks/use-toast';
import { AGREEMENT_TYPE_LABELS } from '@/lib/agreements/seedTemplates';
import { ShareAgreementDialog } from '@/components/agreements/ShareAgreementDialog';
import { SignersPanel } from '@/components/agreements/SignersPanel';
import { AssetCoveragePanel } from '@/components/agreements/AssetCoveragePanel';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { FinancialsSidePanel } from '@/components/agreements/FinancialsSidePanel';
import { EditAgreementModal } from '@/components/agreements/EditAgreementModal';

const STATUSES = ['draft', 'sent', 'viewed', 'signed', 'active', 'expired', 'terminated'];

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  sent: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
  viewed: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  signed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  active: 'bg-primary/10 text-primary border-primary/20',
  expired: 'bg-destructive/10 text-destructive border-destructive/20',
  terminated: 'bg-destructive/10 text-destructive border-destructive/20',
};

type ViewTab = 'document' | 'assets' | 'signers';

const AgreementBuilder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { agreement, sections, isLoading, updateAgreement, updateSection } = useAgreement(id);
  const { profile: company } = useCompanyProfile();

  const [editedBodies, setEditedBodies] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportDefault, setExportDefault] = useState<ExportFormat>('pdf');
  const [editMode, setEditMode] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [tab, setTab] = useState<ViewTab>('document');

  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Scroll handlers
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      setShowBackToTop(el.scrollTop > 400);
      // Active section detection
      let current: string | null = null;
      for (const s of sections) {
        const node = sectionRefs.current[s.id];
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        const containerTop = el.getBoundingClientRect().top;
        if (rect.top - containerTop <= 120) current = s.id;
      }
      if (current) setActiveSection(current);
    };
    el.addEventListener('scroll', onScroll);
    onScroll();
    return () => el.removeEventListener('scroll', onScroll);
  }, [sections]);

  const variables: Record<string, any> = useMemo(() => ({
    company_legal_name: company?.legal_name || company?.company_name || 'Your Company',
    company_name: company?.company_name || '',
    company_address: resolveCompanyAddress(company) || '',
    company_email: company?.primary_email || '',
    company_phone: company?.primary_phone || '',
    company_website: company?.website || '',
    company_gstin: company?.gst_number || '',
    company_cin: company?.cin_number || '',
    company_pan: company?.pan_number || '',
    counterparty_legal_name: agreement?.counterparty_legal_name || agreement?.counterparty_name || '',
    counterparty_address: (agreement as any)?.counterparty_address || '',
    effective_date: agreement?.effective_date || '',
    contract_value: agreement?.contract_value ? `₹${Number(agreement.contract_value).toLocaleString('en-IN')}` : '',
    governing_law: (agreement as any)?.governing_law || 'India',
    jurisdiction: (agreement as any)?.jurisdiction || 'Hyderabad, Telangana',
    ...(agreement?.variables || {}),
  }), [agreement, company]);

  if (isLoading || !agreement) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MainLayout>
    );
  }

  const hasUnsaved = Object.keys(editedBodies).length > 0;

  const handleSaveSection = async (sectionId: string) => {
    const body = editedBodies[sectionId];
    if (body === undefined) return;
    setSavingId(sectionId);
    try {
      await updateSection.mutateAsync({ sectionId, body });
      setEditedBodies(prev => {
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAll = async () => {
    for (const [sid, body] of Object.entries(editedBodies)) {
      await updateSection.mutateAsync({ sectionId: sid, body });
    }
    setEditedBodies({});
    toast({ title: 'All changes saved' });
  };

  const mergedSections = () => sections.map(s => editedBodies[s.id] !== undefined
    ? { ...s, section_body: editedBodies[s.id] }
    : s
  );

  const handleQuickExport = (fmt: ExportFormat) => {
    try {
      const sects = mergedSections();
      if (fmt === 'pdf')  return exportPdf({ agreement, sections: sects, company, pageSetup: DEFAULT_PAGE_SETUP });
      if (fmt === 'docx') return exportDocx({ agreement, sections: sects, company, pageSetup: DEFAULT_PAGE_SETUP });
      if (fmt === 'html') return exportHtml({ agreement, sections: sects, company, pageSetup: DEFAULT_PAGE_SETUP });
      if (fmt === 'txt')  return exportTxt({ agreement, sections: sects, company });
    } catch (e: any) {
      toast({ title: 'Export failed', description: e.message, variant: 'destructive' });
    }
  };

  const openExportDialog = (fmt: ExportFormat = 'pdf') => {
    setExportDefault(fmt);
    setExportOpen(true);
  };

  const scrollToSection = (sectionId: string) => {
    const node = sectionRefs.current[sectionId];
    const container = scrollRef.current;
    if (!node || !container) return;
    const top = node.offsetTop - 24;
    container.scrollTo({ top, behavior: 'smooth' });
  };

  const scrollToTop = () => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

  const mainSections = sections.filter(s => !s.is_annexure);
  const annexures = sections.filter(s => s.is_annexure);

  return (
    <MainLayout>
      {/* Sticky Top Toolbar */}
      <div className="sticky top-0 z-30 -mx-4 md:-mx-6 px-4 md:px-6 py-3 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Button variant="ghost" size="icon" onClick={() => navigate('/agreements/list')} className="shrink-0">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setLeftOpen(v => !v)} className="shrink-0 hidden md:inline-flex">
                  <PanelLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Toggle sections</TooltipContent>
            </Tooltip>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base md:text-lg font-semibold truncate">{agreement.title}</h1>
                <Badge variant="outline" className="font-mono text-[10px]">{agreement.agreement_number}</Badge>
                <Badge className={cn('border text-xs capitalize', STATUS_COLORS[agreement.status] || 'bg-muted')}>
                  {agreement.status}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {AGREEMENT_TYPE_LABELS[agreement.agreement_type as keyof typeof AGREEMENT_TYPE_LABELS] || agreement.agreement_type}
                {agreement.counterparty_name && <> · {agreement.counterparty_name}</>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select value={agreement.status} onValueChange={(v) => updateAgreement.mutate({ status: v } as any)}>
              <SelectTrigger className="w-32 h-9 hidden sm:flex"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button
              variant={editMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setEditMode(v => !v)}
            >
              {editMode ? <Eye className="h-4 w-4 mr-1.5" /> : <Edit3 className="h-4 w-4 mr-1.5" />}
              {editMode ? 'View' : 'Edit'}
            </Button>
            {editMode && hasUnsaved && (
              <Button size="sm" onClick={handleSaveAll}>
                <Save className="h-4 w-4 mr-1.5" /> Save all
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
              <Share2 className="h-4 w-4 mr-1.5" /> Share
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm">
                  <Download className="h-4 w-4 mr-1.5" /> Export
                  <ChevronDown className="h-3.5 w-3.5 ml-1 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-xs">Quick export</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => handleQuickExport('pdf')}>
                  <Download className="h-4 w-4 mr-2" /> PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleQuickExport('docx')}>
                  <FileType2 className="h-4 w-4 mr-2" /> Word (.docx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleQuickExport('html')}>
                  <Code2 className="h-4 w-4 mr-2" /> HTML
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleQuickExport('txt')}>
                  <FileText className="h-4 w-4 mr-2" /> Plain text
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => openExportDialog('pdf')}>
                  <Settings2 className="h-4 w-4 mr-2" /> Page setup & options…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setRightOpen(v => !v)} className="shrink-0 hidden md:inline-flex">
                  <PanelRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Toggle properties</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Tab strip */}
        <div className="flex items-center gap-1 mt-3 -mb-1">
          {[
            { k: 'document' as const, label: 'Document', icon: Edit3 },
            { k: 'assets' as const, label: 'Assets & Coverage', icon: Server },
            { k: 'signers' as const, label: 'Signers', icon: Users },
          ].map(t => (
            <button
              key={t.k}
              onClick={() => setTab(t.k)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                tab === t.k
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'document' ? (
        <div className="flex gap-0 h-[calc(100vh-9rem)] -mx-4 md:-mx-6">
          {/* LEFT: Section Navigator */}
          {leftOpen && (
            <aside className="hidden md:flex flex-col w-64 border-r border-border bg-muted/20 shrink-0">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Sections</p>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                {mainSections.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => scrollToSection(s.id)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-start gap-2 group',
                      activeSection === s.id
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-foreground/70 hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <span className="text-[11px] font-mono text-muted-foreground mt-0.5 shrink-0 w-6">
                      {idx + 1}.
                    </span>
                    <span className="line-clamp-2 leading-tight">{s.section_title}</span>
                    {s.is_locked && <Lock className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />}
                  </button>
                ))}
                {annexures.length > 0 && (
                  <>
                    <div className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Annexures
                    </div>
                    {annexures.map((s, idx) => (
                      <button
                        key={s.id}
                        onClick={() => scrollToSection(s.id)}
                        className={cn(
                          'w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-start gap-2',
                          activeSection === s.id
                            ? 'bg-primary/10 text-primary font-medium'
                            : 'text-foreground/70 hover:bg-muted hover:text-foreground'
                        )}
                      >
                        <span className="text-[11px] font-mono text-muted-foreground mt-0.5 shrink-0 w-6">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="line-clamp-2 leading-tight">{s.section_title}</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </aside>
          )}

          {/* CENTER: Document */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto bg-slate-100 dark:bg-muted/30 relative scroll-smooth">
            <div className="max-w-[850px] mx-auto py-8 px-4">
              {/* Document page */}
              <article className="bg-white dark:bg-card text-slate-900 dark:text-foreground shadow-xl rounded-sm border border-border/50">
                {/* Document header */}
                <header className="px-12 pt-12 pb-6 border-b border-slate-200 dark:border-border text-center">
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-slate-500 mb-2">
                    {AGREEMENT_TYPE_LABELS[agreement.agreement_type as keyof typeof AGREEMENT_TYPE_LABELS] || agreement.agreement_type}
                  </p>
                  <h1 className="text-2xl md:text-3xl font-serif font-bold text-slate-900 dark:text-foreground leading-tight">
                    {agreement.title}
                  </h1>
                  <p className="text-xs text-slate-500 mt-3 font-mono">
                    {agreement.agreement_number}
                    {agreement.effective_date && <> · Effective {format(new Date(agreement.effective_date), 'dd MMMM yyyy')}</>}
                  </p>
                </header>

                {/* Sections */}
                <div className="px-12 py-10 space-y-8 font-serif text-[14px] leading-[1.7] text-slate-800 dark:text-foreground/90 text-justify">
                  {mainSections.map((s, idx) => (
                    <section
                      key={s.id}
                      ref={(el) => { sectionRefs.current[s.id] = el; }}
                      className="scroll-mt-6"
                    >
                      <h2 className="text-base md:text-lg font-semibold font-sans text-slate-900 dark:text-foreground mb-3 flex items-center gap-2 not-italic">
                        <span className="text-primary font-mono text-sm">{idx + 1}.0</span>
                        {s.section_title}
                        {s.is_locked && (
                          <Lock className="h-3 w-3 text-muted-foreground" />
                        )}
                      </h2>
                      <SectionBody
                        section={s}
                        edited={editedBodies[s.id]}
                        editable={editMode && !s.is_locked}
                        variables={variables}
                        onChange={(body) => setEditedBodies(prev => ({ ...prev, [s.id]: body }))}
                        onSave={() => handleSaveSection(s.id)}
                        saving={savingId === s.id}
                      />
                    </section>
                  ))}

                  {/* Signature block */}
                  <section className="pt-8 mt-12 border-t border-slate-200 dark:border-border">
                    <h2 className="text-base font-semibold font-sans text-slate-900 dark:text-foreground mb-6 not-italic">
                      In Witness Whereof
                    </h2>
                    <p className="mb-8 text-[13px]">
                      The Parties hereto have executed this Agreement on the date first written above.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <SignatureBlock
                        label="For the Service Provider"
                        name={variables.company_legal_name}
                        address={variables.company_address}
                      />
                      <SignatureBlock
                        label="For the Client"
                        name={variables.counterparty_legal_name || agreement.counterparty_name || '—'}
                        address={variables.counterparty_address}
                      />
                    </div>
                  </section>

                  {/* Annexures */}
                  {annexures.map((s, idx) => (
                    <section
                      key={s.id}
                      ref={(el) => { sectionRefs.current[s.id] = el; }}
                      className="scroll-mt-6 pt-8 mt-8 border-t border-slate-200 dark:border-border"
                    >
                      <h2 className="text-base font-semibold font-sans text-slate-900 dark:text-foreground mb-3 flex items-center gap-2 not-italic">
                        <Badge variant="outline" className="text-[10px] font-mono">Annexure {String.fromCharCode(65 + idx)}</Badge>
                        {s.section_title}
                      </h2>
                      <SectionBody
                        section={s}
                        edited={editedBodies[s.id]}
                        editable={editMode && !s.is_locked}
                        variables={variables}
                        onChange={(body) => setEditedBodies(prev => ({ ...prev, [s.id]: body }))}
                        onSave={() => handleSaveSection(s.id)}
                        saving={savingId === s.id}
                      />
                    </section>
                  ))}
                </div>

                {/* Footer */}
                <footer className="px-12 py-4 border-t border-slate-200 dark:border-border text-center text-[10px] font-mono text-slate-400">
                  {agreement.agreement_number} · Page bottom
                </footer>
              </article>
            </div>

            {/* Back to top */}
            {showBackToTop && (
              <Button
                size="icon"
                onClick={scrollToTop}
                className="fixed bottom-6 right-6 md:absolute md:bottom-6 md:right-6 rounded-full shadow-lg h-10 w-10 z-10"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* RIGHT: Properties */}
          {rightOpen && (
            <aside className="hidden lg:flex flex-col w-72 border-l border-border bg-background shrink-0 overflow-y-auto">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Properties</p>
              </div>
              <div className="p-4 space-y-4">
                <Field label="Title">
                  <Input
                    defaultValue={agreement.title}
                    onBlur={(e) => e.target.value !== agreement.title && updateAgreement.mutate({ title: e.target.value } as any)}
                    className="h-8 text-sm"
                  />
                </Field>
                <Field label="Counterparty">
                  <Input
                    defaultValue={agreement.counterparty_name || ''}
                    onBlur={(e) => updateAgreement.mutate({ counterparty_name: e.target.value } as any)}
                    className="h-8 text-sm"
                  />
                </Field>
                <Field label="Legal Name">
                  <Input
                    defaultValue={agreement.counterparty_legal_name || ''}
                    onBlur={(e) => updateAgreement.mutate({ counterparty_legal_name: e.target.value } as any)}
                    className="h-8 text-sm"
                  />
                </Field>
                <Field label="Email">
                  <Input
                    type="email"
                    defaultValue={agreement.counterparty_email || ''}
                    onBlur={(e) => updateAgreement.mutate({ counterparty_email: e.target.value } as any)}
                    className="h-8 text-sm"
                  />
                </Field>
                <Field label="Contract Value (₹)">
                  <Input
                    type="number"
                    defaultValue={agreement.contract_value || ''}
                    onBlur={(e) => updateAgreement.mutate({ contract_value: e.target.value ? Number(e.target.value) : null } as any)}
                    className="h-8 text-sm"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Effective">
                    <Input
                      type="date"
                      defaultValue={agreement.effective_date || ''}
                      onBlur={(e) => updateAgreement.mutate({ effective_date: e.target.value || null } as any)}
                      className="h-8 text-xs"
                    />
                  </Field>
                  <Field label="End">
                    <Input
                      type="date"
                      defaultValue={agreement.end_date || ''}
                      onBlur={(e) => updateAgreement.mutate({ end_date: e.target.value || null } as any)}
                      className="h-8 text-xs"
                    />
                  </Field>
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Quick Actions</p>
                  <div className="space-y-1.5">
                    <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setTab('signers')}>
                      <FileSignature className="h-3.5 w-3.5 mr-2" /> Manage Signers
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setTab('assets')}>
                      <Server className="h-3.5 w-3.5 mr-2" /> Assets & Coverage
                    </Button>
                  </div>
                </div>

                {/* Financials, Schedule & Escalation */}
                <div className="pt-4 border-t border-border">
                  <FinancialsSidePanel
                    agreementId={agreement.id}
                    defaultTotalAmount={agreement.contract_value}
                    defaultStartDate={agreement.start_date || agreement.effective_date}
                    defaultEndDate={agreement.end_date}
                  />
                </div>
              </div>
            </aside>
          )}
        </div>
      ) : tab === 'assets' ? (
        <div className="py-6">
          <AssetCoveragePanel agreementId={agreement.id} />
        </div>
      ) : (
        <div className="py-6">
          <SignersPanel agreementId={agreement.id} />
        </div>
      )}

      <ShareAgreementDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        agreementId={agreement.id}
        agreementTitle={agreement.title}
        agreementNumber={agreement.agreement_number}
        defaultEmail={agreement.counterparty_email || undefined}
        defaultName={agreement.counterparty_name || undefined}
      />

      <ExportAgreementDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        agreement={agreement}
        sections={mergedSections()}
        company={company}
        defaultFormat={exportDefault}
      />
    </MainLayout>
  );
};

const SectionBody: React.FC<{
  section: any;
  edited: string | undefined;
  editable: boolean;
  variables: Record<string, any>;
  onChange: (body: string) => void;
  onSave: () => void;
  saving: boolean;
}> = ({ section, edited, editable, variables, onChange, onSave, saving }) => {
  const value = edited !== undefined ? edited : section.section_body;
  const isEdited = edited !== undefined;

  if (editable) {
    return (
      <div className="space-y-2">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={Math.max(4, value.split('\n').length + 1)}
          className="font-mono text-xs leading-relaxed border-primary/30 focus-visible:ring-primary/40 bg-primary/[0.02]"
        />
        {isEdited && (
          <div className="flex justify-end">
            <Button size="sm" onClick={onSave} disabled={saving}>
              {saving ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
              Save section
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="agreement-prose"
      dangerouslySetInnerHTML={{ __html: bodyToHtml(renderTemplate(value, variables)) }}
    />
  );
};

const SignatureBlock: React.FC<{ label: string; name: string; address?: string }> = ({ label, name, address }) => (
  <div className="space-y-3">
    <p className="text-[11px] font-sans font-semibold uppercase tracking-wide text-slate-500 not-italic">{label}</p>
    <div className="h-16 border-b border-slate-400 dark:border-border flex items-end justify-end pb-1 relative">
      <Stamp className="absolute left-0 bottom-1 h-4 w-4 text-slate-300 dark:text-muted-foreground/40" />
      <span className="text-[10px] text-slate-400 italic">Signature</span>
    </div>
    <div className="text-[13px] font-sans not-italic">
      <p className="font-semibold text-slate-900 dark:text-foreground">{name}</p>
      {address && <p className="text-slate-500 text-xs mt-0.5 leading-snug">{address}</p>}
    </div>
    <div className="grid grid-cols-2 gap-3 text-[11px] font-sans not-italic">
      <div>
        <p className="text-slate-400 uppercase tracking-wide text-[9px]">Name</p>
        <div className="border-b border-slate-300 dark:border-border h-5" />
      </div>
      <div>
        <p className="text-slate-400 uppercase tracking-wide text-[9px]">Date</p>
        <div className="border-b border-slate-300 dark:border-border h-5" />
      </div>
    </div>
  </div>
);

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <Label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">{label}</Label>
    <div className="mt-1">{children}</div>
  </div>
);

export default AgreementBuilder;
