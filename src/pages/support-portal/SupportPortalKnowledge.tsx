import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, Search, BookOpen, ChevronRight } from 'lucide-react';

const SupportPortalKnowledge: React.FC = () => {
  const { invoke, slug } = usePortal();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['portal-kb', slug, search],
    queryFn: () => invoke('knowledge_list', { search: search || undefined }),
  });

  const articles = data?.articles || [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
        <p className="text-sm text-muted-foreground">Browse help articles and FAQs.</p>
      </div>

      <Card className="p-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search articles…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </Card>

      {isLoading ? <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
      : selected ? (
        <Card className="p-6">
          <button className="text-xs text-primary mb-3" onClick={() => setSelected(null)}>← Back to articles</button>
          <h2 className="text-xl font-bold mb-1">{selected.title}</h2>
          {selected.category && <div className="text-xs text-muted-foreground mb-3">{selected.category}</div>}
          <div className="prose prose-sm max-w-none whitespace-pre-wrap">{selected.content}</div>
        </Card>
      ) : articles.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground border-dashed">
          <BookOpen className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
          No articles found.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {articles.map((a: any) => (
            <button key={a.id} onClick={() => setSelected(a)} className="text-left">
              <Card className="p-4 hover:border-primary transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{a.title}</div>
                    {a.category && <div className="text-xs text-muted-foreground">{a.category}</div>}
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{a.content}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SupportPortalKnowledge;
