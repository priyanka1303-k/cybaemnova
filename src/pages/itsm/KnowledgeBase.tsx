import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useItsmRole } from '@/hooks/useItsmRole';
import { formatDistanceToNow } from 'date-fns';

const KnowledgeBase: React.FC = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const { isItManager } = useItsmRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<any>(null);
  const [open, setOpen] = useState(false);

  const { data: articles = [], isLoading } = useQuery({
    queryKey: ['kb', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('knowledge_articles' as any)
        .select('*').order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = (articles as any[]).filter(a => {
    if (filter !== 'all' && a.status !== filter) return false;
    if (search && !`${a.title} ${a.content}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const save = useMutation({
    mutationFn: async (a: any) => {
      const body = { ...a, tenant_id: tenantId, created_by: user?.id };
      if (a.id) {
        const { error } = await supabase.from('knowledge_articles' as any).update(body).eq('id', a.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('knowledge_articles' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb'] }); toast({ title: 'Saved' }); setOpen(false); },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('knowledge_articles' as any).delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['kb'] }); toast({ title: 'Deleted' }); },
  });

  return (
    <ItsmPageShell title="Knowledge Base" description="Internal articles, runbooks and FAQ" icon={<BookOpen className="h-6 w-6 text-primary" />}>
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search articles..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
        {isItManager && <Button onClick={() => { setEditing({ status: 'draft', visibility: 'internal' }); setOpen(true); }}><Plus className="h-4 w-4 mr-1" />New Article</Button>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {isLoading ? <div className="col-span-full text-center text-muted-foreground py-8">Loading…</div>
          : filtered.length === 0 ? <Card className="col-span-full p-8 text-center text-muted-foreground border-dashed">No articles found</Card>
          : filtered.map(a => (
            <Card key={a.id} className="p-4 hover:shadow-md transition">
              <div className="flex justify-between items-start mb-2">
                <Badge variant={a.status === 'published' ? 'default' : 'outline'}>{a.status}</Badge>
                {isItManager && (
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => { setEditing(a); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => del.mutate(a.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                )}
              </div>
              <h3 className="font-semibold mb-1 line-clamp-2">{a.title}</h3>
              <p className="text-sm text-muted-foreground line-clamp-3">{a.content}</p>
              <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{a.views_count}</span>
                <span>{formatDistanceToNow(new Date(a.updated_at), { addSuffix: true })}</span>
              </div>
            </Card>
          ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing?.id ? 'Edit' : 'New'} Article</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={editing?.title ?? ''} onChange={e => setEditing({ ...editing, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Category</Label><Input value={editing?.category ?? ''} onChange={e => setEditing({ ...editing, category: e.target.value })} /></div>
              <div>
                <Label>Status</Label>
                <Select value={editing?.status ?? 'draft'} onValueChange={(v) => setEditing({ ...editing, status: v, published_at: v === 'published' ? new Date().toISOString() : null })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Content</Label><Textarea rows={10} value={editing?.content ?? ''} onChange={e => setEditing({ ...editing, content: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(editing)} disabled={!editing?.title || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default KnowledgeBase;
