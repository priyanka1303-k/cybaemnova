import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  LayoutGrid, Search, Star, Clock, X, ArrowRight,
  UserPlus, Ticket, FolderPlus, Users as UsersIcon, Sparkles, FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { WORKSPACES, getWorkspace, WorkspaceKey } from '@/lib/workspaces';

import { useAuth } from '@/contexts/AuthContext';

const META: Record<WorkspaceKey, { gradient: string }> = {
  crm:          { gradient: 'from-violet-500 to-fuchsia-500' },
  marketing:    { gradient: 'from-pink-500 to-rose-500' },
  comms:        { gradient: 'from-fuchsia-500 to-indigo-500' },
  intelligence: { gradient: 'from-indigo-500 to-blue-500' },
  projects:     { gradient: 'from-emerald-500 to-teal-500' },
  itsm:         { gradient: 'from-sky-500 to-cyan-500' },
  purchase:     { gradient: 'from-amber-500 to-orange-500' },
  hrms:         { gradient: 'from-purple-500 to-pink-500' },
  finance:      { gradient: 'from-green-500 to-emerald-500' },
  legal:        { gradient: 'from-slate-500 to-zinc-600' },
  admin:        { gradient: 'from-gray-500 to-slate-600' },
  personal:     { gradient: 'from-blue-500 to-indigo-500' },
  smartquote:   { gradient: 'from-blue-600 to-violet-600' },
};

