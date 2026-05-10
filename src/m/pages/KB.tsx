import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Search, BookOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cacheRows, getCached } from '@/m/offline/db';

export default function MKB() {
  const [q, setQ] = useState('');
  const { data = [] } = useQuery({
    queryKey: ['m', 'kb'],
    queryFn: async () => {
      if (!navigator.onLine) return getCached('kb_articles');
      const { data, error } = await supabase.from('knowledge_base_articles').select('id, title, content, tags, status').eq('status', 'published').limit(200);
      if (error) return getCached('kb_articles');
      await cacheRows('kb_articles', (data || []) as any[]);
      return data || [];
    },
  });

  const filtered = useMemo(() => {
    if (!q) return data;
    const s = q.toLowerCase();
    return (data as any[]).filter((a) => `${a.title} ${(a.tags || []).join(' ')}`.toLowerCase().includes(s));
  }, [data, q]);

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-bold">Knowledge base</h1>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"/>
        <Input className="pl-9" placeholder="Search SOPs & guides…" value={q} onChange={(e) => setQ(e.target.value)}/>
      </div>
      <ul className="space-y-2">
        {filtered.map((a: any) => (
          <Card key={a.id} className="p-3">
            <div className="flex items-start gap-2">
              <BookOpen className="size-4 text-indigo-600 mt-0.5"/>
              <div className="flex-1">
                <div className="font-medium text-sm">{a.title}</div>
                {a.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {a.tags.slice(0, 4).map((t: string) => <span key={t} className="text-[10px] px-1.5 py-0.5 bg-muted rounded">{t}</span>)}
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">No articles</div>}
      </ul>
    </div>
  );
}
