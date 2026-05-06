import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  LayoutGrid, Search, Star, Clock, X, ArrowRight, Pin,
  UserPlus, Ticket, FolderPlus, Users as UsersIcon, Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { WORKSPACES, getWorkspace, WorkspaceKey, WorkspaceCategory } from '@/lib/workspaces';

const META: Record<WorkspaceKey, { category: WorkspaceCategory; gradient: string }> = {
  crm:          { category: 'Sales & CRM',    gradient: 'from-violet-500 to-fuchsia-500' },
  marketing:    { category: 'Sales & CRM',    gradient: 'from-pink-500 to-rose-500' },
  intelligence: { category: 'Sales & CRM',    gradient: 'from-indigo-500 to-blue-500' },
  projects:     { category: 'Operations',     gradient: 'from-emerald-500 to-teal-500' },
  itsm:         { category: 'Operations',     gradient: 'from-sky-500 to-cyan-500' },
  purchase:     { category: 'Operations',     gradient: 'from-amber-500 to-orange-500' },
  hrms:         { category: 'People',         gradient: 'from-purple-500 to-pink-500' },
  finance:      { category: 'Finance & Legal',gradient: 'from-green-500 to-emerald-500' },
  legal:        { category: 'Finance & Legal',gradient: 'from-slate-500 to-zinc-600' },
  admin:        { category: 'Workspace',      gradient: 'from-gray-500 to-slate-600' },
  personal:     { category: 'Workspace',      gradient: 'from-blue-500 to-indigo-500' },
};

const CATEGORY_ORDER: WorkspaceCategory[] = [
  'Sales & CRM', 'Operations', 'People', 'Finance & Legal', 'Intelligence', 'Workspace',
];

const QUICK_ACTIONS = [
  { label: 'Create Lead',   icon: UserPlus,   path: '/leads?new=1',         gradient: 'from-violet-500 to-fuchsia-500' },
  { label: 'Raise Ticket',  icon: Ticket,     path: '/itsm/support/tickets?new=1', gradient: 'from-sky-500 to-cyan-500' },
  { label: 'New Project',   icon: FolderPlus, path: '/projects?new=1',      gradient: 'from-emerald-500 to-teal-500' },
  { label: 'Add Employee',  icon: UsersIcon,  path: '/hr?new=1',            gradient: 'from-purple-500 to-pink-500' },
];