const QUICK_ACTIONS = [
  { label: 'Create Lead',   icon: UserPlus,   path: '/leads?new=1',         gradient: 'from-violet-500 to-fuchsia-500' },
  { label: 'Raise Ticket',  icon: Ticket,     path: '/itsm/support/tickets?new=1', gradient: 'from-sky-500 to-cyan-500' },
  { label: 'New Project',   icon: FolderPlus, path: '/projects?new=1',      gradient: 'from-emerald-500 to-teal-500' },
  { label: 'SmartQuote',    icon: Sparkles,   path: '/smartquote',          gradient: 'from-blue-600 to-violet-600' },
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
  const { role, roles: authRoles = [] } = useAuth();
  const isLeadPartner = (authRoles.includes('lead_partner') || role === 'lead_partner') &&
    !['admin', 'tenant_admin', 'founder', 'super_admin', 'sales_executive', 'sales_manager', 'branch_manager'].some(r => authRoles.includes(r as any) || role === r);

  const { launcherOpen, setLauncherOpen, current, setCurrent, recent, favorites, toggleFavorite, availableKeys } = useWorkspace();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const quickActionsToDisplay = useMemo(() => {
    if (isLeadPartner) {
      return QUICK_ACTIONS.filter(qa => qa.label === 'Create Lead');
    }
    return QUICK_ACTIONS;
  }, [isLeadPartner]);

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

  const favApps = apps.filter(a => favorites.includes(a.key));
  const recentApps = recent.map(k => apps.find(a => a.key === k)).filter(Boolean) as typeof apps;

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

  const hasQuery = query.trim().length > 0;

  if (!launcherOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="App launcher"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => setLauncherOpen(false)}
      />

      {/* Compact Window */}
      <div className="relative w-full max-w-2xl mx-4 bg-background rounded-2xl border border-border/60 shadow-2xl overflow-hidden animate-scale-in">
        {/* Header with Search */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search apps, pages, records..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
          />
          <div className="flex items-center gap-1">
            <kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border bg-muted px-1.5 text-[10px] font-mono text-muted-foreground">
              ⌘ .
            </kbd>
            <Button variant="ghost" size="icon" className="h-6 w-6 rounded-md" onClick={() => setLauncherOpen(false)}>
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="max-h-[60vh] overflow-y-auto">
          {/* Quick Actions - always visible */}
          {!hasQuery && (
            <div className="px-3 py-2 border-b border-border/30">
              <div className="text-[10px] font-bold tracking-[0.1em] uppercase text-muted-foreground px-2 mb-1.5">Quick Actions</div>
              <div className="grid grid-cols-4 gap-1">
                {quickActionsToDisplay.map(qa => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.label}
                      onClick={() => { setLauncherOpen(false); navigate(qa.path); }}
                      className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-muted/60 transition-colors text-center"
                    >
                      <div className={cn('w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shadow-sm', qa.gradient)}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[10px] font-medium text-foreground leading-tight">{qa.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Favorites */}
          {!isLeadPartner && !hasQuery && favApps.length > 0 && (
            <div className="px-3 py-2">
              <div className="text-[10px] font-bold tracking-[0.1em] uppercase text-muted-foreground px-2 mb-1.5">Favorites</div>
              <div className="grid grid-cols-4 gap-1">
                {favApps.map(a => (
                  <AppTile key={a.key} app={a} isCurrent={a.key === current} onOpen={() => open(a.key)} />
                ))}
              </div>
            </div>
          )}

          {/* Recent */}
          {!isLeadPartner && !hasQuery && recentApps.length > 0 && (
            <div className="px-3 py-2 border-t border-border/30">
              <div className="text-[10px] font-bold tracking-[0.1em] uppercase text-muted-foreground px-2 mb-1.5">Recent</div>
              <div className="grid grid-cols-4 gap-1">
                {recentApps.map(a => (
                  <AppTile key={a.key} app={a} isCurrent={a.key === current} onOpen={() => open(a.key)} />
                ))}
              </div>
            </div>
          )}

          {/* All Apps Grid */}
          {!isLeadPartner && !hasQuery && (
            <div className="px-3 py-2 border-t border-border/30">
              <div className="text-[10px] font-bold tracking-[0.1em] uppercase text-muted-foreground px-2 mb-1.5">All Apps</div>
              <div className="grid grid-cols-4 gap-1">
                {apps.map(a => (
                  <AppTile
                    key={a.key}
                    app={a}
                    isCurrent={a.key === current}
                    isFavorite={favorites.includes(a.key)}
                    onOpen={() => open(a.key)}
                    onFav={() => toggleFavorite(a.key)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Search Results */}
          {!isLeadPartner && hasQuery && (
            <div className="px-3 py-2">
              {filtered.length === 0 ? (
                <div className="text-center py-8">
                  <Search className="w-5 h-5 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">No apps match "{query.trim()}"</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1">
                  {filtered.map(a => (
                    <AppTile
                      key={a.key}
                      app={a}
                      isCurrent={a.key === current}
                      isFavorite={favorites.includes(a.key)}
                      onOpen={() => open(a.key)}
                      onFav={() => toggleFavorite(a.key)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border/40 bg-muted/20 text-[10px] text-muted-foreground">
          <span>{apps.length} apps</span>
          <span className="hidden sm:inline">⌘ . toggle • ESC close</span>
        </div>
      </div>
    </div>
  );
};

const AppTile: React.FC<{
  app: typeof WORKSPACES[number];
  isCurrent: boolean;
  isFavorite?: boolean;
  onOpen: () => void;
  onFav?: () => void;
}> = ({ app, isCurrent, isFavorite, onOpen, onFav }) => {
  const Icon = app.icon;
  const meta = META[app.key];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}
      className={cn(
        'group relative flex flex-col items-center gap-1.5 p-2.5 rounded-xl cursor-pointer transition-all duration-150',
        'hover:bg-muted/60 hover:shadow-sm',
        isCurrent ? 'bg-primary/5 ring-1 ring-primary/20' : ''
      )}
    >
      <div className="relative">
        <div className={cn(
          'w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-105',
          meta?.gradient ?? 'from-primary to-fuchsia-500'
        )}>
          <Icon className="w-5 h-5" />
        </div>
        {onFav && (
          <button
            onClick={(e) => { e.stopPropagation(); onFav(); }}
            className={cn(
              'absolute -top-1 -right-1 p-0.5 rounded-full bg-background border border-border/50 shadow-sm transition-opacity',
              isFavorite ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            )}
          >
            <Star className={cn('w-2.5 h-2.5', isFavorite ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground')} />
          </button>
        )}
      </div>
      <div className="text-center min-w-0 w-full">
        <div className="flex items-center justify-center gap-1">
          <span className="text-[11px] font-semibold text-foreground truncate">{app.name}</span>
          {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
        </div>
        <span className="text-[9px] text-muted-foreground truncate block">{app.short}</span>
      </div>
    </div>
  );
};
