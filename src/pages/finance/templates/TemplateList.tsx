import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, Search, Sparkles, Star, Copy, Trash2, Pencil } from 'lucide-react';
import PageHeader from '@/components/finance/ui/PageHeader';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import StatusChip from '@/components/finance/ui/StatusChip';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DOC_TYPES, DOC_THEMES, type FinanceDocType } from '@/lib/finance/docTypes';
import { useTemplates, useUpsertTemplate, useDeleteTemplate } from '@/hooks/useDocumentTemplates';
import { getStarterBlocks } from '@/lib/finance/starterTemplates';

export default function TemplateList() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FinanceDocType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const { data: templates = [], isLoading } = useTemplates(filter === 'all' ? undefined : filter);
  const upsert = useUpsertTemplate();
  const del = useDeleteTemplate();

  const filtered = useMemo(
    () =>
      templates.filter(
        (t) => !search || t.name.toLowerCase().includes(search.toLowerCase())
      ),
    [templates, search]
  );

  const handleCreate = async (form: { name: string; doc_type: FinanceDocType; theme: string; preset: 'blank' | 'starter' }) => {
    const blocks = form.preset === 'starter' ? getStarterBlocks(form.doc_type) : [];
    const created = await upsert.mutateAsync({
      name: form.name,
      doc_type: form.doc_type,
      theme: form.theme,
      layout_json: { blocks },
      status: 'draft',
    });
    setCreateOpen(false);
    navigate(`/finance/templates/${created.doc_type}/${created.id}`);
  };

  return (
    <div className="px-4 md:px-6 py-6 space-y-6">
      <PageHeader
        title="Document Templates"
        subtitle="Design premium, white-label templates for every finance document"
        actions={
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> New Template
          </Button>
        }
      />

      <FinanceCard className="p-3">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates…"
              className="pl-9"
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as FinanceDocType | 'all')}>
            <SelectTrigger className="w-56">
              <SelectValue placeholder="All document types" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value="all">All document types</SelectItem>
              {DOC_TYPES.map((d) => (
                <SelectItem key={d.type} value={d.type}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </FinanceCard>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-56 rounded-xl bg-muted/40 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <FinanceCard className="p-12 text-center">
          <Sparkles className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-lg font-semibold">No templates yet</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Create your first document template to start branding your invoices, quotations and more.
          </p>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Create template
          </Button>
        </FinanceCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tpl) => {
            const meta = DOC_TYPES.find((d) => d.type === tpl.doc_type);
            const theme = DOC_THEMES.find((t) => t.key === tpl.theme);
            return (
              <FinanceCard
                key={tpl.id}
                className="p-0 overflow-hidden flex flex-col group hover:shadow-lg transition-shadow"
              >
                {/* Thumbnail */}
                <div
                  className="h-32 relative flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${theme?.accent ?? '#4F46E5'}11, ${theme?.accent ?? '#4F46E5'}22)`,
                  }}
                >
                  <FileText className="h-10 w-10" style={{ color: theme?.accent }} />
                  {tpl.is_default && (
                    <div className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-semibold">
                      <Star className="h-3 w-3" /> Default
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-semibold truncate">{tpl.name}</h3>
                    <StatusChip status={tpl.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{meta?.label}</p>
                  <p className="text-[11px] text-muted-foreground/70 mt-2">
                    {theme?.label} · v{tpl.version} · {tpl.locale.toUpperCase()}
                  </p>
                  <div className="mt-4 flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 gap-1.5"
                      onClick={() => navigate(`/finance/templates/${tpl.doc_type}/${tpl.id}`)}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        upsert.mutate({
                          name: `${tpl.name} (copy)`,
                          doc_type: tpl.doc_type,
                          theme: tpl.theme,
                          layout_json: tpl.layout_json,
                          status: 'draft',
                        })
                      }
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Delete "${tpl.name}"?`)) del.mutate(tpl.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              </FinanceCard>
            );
          })}
        </div>
      )}

      <CreateTemplateDialog open={createOpen} onOpenChange={setCreateOpen} onCreate={handleCreate} />
    </div>
  );
}

function CreateTemplateDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreate: (form: { name: string; doc_type: FinanceDocType; theme: string; preset: 'blank' | 'starter' }) => void;
}) {
  const [name, setName] = useState('');
  const [docType, setDocType] = useState<FinanceDocType>('tax_invoice');
  const [theme, setTheme] = useState<string>('modern_saas');
  const [preset, setPreset] = useState<'blank' | 'starter'>('starter');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create document template</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Template name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Premium GST Invoice"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Document type</label>
              <Select value={docType} onValueChange={(v) => setDocType(v as FinanceDocType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  {DOC_TYPES.map((d) => (
                    <SelectItem key={d.type} value={d.type}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Theme</label>
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOC_THEMES.map((t) => (
                    <SelectItem key={t.key} value={t.key}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Starting point</label>
            <Tabs value={preset} onValueChange={(v) => setPreset(v as 'blank' | 'starter')}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="starter">Starter layout</TabsTrigger>
                <TabsTrigger value="blank">Blank canvas</TabsTrigger>
              </TabsList>
            </Tabs>
            <p className="text-[11px] text-muted-foreground mt-1">
              {preset === 'starter'
                ? 'Includes premium header, customer block, items, totals, payment, signature and footer.'
                : 'Start from an empty canvas and add blocks manually.'}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!name.trim()} onClick={() => onCreate({ name: name.trim(), doc_type: docType, theme, preset })}>
            Create &amp; open builder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