export const AppLauncherButton: React.FC = () => {
  const { setLauncherOpen } = useWorkspace();
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-primary/5"
            onClick={() => setLauncherOpen(true)}
            aria-label="Open app launcher"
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

  const grouped = useMemo(() => {
    const map = new Map<WorkspaceCategory, typeof apps>();
    for (const a of filtered) {
      const cat = META[a.key]?.category ?? 'Workspace';
      if (!map.has(cat)) map.set(cat, [] as typeof apps);
      map.get(cat)!.push(a);
    }
    return CATEGORY_ORDER
      .filter(c => map.has(c))
      .map(c => ({ category: c, items: map.get(c)! }));
  }, [filtered]);

  useEffect(() => {
    if (launcherOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [launcherOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!launcherOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); setLauncherOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [launcherOpen, setLauncherOpen]);

  const open = (key: WorkspaceKey) => {
    const ws = getWorkspace(key);
    setCurrent(key);
    setLauncherOpen(false);
    navigate(ws.homePath);
  };

  const favApps = apps.filter(a => favorites.includes(a.key));
  const recentApps = recent.map(k => apps.find(a => a.key === k)).filter(Boolean) as typeof apps;

  if (!launcherOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="App launcher"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-xl"
        onClick={() => setLauncherOpen(false)}
      />

      {/* Content */}
      <div className="relative h-full w-full flex flex-col animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-4 lg:px-6 py-3 border-b border-border/40 bg-background/50 backdrop-blur-xl shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-fuchsia-500 flex items-center justify-center shadow-md shadow-primary/20">
              <LayoutGrid className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground leading-none">Workspace Launcher</h1>
              <p className="text-[10px] text-muted-foreground mt-0.5">Switch apps, search, jump anywhere</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setLauncherOpen(false)}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-[200px_1fr_240px] gap-0">
          {/* LEFT: Categories + Favorites + Recent */}
          <aside className="hidden lg:flex flex-col border-r border-border/40 bg-background/30 backdrop-blur-xl px-3 py-4 overflow-y-auto">
            <SidebarSection title="Categories" icon={LayoutGrid}>
              <ul className="space-y-0.5">
                {CATEGORY_ORDER.map(cat => {
                  const count = apps.filter(a => META[a.key]?.category === cat).length;
                  if (count === 0) return null;
                  return (
                    <li key={cat}>
                      <a
                        href={`#cat-${cat}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(`cat-${cat}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="flex items-center justify-between px-2 py-1 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        <span>{cat}</span>
                        <span className="text-[10px] text-muted-foreground/60 bg-muted/60 px-1 py-[1px] rounded">{count}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </SidebarSection>

            {favApps.length > 0 && (
              <SidebarSection title="Favorites" icon={Star} className="mt-4">
                <ul className="space-y-0.5">
                  {favApps.map(a => (
                    <MiniAppRow key={a.key} app={a} onClick={() => open(a.key)} />
                  ))}
                </ul>
              </SidebarSection>
            )}

            {recentApps.length > 0 && (
              <SidebarSection title="Recent" icon={Clock} className="mt-4">
                <ul className="space-y-0.5">
                  {recentApps.map(a => (
                    <MiniAppRow key={a.key} app={a} onClick={() => open(a.key)} />
                  ))}
                </ul>
              </SidebarSection>
            )}
          </aside>

          {/* CENTER: Grid */}
          <main className="overflow-y-auto px-4 lg:px-6 py-4">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search apps, pages, records..."
                className="w-full h-10 pl-9 pr-16 rounded-xl bg-card border border-border/60 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 placeholder:text-muted-foreground/60"
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-5 items-center gap-0.5 rounded border border-border bg-muted px-1.5 text-[10px] font-mono text-muted-foreground">
                ESC
              </kbd>
            </div>

            {grouped.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-muted/50 flex items-center justify-center">
                  <Search className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">No apps found</p>
                <p className="text-xs text-muted-foreground mt-1">Try a different search term.</p>
              </div>
            ) : (
              <div className="space-y-5">
                {grouped.map(({ category, items }) => (
                  <section key={category} id={`cat-${category}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <h2 className="text-[10px] font-bold tracking-[0.1em] uppercase text-muted-foreground">{category}</h2>
                      <div className="flex-1 h-px bg-gradient-to-r from-border/50 to-transparent" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5">
                      {items.map(a => (
                        <AppCard
                          key={a.key}
                          app={a}
                          isCurrent={a.key === current}
                          isFavorite={favorites.includes(a.key)}
                          onOpen={() => open(a.key)}
                          onFav={() => toggleFavorite(a.key)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </main>

          {/* RIGHT: Quick Actions */}
          <aside className="hidden lg:flex flex-col border-l border-border/40 bg-background/30 backdrop-blur-xl px-3 py-4 overflow-y-auto">
            <SidebarSection title="Quick Actions" icon={Sparkles}>
              <div className="space-y-1.5">
                {QUICK_ACTIONS.map(qa => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.label}
                      onClick={() => { setLauncherOpen(false); navigate(qa.path); }}
                      className="w-full group flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-card hover:border-primary/30 hover:shadow-sm transition-all text-left"
                    >
                      <div className={cn('w-7 h-7 rounded-md bg-gradient-to-br flex items-center justify-center text-white shadow-sm flex-shrink-0', qa.gradient)}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{qa.label}</div>
                        <div className="text-[10px] text-muted-foreground">Create instantly</div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </SidebarSection>

            <SidebarSection title="Tips" icon={Pin} className="mt-4">
              <div className="rounded-lg p-3 bg-gradient-to-br from-primary/10 via-fuchsia-500/5 to-transparent border border-primary/15">
                <p className="text-[10px] font-semibold text-foreground mb-1">Pro tip</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  Press <kbd className="px-1 py-[1px] rounded bg-muted text-[9px] font-mono">⌘ .</kbd> anywhere to toggle the launcher. Star apps to pin them.
                </p>
              </div>
            </SidebarSection>
          </aside>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 lg:px-6 py-2 border-t border-border/40 bg-background/50 backdrop-blur-xl text-[10px] text-muted-foreground shrink-0">
          <span>{apps.length} apps available</span>
          <span className="hidden sm:inline">⌘ . toggle • ESC close</span>
        </div>
      </div>
    </div>
  );
};

const SidebarSection: React.FC<{ title: string; icon?: React.ComponentType<{ className?: string }>; className?: string; children: React.ReactNode }> = ({ title, icon: Icon, className, children }) => (
  <div className={className}>
    <div className="flex items-center gap-1 mb-1.5 px-1">
      {Icon && <Icon className="w-3 h-3 text-muted-foreground" />}
      <h3 className="text-[10px] font-bold tracking-[0.1em] uppercase text-muted-foreground">{title}</h3>
    </div>
    {children}
  </div>
);

const MiniAppRow: React.FC<{ app: typeof WORKSPACES[number]; onClick: () => void }> = ({ app, onClick }) => {
  const Icon = app.icon;
  const meta = META[app.key];
  return (
    <li>
      <button
        onClick={onClick}
        className="w-full flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-muted/50 group text-left transition-colors"
      >
        <div className={cn('w-5 h-5 rounded-[4px] bg-gradient-to-br flex items-center justify-center text-white flex-shrink-0', meta?.gradient ?? 'from-primary to-fuchsia-500')}>
          <Icon className="w-3 h-3" />
        </div>
        <span className="text-xs text-foreground truncate">{app.name}</span>
      </button>
    </li>
  );
};

interface AppCardProps {
  app: typeof WORKSPACES[number];
  isCurrent: boolean;
  isFavorite: boolean;
  onOpen: () => void;
  onFav: () => void;
}

const AppCard: React.FC<AppCardProps> = ({ app, isCurrent, isFavorite, onOpen, onFav }) => {
  const Icon = app.icon;
  const meta = META[app.key];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-card p-3 cursor-pointer transition-all duration-150',
        'hover:shadow-lg hover:-translate-y-0.5 hover:border-primary/30',
        isCurrent ? 'border-primary/50 ring-1 ring-primary/20' : 'border-border/50'
      )}
    >
      {/* Subtle glow */}
      <div className={cn(
        'absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br opacity-10 blur-xl transition-opacity group-hover:opacity-25',
        meta?.gradient ?? 'from-primary to-fuchsia-500'
      )} />

      <div className="relative flex items-start justify-between mb-2">
        <div className={cn(
          'w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-105',
          meta?.gradient ?? 'from-primary to-fuchsia-500'
        )}>
          <Icon className="w-4 h-4" />
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onFav(); }}
          className={cn(
            'p-1 rounded-md transition-all hover:bg-muted',
            isFavorite ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          )}
          aria-label="Toggle favorite"
        >
          <Star className={cn('w-3.5 h-3.5', isFavorite ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground')} />
        </button>
      </div>

      <div className="relative">
        <div className="flex items-center gap-1.5 mb-0.5">
          <h3 className="text-sm font-bold text-foreground truncate">{app.name}</h3>
          {isCurrent && (
            <span className="text-[8px] font-bold uppercase tracking-wider px-1 py-[1px] rounded bg-primary/15 text-primary shrink-0">Active</span>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground leading-snug line-clamp-2 mb-2">{app.description}</p>

        <div className="flex items-center justify-between pt-2 border-t border-border/40">
          <span className="text-[10px] text-muted-foreground">{app.short}</span>
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
            Open <ArrowRight className="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>
  );
};
