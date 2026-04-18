import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Plus, Search, Trash2, Loader2, LayoutDashboard } from 'lucide-react';
import { useAgreements } from '@/hooks/useAgreements';
import { AGREEMENT_TYPE_LABELS, AGREEMENT_CATEGORIES } from '@/lib/agreements/seedTemplates';
import { CreateAgreementWizard } from '@/components/agreements/CreateAgreementWizard';
import { format } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  viewed: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  signed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  active: 'bg-primary/10 text-primary',
  expired: 'bg-destructive/10 text-destructive',
  terminated: 'bg-destructive/10 text-destructive',
};

const Agreements: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const { agreements, isLoading, templates, templatesLoading, deleteAgreement } = useAgreements();

  // Auto-open wizard when navigated with ?new=1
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

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">All Agreements</h1>
            <p className="text-sm text-muted-foreground">
              AMC, Project, NDA, Vendor, Partnership & Investor agreements with branded PDF export.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/agreements')}>
              <LayoutDashboard className="h-4 w-4 mr-2" /> Dashboard
            </Button>
            <Button onClick={() => setCreateOpen(true)} disabled={templatesLoading}>
              <Plus className="h-4 w-4 mr-2" /> New Agreement
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: stats.total, color: 'text-foreground' },
            { label: 'Draft', value: stats.draft, color: 'text-muted-foreground' },
            { label: 'Pending Signature', value: stats.pending, color: 'text-amber-600' },
            { label: 'Active / Signed', value: stats.active, color: 'text-emerald-600' },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">{s.label}</div>
                <div className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</div>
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
              className="pl-9"
            />
          </div>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              {AGREEMENT_CATEGORIES.map(cat => (
                <TabsTrigger key={cat} value={cat}>{cat}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* List */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No agreements yet</p>
                <p className="text-sm mt-1">Click "New Agreement" to create one from a template.</p>
              </div>
            ) : (
              <div className="divide-y">
                {filtered.map(a => (
                  <div
                    key={a.id}
                    className="p-4 flex items-center gap-4 hover:bg-muted/50 cursor-pointer transition"
                    onClick={() => navigate(`/agreements/${a.id}`)}
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold truncate">{a.title}</span>
                        <Badge variant="outline" className="font-mono text-xs">{a.agreement_number}</Badge>
                        <Badge className={STATUS_COLORS[a.status] || 'bg-muted'}>{a.status}</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
                        <span>{AGREEMENT_TYPE_LABELS[a.agreement_type as keyof typeof AGREEMENT_TYPE_LABELS] || a.agreement_type}</span>
                        {a.counterparty_name && <span>· {a.counterparty_name}</span>}
                        {a.contract_value && <span>· ₹{Number(a.contract_value).toLocaleString('en-IN')}</span>}
                        <span>· Created {format(new Date(a.created_at), 'dd MMM yyyy')}</span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Delete this agreement?')) deleteAgreement.mutate(a.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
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
