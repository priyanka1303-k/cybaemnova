import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useAIAccessControl } from '@/hooks/useAIAccessControl';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import {
  ROUTE_MODULE_MAP as routeModuleMap,
  DEPARTMENT_ROLES as departmentRoles,
  FULL_ACCESS_ROLES as fullAccessRoles,
  UNIVERSAL_ROUTES as universalRoutes,
  DEFAULT_NAV_BY_ROLE as defaultNavByRole,
} from '@/lib/rbac/routeAccess';

interface ProtectedRouteProps {
  children: React.ReactNode;
  path: string;
  requiredRoles?: string[];
}


const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, path, requiredRoles }) => {
  const { user, role, roles: authRoles, loading } = useAuth();
  const { hasModuleAccess, isLoading: accessLoading, roles: accessRoles, moduleAccess } = useAccessControl();
  const { hasAIProspectingAccess, hasAIResearchAccess } = useAIAccessControl();
  const { hasModuleAccess: hasPlanModuleAccess } = useFeatureAccess();
  const location = useLocation();

  const basePath = path.split('/')[1]; // e.g., 'hr', 'purchase', 'marketing', 'itsm'
  const deptRoles = departmentRoles[basePath];

  // Friendly loader (instead of pure blank) while auth + roles hydrate.
  // Especially important for departmental paths like /itsm/* where users
  // were previously seeing a completely empty screen during hydration.
  const Loader = () => (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-muted-foreground">
      <div className="h-8 w-8 rounded-full border-2 border-muted-foreground/30 border-t-transparent animate-spin" />
      <div className="text-xs">Checking access…</div>
    </div>
  );

  // Still loading auth session
  if (loading) return <Loader />;

  // Not logged in → redirect to auth, preserving where the user was trying to go
  if (!user) return <Navigate to="/auth" replace state={{ from: location }} />;

  // Wait for roles to hydrate before guarding role-restricted routes.
  if (!role && authRoles.length === 0) return <Loader />;

  // Universal routes — always accessible when logged in
  if (universalRoutes.includes(path)) return <>{children}</>;

  const allUserRoles = authRoles.length > 0 ? authRoles : (role ? [role] : []);

  // Full access roles
  if (allUserRoles.some(r => fullAccessRoles.includes(r))) return <>{children}</>;

  // Required roles check (for super-admin, founder routes)
  if (requiredRoles && requiredRoles.length > 0) {
    if (!allUserRoles.some(r => requiredRoles.includes(r))) {
      return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
  }

  // AI-specific route checks
  if (path === '/ai-research' && !hasAIResearchAccess()) return <Navigate to="/dashboard" replace />;
  if (path === '/ai-prospects' && !hasAIProspectingAccess()) return <Navigate to="/dashboard" replace />;

  // Department-specific checks (hr, purchase, marketing, finance, itsm)
  if (deptRoles) {
    if (!allUserRoles.some(r => deptRoles.includes(r))) {
      // Clear any stale workspace pointer so the user doesn't get bounced back
      try {
        if (user?.id) {
          const stored = localStorage.getItem(`workspace.current.${user.id}`);
          if (stored === basePath) localStorage.removeItem(`workspace.current.${user.id}`);
        }
      } catch {}
      return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
  }

  // Check module access via access control system
  const moduleKey = routeModuleMap[path];

  // While access control data is still loading, don't redirect — wait.
  // Otherwise a page refresh on a protected route briefly sees empty access
  // data and incorrectly bounces the user to /dashboard.
  if (moduleKey && accessLoading) {
    return null;
  }

  if (moduleKey) {
    if (hasPlanModuleAccess(moduleKey) || hasModuleAccess(moduleKey)) {
      return <>{children}</>;
    }
    // If the role has no module permissions configured at all, fall through
    // to the defaultNavByRole whitelist below instead of blocking forever.
  }

  // Fallback: check against default role nav paths
  const mergedPaths = new Set<string>();
  allUserRoles.forEach(r => {
    const paths = defaultNavByRole[r as string];
    if (paths) {
      if (paths[0] === 'all') {
        mergedPaths.add(path); // grant access
      } else {
        paths.forEach(p => mergedPaths.add(p));
      }
    }
  });

  // Also match sub-paths (e.g., /prospects/123 matches /prospects)
  const hasAccess = mergedPaths.has(path) || 
    Array.from(mergedPaths).some(p => path.startsWith(p + '/'));

  if (!hasAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
