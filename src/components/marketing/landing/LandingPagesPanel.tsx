import React, { useState } from 'react';
import { useLandingPages, LandingPage } from '@/hooks/useLandingPages';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import LandingPageEditor from './LandingPageEditor';
import {
  Plus, Search, MoreHorizontal, Edit, Copy, Trash2, ExternalLink, Link as LinkIcon, Eye, Send, Archive,
  Layout, FileText, MousePointer,
} from 'lucide-react';

const statusTone: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  published: 'bg-emerald-100 text-emerald-700',
  archived: 'bg-zinc-100 text-zinc-500',
};

const LandingPagesPanel: React.FC = () => {
  const { pages, isLoading, setStatus, remove, duplicate, submissions } = useLandingPages();
  const { toast } = useToast();
  const [q, setQ] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<LandingPage | null>(null);
  const [confirmDel, setConfirmDel] = useState<LandingPage | null>(null);

  const filtered = pages.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.slug.includes(q.toLowerCase()));

  const totals = {
    all: pages.length,
    published: pages.filter((p) => p.status === 'published').length,
    views: pages.reduce((s, p) => s + (p.views_count || 0), 0),
    submissions: submissions.length,
  };

  const publicUrl = (slug: string) => `${window.location.origin}/lp/${slug}`;

  const copyLink = (slug: string) => {
    navigator.clipboard.writeText(publicUrl(slug));
    toast({ title: 'Link copied', description: publicUrl(slug) });
  };

  const kpis = [
    { label: 'Total Pages', value: totals.all, icon: Layout, tone: 'bg-blue-50 text-blue-600' },
    { label: 'Published', value: totals.published, icon: Send, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Views', value: totals.views, icon: Eye, tone: 'bg-purple-50 text-purple-600' },
    { label: 'Submissions', value: totals.submissions, icon: MousePointer, tone: 'bg-amber-50 text-amber-600' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Landing Pages</h1>
          <p className="text-sm text-muted-foreground">Build, publish and track high-converting landing pages.</p>
        </div>
        <Button onClick={() => { setEditing(null); setEditorOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" /> New Landing Page
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="rounded-xl shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{k.label}</span>
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="text-[22px] font-semibold mt-2">{k.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search landing pages..." className="pl-9" />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card className="rounded-xl">
          <CardContent className="py-16 text-center">
            <FileText className="h-10 w-10 text-muted-foreground/60 mx-auto mb-3" />
            <p className="text-sm font-medium">No landing pages yet</p>
            <p className="text-xs text-muted-foreground mb-4">Create your first landing page to start capturing leads.</p>
            <Button onClick={() => { setEditing(null); setEditorOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" /> Create Landing Page
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const subs = submissions.filter((s: any) => s.landing_page_id === p.id).length;
            return (
              <Card key={p.id} className="rounded-xl shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground truncate">/lp/{p.slug}</div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setEditing(p); setEditorOpen(true); }}>
                          <Edit className="h-3.5 w-3.5 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => copyLink(p.slug)}>
                          <LinkIcon className="h-3.5 w-3.5 mr-2" /> Copy Public Link
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => window.open(publicUrl(p.slug), '_blank')}>
                          <ExternalLink className="h-3.5 w-3.5 mr-2" /> Open Live Page
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => duplicate.mutate(p.id)}>
                          <Copy className="h-3.5 w-3.5 mr-2" /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {p.status !== 'published' ? (
                          <DropdownMenuItem onClick={() => setStatus.mutate({ id: p.id, status: 'published' })}>
                            <Send className="h-3.5 w-3.5 mr-2" /> Publish
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => setStatus.mutate({ id: p.id, status: 'draft' })}>
                            <Archive className="h-3.5 w-3.5 mr-2" /> Unpublish
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setStatus.mutate({ id: p.id, status: 'archived' })}>
                          <Archive className="h-3.5 w-3.5 mr-2" /> Archive
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600" onClick={() => setConfirmDel(p)}>
                          <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="text-xs text-muted-foreground line-clamp-2 mb-3 min-h-[32px]">
                    {p.headline || 'No headline set'}
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <Badge className={statusTone[p.status] + ' capitalize border-0'}>{p.status}</Badge>
                    <div className="flex gap-3 text-muted-foreground">
                      <span title="Views"><Eye className="h-3 w-3 inline mr-1" />{p.views_count || 0}</span>
                      <span title="Submissions"><MousePointer className="h-3 w-3 inline mr-1" />{subs}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <LandingPageEditor open={editorOpen} onOpenChange={setEditorOpen} page={editing} />

      <AlertDialog open={!!confirmDel} onOpenChange={(v) => !v && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete landing page?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{confirmDel?.name}" and its submissions. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (confirmDel) { remove.mutate(confirmDel.id); setConfirmDel(null); } }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LandingPagesPanel;
