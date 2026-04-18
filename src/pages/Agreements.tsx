import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileText, Plus, Search, Trash2, Loader2, LayoutDashboard,
  ChevronRight, FileCheck2, FileClock, FileX2, FileSignature,
} from 'lucide-react';
import { useAgreements } from '@/hooks/useAgreements';
import { AGREEMENT_TYPE_LABELS, AGREEMENT_CATEGORIES } from '@/lib/agreements/seedTemplates';
import { CreateAgreementWizard } from '@/components/agreements/CreateAgreementWizard';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  sent: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900',
  viewed: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  signed: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  active: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  expired: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900',
  terminated: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900',
};

const Agreements: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const { agreements, isLoading, templates, templatesLoading, deleteAgreement } = useAgreements();

  useEffect(() => {
    if (searchParams.get('new') === '1' && !templatesLoading) {
      setCreateOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, templatesLoading, setSearchParams]);

  const filtered = useMemo(() => {
    let list = agreements;
    if (tab !== 'all') {
      const tplsByCategory = new Set(
        templates.filter(t => t.category === tab).map(t => t.agreement_type)
      );
      list = list.filter(a => tplsByCategory.has(a.agreement_type));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        a.title?.toLowerCase().includes(q) ||
        a.agreement_number?.toLowerCase().includes(q) ||
        a.counterparty_name?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [agreements, tab, search, templates]);

  const stats = useMemo(() => ({
    total: agreements.length,
    draft: agreements.filter(a => a.status === 'draft').length,
    active: agreements.filter(a => a.status === 'active' || a.status === 'signed').length,
    pending: agreements.filter(a => ['sent', 'viewed'].includes(a.status)).length,
  }), [agreements]);

  const statCards = [
    { label: 'Total', value: stats.total, icon: FileText, tone: 'text-slate-700 dark:text-slate-200', ring: 'bg-slate-100 dark:bg-slate-800' },
    { label: 'Draft', value: stats.draft, icon: FileX2, tone: 'text-slate-600 dark:text-slate-300', ring: 'bg-slate-100 dark:bg-slate-800' },
    { label: 'Pending Signature', value: stats.pending, icon: FileClock, tone: 'text-amber-600', ring: 'bg-amber-100 dark:bg-amber-950/40' },
    { label: 'Active / Signed', value: stats.active, icon: FileCheck2, tone: 'text-emerald-600', ring: 'bg-emerald-100 dark:bg-emerald-950/40' },
  ];

  return (
    <MainLayout>
      {/* Full-height column: sticky header + scrollable body */}
      <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 md:-m-6">
        {/* Sticky toolbar */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
          <div className="px-4 md:px-6 pt-5 pb-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <span>Legal & Compliance</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-foreground font-medium">All Agreements</span>
                </div>
                <h1 className="text-[22px] font-semibold tracking-tight flex items-center gap-2">
                  <FileSignature className="h-5 w-5 text-primary" />
                  All Agreements
                </h1>
                <p className="text-xs text-muted-foreground mt-1">
                  AMC, Project, NDA, Vendor, Partnership & Investor agreements with branded PDF export.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate('/agreements')}>
                  <LayoutDashboard className="h-4 w-4 mr-2" /> Dashboard
                </Button>
                <Button size="sm" onClick={() => setCreateOpen(true)} disabled={templatesLoading}>
                  <Plus className="h-4 w-4 mr-2" /> New Agreement
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 md:px-6 py-5 space-y-5 max-w-[1400px] mx-auto w-full">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {statCards.map(s => (
                <Card key={s.label} className="border-border/60 shadow-sm hover:shadow transition-shadow">
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', s.ring)}>
                      <s.icon className={cn('h-5 w-5', s.tone)} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        {s.label}
                      </div>
                      <div className={cn('text-2xl font-bold leading-tight', s.tone)}>{s.value}</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title, number, or counterparty..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-10 bg-background"
                />
              </div>
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="h-10">
                  <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
                  {AGREEMENT_CATEGORIES.map(cat => (
                    <TabsTrigger key={cat} value={cat} className="text-xs">{cat}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            {/* List header (table-like) */}
            <Card className="border-border/60 shadow-sm overflow-hidden">
              <div className="hidden md:grid grid-cols-[1fr_140px_120px_140px_60px] gap-4 px-4 py-2.5 bg-muted/40 border-b text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                <div>Agreement</div>
                <div>Number</div>
                <div>Status</div>
                <div>Created</div>
                <div className="text-right">Actions</div>
              </div>

              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="text-center py-20 text-muted-foreground">
                    <div className="mx-auto h-14 w-14 rounded-full bg-muted flex items-center justify-center mb-3">
                      <FileText className="h-7 w-7 opacity-50" />
                    </div>
                    <p className="font-semibold text-foreground">No agreements yet</p>
                    <p className="text-sm mt-1">Click "New Agreement" to create one from a template.</p>
                    <Button size="sm" className="mt-4" onClick={() => setCreateOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" /> New Agreement
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y">
                    {filtered.map(a => (
                      <div
                        key={a.id}
                        className="md:grid md:grid-cols-[1fr_140px_120px_140px_60px] md:gap-4 md:items-center flex items-start gap-3 px-4 py-3.5 hover:bg-muted/40 cursor-pointer transition-colors group"
                        onClick={() => navigate(`/agreements/${a.id}`)}
                      >
                        {/* Title cell */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
                            <FileText className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm truncate text-foreground">{a.title}</div>
                            <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                              <span className="truncate">
                                {AGREEMENT_TYPE_LABELS[a.agreement_type as keyof typeof AGREEMENT_TYPE_LABELS] || a.agreement_type}
                              </span>
                              {a.counterparty_name && (
                                <>
                                  <span className="text-border">•</span>
                                  <span className="truncate">{a.counterparty_name}</span>
                                </>
                              )}
                              {a.contract_value && (
                                <>
                                  <span className="text-border">•</span>
                                  <span className="font-medium text-foreground/80">
                                    ₹{Number(a.contract_value).toLocaleString('en-IN')}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Number */}
                        <div className="hidden md:block">
                          <Badge variant="outline" className="font-mono text-[11px] font-medium">
                            {a.agreement_number}
                          </Badge>
                        </div>

                        {/* Status */}
                        <div className="hidden md:block">
                          <span className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium capitalize',
                            STATUS_STYLES[a.status] || 'bg-muted text-muted-foreground'
                          )}>
                            {a.status}
                          </span>
                        </div>

                        {/* Created */}
                        <div className="hidden md:block text-xs text-muted-foreground">
                          {format(new Date(a.created_at), 'dd MMM yyyy')}
                        </div>

                        {/* Actions */}
                        <div className="hidden md:flex justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm('Delete this agreement?')) deleteAgreement.mutate(a.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                          </Button>
                        </div>

                        {/* Mobile-only meta + delete */}
                        <div className="md:hidden flex flex-col items-end gap-1.5">
                          <Badge variant="outline" className="font-mono text-[10px]">{a.agreement_number}</Badge>
                          <span className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium capitalize',
                            STATUS_STYLES[a.status] || 'bg-muted text-muted-foreground'
                          )}>
                            {a.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>

              {!isLoading && filtered.length > 0 && (
                <div className="px-4 py-2.5 border-t bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
                  <span>
                    Showing <span className="font-semibold text-foreground">{filtered.length}</span> of{' '}
                    <span className="font-semibold text-foreground">{agreements.length}</span> agreements
                  </span>
                  <span className="hidden md:inline">Click any row to open the document workspace</span>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      <CreateAgreementWizard
        open={createOpen}
        onOpenChange={setCreateOpen}
        templates={templates}
      />
    </MainLayout>
  );
};

export default Agreements;
