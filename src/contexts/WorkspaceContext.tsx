import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { WORKSPACES, WorkspaceKey, getWorkspace, getWorkspaceFromPath } from '@/lib/workspaces';
import { useAuth } from '@/contexts/AuthContext';

interface WorkspaceContextValue {
  current: WorkspaceKey;
  setCurrent: (key: WorkspaceKey) => void;
  recent: WorkspaceKey[];
  favorites: WorkspaceKey[];
  toggleFavorite: (key: WorkspaceKey) => void;
  launcherOpen: boolean;
  setLauncherOpen: (open: boolean) => void;
  availableKeys: WorkspaceKey[];
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const LS_CURRENT = 'workspace.current';
const LS_RECENT = 'workspace.recent';
const LS_FAVS = 'workspace.favorites';

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { role, roles: authRoles } = useAuth();
  const [launcherOpen, setLauncherOpen] = useState(false);

  const userRoles = useMemo(() => {
    const r = (authRoles?.length ? authRoles : (role ? [role] : [])) as string[];
    return r;
  }, [authRoles, role]);

  const isAdmin = userRoles.some(r => ['admin', 'tenant_admin', 'founder', 'super_admin'].includes(r));

  const availableKeys = useMemo<WorkspaceKey[]>(() => {
    return WORKSPACES.filter(ws => {
      if (!ws.roles || ws.roles.length === 0) return true;
      if (isAdmin) return true;
      return ws.roles.some(r => userRoles.includes(r));
    }).map(ws => ws.key);
  }, [userRoles, isAdmin]);

  // Map a user role to the most relevant workspace
  const ROLE_TO_WORKSPACE: Record<string, WorkspaceKey> = {
    support_itsm: 'itsm',
    support_engineer: 'itsm',
    field_engineer: 'itsm',
    it_manager: 'itsm',
    operations_manager: 'itsm',
    hr_executive: 'hrms',
    purchase_manager: 'purchase',
    purchase_executive: 'purchase',
    digital_marketing: 'marketing',
    marketing_manager: 'marketing',
    finance: 'finance',
    finance_manager: 'finance',
    accounts_executive: 'finance',
    legal: 'legal',
    project_manager: 'projects',
    technical_engineer: 'projects',
    delivery: 'projects',
    delivery_manager: 'projects',
    sales_executive: 'crm',
    sales_manager: 'crm',
    branch_manager: 'crm',
    lead_partner: 'crm',
    lead_generator: 'crm',
  };

  const defaultWorkspaceFromRole = useMemo<WorkspaceKey>(() => {
    for (const r of userRoles) {
      const ws = ROLE_TO_WORKSPACE[r];
      if (ws && availableKeys.includes(ws)) return ws;
    }
    return 'personal';
  }, [userRoles, availableKeys]);

  const detectedFromPath = getWorkspaceFromPath(location.pathname);

  const [current, setCurrentState] = useState<WorkspaceKey>(() => {
    try {
      const stored = localStorage.getItem(LS_CURRENT) as WorkspaceKey | null;
      if (stored) return stored;
    } catch {}
    return detectedFromPath;
  });

  // When roles load and no workspace was previously stored, switch to the role's default workspace
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LS_CURRENT);
      if (stored) return;
    } catch {}
    if (userRoles.length === 0) return;
    if (defaultWorkspaceFromRole && defaultWorkspaceFromRole !== current) {
      setCurrentState(defaultWorkspaceFromRole);
      try { localStorage.setItem(LS_CURRENT, defaultWorkspaceFromRole); } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userRoles.join('|'), defaultWorkspaceFromRole]);

  const [recent, setRecent] = useState<WorkspaceKey[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_RECENT) || '[]'); } catch { return []; }
  });

  const [favorites, setFavorites] = useState<WorkspaceKey[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_FAVS) || '[]'); } catch { return []; }
  });

  // Auto-sync current workspace with URL
  useEffect(() => {
    if (detectedFromPath !== current) {
      setCurrentState(detectedFromPath);
      try { localStorage.setItem(LS_CURRENT, detectedFromPath); } catch {}
      setRecent(prev => {
        const next = [detectedFromPath, ...prev.filter(k => k !== detectedFromPath)].slice(0, 5);
        try { localStorage.setItem(LS_RECENT, JSON.stringify(next)); } catch {}
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detectedFromPath]);

  const setCurrent = useCallback((key: WorkspaceKey) => {
    setCurrentState(key);
    try { localStorage.setItem(LS_CURRENT, key); } catch {}
    setRecent(prev => {
      const next = [key, ...prev.filter(k => k !== key)].slice(0, 5);
      try { localStorage.setItem(LS_RECENT, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((key: WorkspaceKey) => {
    setFavorites(prev => {
      const next = prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key];
      try { localStorage.setItem(LS_FAVS, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // ⌘. / Ctrl+. opens launcher
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '.') {
        e.preventDefault();
        setLauncherOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <WorkspaceContext.Provider value={{ current, setCurrent, recent, favorites, toggleFavorite, launcherOpen, setLauncherOpen, availableKeys }}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
};

export const useCurrentWorkspaceDef = () => {
  const { current } = useWorkspace();
  return getWorkspace(current);
};
