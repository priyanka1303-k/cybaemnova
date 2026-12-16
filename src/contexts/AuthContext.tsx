import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { logDPDPAction } from '@/lib/dpdpAudit';
import { AppRole } from '@/types/crm';

export type LifecycleState = 'onboarding' | 'active' | 'on_pip' | 'notice_period' | 'exited' | 'disabled' | null;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  roles: AppRole[];
  tenantId: string | null;
  isActive: boolean;
  lifecycleState: LifecycleState;
  loading: boolean;
  refreshRoles: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, role: AppRole) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  role: null,
  roles: [],
  tenantId: null,
  isActive: true,
  lifecycleState: null,
  loading: true,
  refreshRoles: async () => {},
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {},
});

const loadCachedUserRole = (userId: string) => {
  try {
    const raw = localStorage.getItem(`auth.roles.${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.roles) && parsed.role) {
        return { roles: parsed.roles as AppRole[], role: parsed.role as AppRole };
      }
    }
  } catch {}
  return null;
};

const saveCachedUserRole = (userId: string, roles: AppRole[], role: AppRole) => {
  try {
    localStorage.setItem(`auth.roles.${userId}`, JSON.stringify({ roles, role, timestamp: Date.now() }));
  } catch {}
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [lifecycleState, setLifecycleState] = useState<LifecycleState>(null);

  const fetchUserRole = async (userId: string, metaRole?: AppRole) => {
    try {
      // Fetch primary roles and secondary roles in parallel
      const [primaryResult, secondaryResult, profileResult] = await Promise.all([
        supabase.from('user_roles').select('role').eq('user_id', userId),
        supabase.from('user_secondary_roles').select('role_id, custom_roles(role_key)').eq('user_id', userId),
        supabase.from('profiles').select('is_active, lifecycle_state, tenant_id').eq('id', userId).maybeSingle(),
      ]);

      // Do not overwrite cached/metadata role if the user_roles query itself errored
      if (primaryResult.error) {
        console.warn('[AuthContext] user_roles query error, keeping existing role:', primaryResult.error);
      } else {
        // Combine primary + secondary roles into one set
        const combinedRoles = new Set<AppRole>();

        if (primaryResult.data?.length) {
          primaryResult.data.forEach((r: any) => combinedRoles.add(r.role as AppRole));
        }

        if (secondaryResult.data?.length) {
          secondaryResult.data.forEach((sr: any) => {
            const key = sr.custom_roles?.role_key;
            if (key) combinedRoles.add(key as AppRole);
          });
        }

        const allRoles = Array.from(combinedRoles);
        let selectedRole: AppRole;

        if (allRoles.length === 0) {
          const fallbackRole = metaRole || (session?.user?.user_metadata?.role as AppRole);
          if (fallbackRole) {
            selectedRole = fallbackRole;
            setRoles([selectedRole]);
            setRole(selectedRole);
            saveCachedUserRole(userId, [selectedRole], selectedRole);
          }
        } else if (allRoles.includes('super_admin' as AppRole)) {
          selectedRole = 'super_admin' as AppRole;
          setRoles(allRoles);
          setRole(selectedRole);
          saveCachedUserRole(userId, allRoles, selectedRole);
        } else {
          setRoles(allRoles);
          const adminLike = allRoles.find(r => ['admin', 'tenant_admin', 'founder'].includes(r as string));
          const primaryFromDb = primaryResult.data?.[0]?.role as AppRole | undefined;
          selectedRole = adminLike || primaryFromDb || allRoles[0];
          setRole(selectedRole);
          saveCachedUserRole(userId, allRoles, selectedRole);
        }
      }

      // Handle profile data
      if (profileResult.data) {
        const profileData = profileResult.data;
        setIsActive(profileData.is_active ?? true);
        setLifecycleState((profileData.lifecycle_state as LifecycleState) ?? 'active');
        setTenantId((profileData as any).tenant_id ?? null);
        
        if (profileData.lifecycle_state === 'exited' || profileData.lifecycle_state === 'disabled') {
          setIsActive(false);
        }
      }
    } catch (e) {
      console.warn('[AuthContext] Background fetchUserRole warning:', e);
    }
  };

  const refreshRoles = async () => {
    if (user) {
      await fetchUserRole(user.id, user.user_metadata?.role as AppRole | undefined);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const handleSession = (currentSession: Session | null) => {
      if (!isMounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        const metaRole = currentSession.user.user_metadata?.role as AppRole | undefined;
        const cached = loadCachedUserRole(currentSession.user.id);
        if (cached) {
          setRoles(cached.roles);
          setRole(cached.role);
        } else if (metaRole) {
          setRoles([metaRole]);
          setRole(metaRole);
        }
        setLoading(false);
        fetchUserRole(currentSession.user.id, metaRole);
      } else {
        setRole(null);
        setRoles([]);
        setLifecycleState(null);
        setLoading(false);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        handleSession(session);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (!error) {
      logDPDPAction('login', 'sign_in', `User signed in: ${email}`);
    }
    return { error: error as Error | null };
  };

  const signUp = async (email: string, password: string, fullName: string, role: AppRole) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          role: role,
        },
      },
    });

    // Fire welcome email on successful signup (fire-and-forget)
    if (!error) {
      supabase.functions.invoke('send-welcome-email', {
        body: {
          action: 'send_single',
          user_email: email,
          user_name: fullName,
        },
      }).catch(err => console.error('Welcome email error:', err));
    }

    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
    setRoles([]);
    setTenantId(null);
    setLifecycleState(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, role, roles, tenantId, isActive, lifecycleState, loading, refreshRoles, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
