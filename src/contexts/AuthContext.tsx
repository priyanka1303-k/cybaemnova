import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [lifecycleState, setLifecycleState] = useState<LifecycleState>(null);

  const fetchUserRole = async (userId: string) => {
    // Fetch all roles from separate user_roles table
    const { data: roleData, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    if (!roleError && roleData && roleData.length > 0) {
      const allRoles = roleData.map((r: any) => r.role as AppRole);
      setRoles(allRoles);
      // Prioritize super_admin if user has multiple roles
      const hasSuperAdmin = allRoles.includes('super_admin' as AppRole);
      if (hasSuperAdmin) {
        setRole('super_admin' as AppRole);
      } else {
        setRole(allRoles[0]);
      }
    }

    // Also fetch secondary roles from user_secondary_roles via custom_roles
    const { data: secondaryData } = await supabase
      .from('user_secondary_roles')
      .select('role_id, custom_roles(role_key)')
      .eq('user_id', userId);

    if (secondaryData && secondaryData.length > 0) {
      const secondaryRoleKeys = secondaryData
        .map((sr: any) => sr.custom_roles?.role_key as AppRole)
        .filter(Boolean);
      
      setRoles(prev => {
        const combined = new Set([...prev, ...secondaryRoleKeys]);
        return Array.from(combined) as AppRole[];
      });
    }

    // Fetch active status, lifecycle state, and tenant_id
    const { data: profileData } = await supabase
      .from('profiles')
      .select('is_active, lifecycle_state, tenant_id')
      .eq('id', userId)
      .maybeSingle();

    if (profileData) {
      setIsActive(profileData.is_active ?? true);
      setLifecycleState((profileData.lifecycle_state as LifecycleState) ?? 'active');
      setTenantId((profileData as any).tenant_id ?? null);
      
      // Auto-block access for exited/disabled users
      if (profileData.lifecycle_state === 'exited' || profileData.lifecycle_state === 'disabled') {
        setIsActive(false);
      }
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          setTimeout(() => {
            fetchUserRole(session.user.id);
          }, 0);
        } else {
          setRole(null);
          setRoles([]);
          setLifecycleState(null);
        }

        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        fetchUserRole(session.user.id);
      }

      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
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
    <AuthContext.Provider value={{ user, session, role, roles, tenantId, isActive, lifecycleState, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
