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
  const { user, role, roles: authRoles } = useAuth();
  const [launcherOpen, setLauncherOpen] = useState(false);

  const userRoles = useMemo(() => {
    const r = (authRoles?.length ? authRoles : (role ? [role] : [])) as string[];
    return r;
  }, [authRoles, role]);

  const isAdmin = userRoles.some(r => ['admin', 'tenant_admin', 'founder', 'super_admin'].includes(r));

  const availableKeys = useMemo<WorkspaceKey[]>(() => {
    return WORKSPACES.filter(ws => {
      // Personal and SmartQuote workspaces are always available to logged-in users
      if (ws.key === 'personal' || ws.key === 'smartquote') return true;
      if (isAdmin) return true;
      if (!ws.roles || ws.roles.length === 0) return false; // strict: only personal/smartquote open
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
    itsm_team_lead: 'itsm',
    itsm_system_admin: 'itsm',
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
    technical_engineer: 'itsm',
    delivery: 'projects',
    delivery_manager: 'projects',
    sales_executive: 'crm',
    sales_manager: 'crm',
    branch_manager: 'crm',
    lead_partner: 'crm',
    lead_generator: 'crm',
    data_uploader: 'crm',
  };

  const defaultWorkspaceFromRole = useMemo<WorkspaceKey>(() => {
    if (isAdmin) return 'crm';
    for (const r of userRoles) {
      const ws = ROLE_TO_WORKSPACE[r];
      if (ws && availableKeys.includes(ws)) return ws;
    }
    return 'personal';
  }, [userRoles, availableKeys, isAdmin]);

  const detectedFromPath = getWorkspaceFromPath(location.pathname);

  // Per-user storage key (prevents leaking last-used workspace between accounts)
  const storageKey = useMemo(() => user?.id ? `${LS_CURRENT}.${user.id}` : LS_CURRENT, [user?.id]);

  const [current, setCurrentState] = useState<WorkspaceKey>(() => {
    try {
      const stored = localStorage.getItem(storageKey) as WorkspaceKey | null;
      if (stored) return stored;
    } catch {}
    return detectedFromPath;
  });

  // When roles load OR current is not allowed for this user, force-switch to allowed default
  useEffect(() => {
    if (userRoles.length === 0) return;
    if (!availableKeys.includes(current)) {
      setCurrentState(defaultWorkspaceFromRole);
      try { localStorage.setItem(storageKey, defaultWorkspaceFromRole); } catch {}
      return;
    }
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) return;
    } catch {}
    if (defaultWorkspaceFromRole && defaultWorkspaceFromRole !== current) {
      setCurrentState(defaultWorkspaceFromRole);
      try { localStorage.setItem(storageKey, defaultWorkspaceFromRole); } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userRoles.join('|'), defaultWorkspaceFromRole, availableKeys.join('|'), storageKey]);

  const [recent, setRecent] = useState<WorkspaceKey[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_RECENT) || '[]'); } catch { return []; }
  });

  const [favorites, setFavorites] = useState<WorkspaceKey[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_FAVS) || '[]'); } catch { return []; }
  });

  // Auto-sync current workspace with URL (only if user has access)
  useEffect(() => {
    if (detectedFromPath !== current && availableKeys.includes(detectedFromPath)) {
      setCurrentState(detectedFromPath);
      try { localStorage.setItem(storageKey, detectedFromPath); } catch {}
      setRecent(prev => {
        const next = [detectedFromPath, ...prev.filter(k => k !== detectedFromPath)].slice(0, 5);
        try { localStorage.setItem(LS_RECENT, JSON.stringify(next)); } catch {}
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detectedFromPath, availableKeys.join('|'), storageKey]);

  const setCurrent = useCallback((key: WorkspaceKey) => {
    if (!availableKeys.includes(key)) return; // block switching to disallowed workspaces
    setCurrentState(key);
    try { localStorage.setItem(storageKey, key); } catch {}
    setRecent(prev => {
      const next = [key, ...prev.filter(k => k !== key)].slice(0, 5);
      try { localStorage.setItem(LS_RECENT, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [availableKeys, storageKey]);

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
