import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, Download, ImageIcon } from 'lucide-react';
import { useMarketingAssets } from './useStudioData';
import { PLATFORM_PRESETS } from './platformPresets';

const StudioLibrary: React.FC = () => {
  const [platform, setPlatform] = useState<string>('');
  const [q, setQ] = useState('');
  const { data: assets = [], isLoading } = useMarketingAssets({ platform: platform || undefined });

  const filtered = assets.filter((a) =>
    !q || (a.title?.toLowerCase().includes(q.toLowerCase()) || a.prompt.toLowerCase().includes(q.toLowerCase()))
  );

  const platforms = Array.from(new Set(PLATFORM_PRESETS.map((p) => p.category)));

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search prompts, titles…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={platform || 'all'} onValueChange={(v) => setPlatform(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-48"><SelectValue placeholder="All platforms" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All platforms</SelectItem>
            {platforms.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Badge variant="secondary">{filtered.length} assets</Badge>
      </Card>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <Card className="py-16 flex flex-col items-center text-muted-foreground">
          <ImageIcon className="h-10 w-10 mb-3" />
          <p className="text-sm">No creatives yet. Generate your first one in the Studio.</p>
        </Card>
      ) : (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((a) => (
            <Card key={a.id} className="overflow-hidden group">
              <div className="aspect-square bg-muted/30 overflow-hidden">
                {a.image_url && <img src={a.image_url} alt={a.title ?? ''} className="w-full h-full object-cover" loading="lazy" />}
              </div>
              <div className="p-3 space-y-1.5">
                <div className="text-xs font-medium line-clamp-1">{a.title || a.prompt}</div>
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-[10px]">{a.platform || a.asset_type}</Badge>
                  {a.image_url && (
                    <Button size="icon" variant="ghost" asChild className="h-7 w-7">
                      <a href={a.image_url} download target="_blank" rel="noreferrer"><Download className="h-3.5 w-3.5" /></a>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioLibrary;
