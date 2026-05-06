import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { LayoutGrid, Search, Star, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { WORKSPACES, getWorkspace, WorkspaceKey } from '@/lib/workspaces';

export const AppLauncherButton: React.FC = () => {
  const { setLauncherOpen } = useWorkspace();
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
            onClick={() => setLauncherOpen(true)}
            aria-label="App launcher"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent><p>Apps (⌘.)</p></TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export const AppLauncherDialog: React.FC = () => {
  const navigate = useNavigate();
  const { launcherOpen, setLauncherOpen, current, setCurrent, recent, favorites, toggleFavorite, availableKeys } = useWorkspace();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const apps = useMemo(() => WORKSPACES.filter(w => availableKeys.includes(w.key)), [availableKeys]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(a =>
      a.name.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      a.short.toLowerCase().includes(q)
    );
  }, [apps, query]);

  useEffect(() => {
    if (launcherOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [launcherOpen]);

  const open = (key: WorkspaceKey) => {
    const ws = getWorkspace(key);
    setCurrent(key);
    setLauncherOpen(false);
    navigate(ws.homePath);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx(i => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIdx];
      if (target) open(target.key);
    }
  };

  const favApps = apps.filter(a => favorites.includes(a.key));
  const recentApps = recent.map(k => apps.find(a => a.key === k)).filter(Boolean) as typeof apps;

  return (
    <Dialog open={launcherOpen} onOpenChange={setLauncherOpen}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-3 border-b">
          <DialogTitle className="flex items-center gap-2 text-base">
            <LayoutGrid className="h-4 w-4 text-primary" /> App Launcher
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 py-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              ref={inputRef}
              value={query}
              onChange={e => { setQuery(e.target.value); setActiveIdx(0); }}
              onKeyDown={onKeyDown}
              placeholder="Search apps..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-muted/40 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-4 space-y-5">
          {!query && favApps.length > 0 && (
            <Section title="Favorites" icon={Star}>
              <Grid apps={favApps} current={current} onOpen={open} onFav={toggleFavorite} favorites={favorites} />
            </Section>
          )}

          {!query && recentApps.length > 0 && (
            <Section title="Recent" icon={Clock}>
              <Grid apps={recentApps} current={current} onOpen={open} onFav={toggleFavorite} favorites={favorites} />
            </Section>
          )}

          <Section title={query ? 'Results' : 'All Apps'}>
            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No apps found</p>
            ) : (
              <Grid apps={filtered} current={current} onOpen={open} onFav={toggleFavorite} favorites={favorites} activeIdx={query ? activeIdx : undefined} />
            )}
          </Section>
        </div>

        <div className="px-6 py-2.5 bg-muted/30 border-t flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Use ↑↓ to navigate, ↵ to open</span>
          <span>⌘ . to toggle</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Section: React.FC<{ title: string; icon?: React.ComponentType<{ className?: string }>; children: React.ReactNode }> = ({ title, icon: Icon, children }) => (
  <div>
    <div className="flex items-center gap-1.5 mb-2 px-1">
      {Icon && <Icon className="w-3 h-3 text-muted-foreground" />}
      <h3 className="text-[11px] font-bold tracking-wider uppercase text-muted-foreground">{title}</h3>
    </div>
    {children}
  </div>
);

interface GridProps {
  apps: typeof WORKSPACES;
  current: WorkspaceKey;
  onOpen: (k: WorkspaceKey) => void;
  onFav: (k: WorkspaceKey) => void;
  favorites: WorkspaceKey[];
  activeIdx?: number;
}

const Grid: React.FC<GridProps> = ({ apps, current, onOpen, onFav, favorites, activeIdx }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
    {apps.map((a, i) => {
      const Icon = a.icon;
      const isActive = a.key === current;
      const isHighlighted = activeIdx === i;
      const isFav = favorites.includes(a.key);
      return (
        <button
          key={a.key}
          onClick={() => onOpen(a.key)}
          className={cn(
            'group relative text-left p-3.5 rounded-xl border transition-all duration-150',
            'hover:border-primary/40 hover:bg-primary/5 hover:shadow-md hover:-translate-y-0.5',
            isActive ? 'border-primary/60 bg-primary/10' : 'border-border bg-card',
            isHighlighted && 'ring-2 ring-primary/40'
          )}
        >
          <div className="flex items-start justify-between mb-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center text-primary">
              <Icon className="w-4.5 h-4.5" />
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onFav(a.key); }}
              className={cn('p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity', isFav && 'opacity-100')}
              aria-label="Toggle favorite"
            >
              <Star className={cn('w-3.5 h-3.5', isFav ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground')} />
            </button>
          </div>
          <div className="text-sm font-semibold text-foreground leading-tight">{a.name}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{a.description}</div>
          {isActive && <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary" />}
        </button>
      );
    })}
  </div>
);
