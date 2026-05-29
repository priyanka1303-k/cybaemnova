import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Sidebar from './Sidebar';
import { Loader2, AlertTriangle, Clock, User, Keyboard, Sparkles, ChevronRight, Search, RefreshCw, MessageCircle, Phone } from 'lucide-react';
import ChatPanel from '@/components/chat/ChatPanel';
import SubscriptionStatusBanner from '@/components/saas/SubscriptionStatusBanner';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { AIAlertCenter } from '@/components/ai/AIAlertCenter';
import { AppRole } from '@/types/crm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { GlobalSearchTrigger } from '@/components/search/GlobalSearchTrigger';
import { GlobalSearchDialog } from '@/components/search/GlobalSearchDialog';
import { KeyboardShortcutsHelp } from '@/components/shortcuts/KeyboardShortcutsHelp';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { VoiceCommandButton } from '@/components/voice/VoiceCommandButton';
import { DailyActionPlanner } from '@/components/planner/DailyActionPlanner';
import { MobileBottomNav } from '@/components/mobile/MobileBottomNav';
import { FloatingDialer } from '@/components/telephony/FloatingDialer';
import { useIsMobile } from '@/hooks/use-mobile';
import { Separator } from '@/components/ui/separator';
import SocialReconnectBanner from '@/components/layout/SocialReconnectBanner';
import { WorkspaceProvider, useCurrentWorkspaceDef } from '@/contexts/WorkspaceContext';
import { AppLauncherButton, AppLauncherDialog } from '@/components/layout/AppLauncher';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

interface MainLayoutProps {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}

const MainLayoutInner: React.FC<MainLayoutProps> = ({ children, allowedRoles }) => {
  const { user, role, roles: authRoles, isActive, lifecycleState, loading } = useAuth();
  const { helpModalOpen, setHelpModalOpen } = useKeyboardShortcuts();
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [dialerOpen, setDialerOpen] = useState(false);
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const location = useLocation();
  const currentWorkspace = useCurrentWorkspaceDef();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('sidebar.collapsed') === '1'; } catch { return false; }
  });

  React.useEffect(() => {
    const handler = (e: Event) => setSidebarCollapsed((e as CustomEvent).detail);
    window.addEventListener('sidebar:collapsed', handler);
    return () => window.removeEventListener('sidebar:collapsed', handler);
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries();
      await queryClient.refetchQueries({ type: 'active' });
      toast.success('Data refreshed');
    } catch (e) {
      toast.error('Failed to refresh data');
    } finally {
      setTimeout(() => setRefreshing(false), 600);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center animate-pulse">
            <Search className="w-5 h-5 text-white" />
          </div>
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (role === 'super_admin') {
    return <Navigate to="/super-admin" replace />;
  }

  if (!isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center p-8 bg-card rounded-2xl border border-border shadow-lg max-w-md">
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
          <h1 className="text-xl font-bold text-foreground mb-2">Account Deactivated</h1>
          <p className="text-sm text-muted-foreground">Your account has been deactivated. Please contact your administrator.</p>
        </div>
      </div>
    );
  }

  if (allowedRoles && role) {
    const allUserRoles = authRoles.length > 0 ? authRoles : [role];
    const hasAccess = allUserRoles.some(r => allowedRoles.includes(r));
    if (!hasAccess) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  const getLifecycleWarning = () => {
    switch (lifecycleState) {
      case 'on_pip':
        return { message: 'You are currently on a Performance Improvement Plan.', icon: AlertTriangle, variant: 'warning' as const };
      case 'notice_period':
        return { message: 'You are in your notice period.', icon: Clock, variant: 'secondary' as const };
      case 'onboarding':
        return { message: 'Welcome! Complete your profile setup.', icon: null, variant: 'default' as const };
      default:
        return null;
    }
  };

  const lifecycleWarning = getLifecycleWarning();

  // Get initials for avatar
  const getInitials = () => {
    const email = user?.email || '';
    return email.substring(0, 2).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className={cn('flex flex-col min-h-screen transition-all duration-300', isMobile ? 'ml-0' : (sidebarCollapsed ? 'ml-16' : 'ml-[260px]'))}>
        <SubscriptionStatusBanner />
        <SocialReconnectBanner />
        
        {/* Modern Top Bar */}
        <header className={cn(
          'flex-shrink-0 sticky top-0 z-40 bg-background/75 backdrop-blur-xl border-b border-border/50 shadow-sm',
          isMobile ? 'px-3 py-2 pl-16 pt-[max(0.5rem,env(safe-area-inset-top))]' : 'px-6 py-3'
        )}>
          <div className="flex items-center justify-between gap-2">
            {/* Left side - Workspace breadcrumb + lifecycle warning */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {!isMobile && (
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: currentWorkspace.accent, boxShadow: `0 0 0 3px color-mix(in hsl, ${currentWorkspace.accent} 20%, transparent)` }}
                    aria-hidden
                  />
                  <span className="text-xs font-semibold text-foreground truncate">{currentWorkspace.name}</span>
                  <ChevronRight className="hidden lg:block h-3 w-3 text-muted-foreground/50 flex-shrink-0" />
                  <span className="hidden lg:block text-xs text-muted-foreground truncate">{currentWorkspace.description}</span>
                </div>
              )}
              {isMobile && (
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: currentWorkspace.accent }}
                    aria-hidden
                  />
                  <span className="text-[11px] font-semibold text-foreground truncate">{currentWorkspace.name}</span>
                </div>
              )}
              {lifecycleWarning ? (
                <div className="hidden md:flex items-center gap-2">
                  {lifecycleWarning.icon && <lifecycleWarning.icon className="h-4 w-4 text-warning flex-shrink-0" />}
                  <Badge variant={lifecycleWarning.variant === 'warning' ? 'destructive' : lifecycleWarning.variant} className="truncate text-xs font-medium">
                    {lifecycleWarning.message}
                  </Badge>
                </div>
              ) : null}
            </div>



            {/* Right side - Actions */}
            <div className="flex items-center gap-1.5">
              <AppLauncherButton />
              <GlobalSearchTrigger />

              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
                      onClick={handleRefresh}
                      disabled={refreshing}
                      aria-label="Refresh data"
                    >
                      <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p>Refresh data</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {!isMobile && (
                <>
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground" onClick={() => setPlannerOpen(true)}>
                          <Sparkles className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent><p>AI Daily Planner</p></TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  
                  <VoiceCommandButton />
                  
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground" onClick={() => setHelpModalOpen(true)}>
                          <Keyboard className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent><p>Keyboard Shortcuts (⌘/)</p></TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </>
              )}
              
              <ThemeToggle />
              <AIAlertCenter />
              <NotificationBell />
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
                      onClick={() => setDialerOpen(true)}
                      aria-label="Open dialer"
                    >
                      <Phone className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p>Dialer</p></TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
                      onClick={() => setChatOpen(true)}
                      aria-label="Open team chat"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p>Team Chat</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>


              <Separator orientation="vertical" className="h-6 mx-1" />

              {/* Profile Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="rounded-lg gap-2 px-2 hover:bg-muted/60">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-[10px] font-semibold bg-gradient-to-br from-primary to-accent text-white">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>
                    {!isMobile && (
                      <div className="text-left hidden sm:block">
                        <p className="text-xs font-medium text-foreground truncate max-w-[120px]">{user?.email?.split('@')[0]}</p>
                        <p className="text-[10px] text-muted-foreground capitalize">{role?.replace('_', ' ')}</p>
                      </div>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 rounded-xl">
                  <DropdownMenuLabel>
                    <div className="text-sm font-medium truncate">{user?.email}</div>
                    <div className="text-xs text-muted-foreground capitalize">{role?.replace('_', ' ')}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="cursor-pointer">
                      <User className="h-4 w-4 mr-2" />
                      My Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings" className="cursor-pointer">
                      <Keyboard className="h-4 w-4 mr-2" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className={cn(
          'flex-1 overflow-y-auto',
          isMobile ? 'p-3 pb-20' : 'p-5 lg:p-6'
        )}>
          <div key={location.pathname} className="page-enter">
            {children}
          </div>
        </div>


        <GlobalSearchDialog />
        <KeyboardShortcutsHelp open={helpModalOpen} onOpenChange={setHelpModalOpen} />
        <DailyActionPlanner asSheet isOpen={plannerOpen} onOpenChange={setPlannerOpen} />
        <AppLauncherDialog />
        <MobileBottomNav />
        <FloatingDialer open={dialerOpen} onOpenChange={setDialerOpen} />
        <ChatPanel open={chatOpen} onOpenChange={setChatOpen} />
      </main>
    </div>
  );
};

const MainLayout: React.FC<MainLayoutProps> = (props) => (
  <WorkspaceProvider>
    <MainLayoutInner {...props} />
  </WorkspaceProvider>
);

export default MainLayout;
