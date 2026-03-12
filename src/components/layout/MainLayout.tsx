import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from './Sidebar';
import { Loader2, AlertTriangle, Clock, User, Keyboard, Sparkles } from 'lucide-react';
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
import { MobileQuickActionBar } from '@/components/mobile/MobileQuickActionBar';
import { useIsMobile } from '@/hooks/use-mobile';

interface MainLayoutProps {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, allowedRoles }) => {
  const { user, role, roles: authRoles, isActive, lifecycleState, loading } = useAuth();
  const { helpModalOpen, setHelpModalOpen } = useKeyboardShortcuts();
  const [plannerOpen, setPlannerOpen] = useState(false);
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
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
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-destructive mb-2">Account Deactivated</h1>
          <p className="text-muted-foreground">Your account has been deactivated. Please contact your administrator.</p>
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

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className={`flex flex-col min-h-screen transition-all duration-200 ${isMobile ? 'ml-0' : 'ml-64'}`}>
        <SubscriptionStatusBanner />
        {/* Header */}
        <div className={`flex-shrink-0 flex items-center justify-between border-b border-border ${isMobile ? 'p-2 pl-14' : 'p-4'}`}>
          {lifecycleWarning ? (
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {lifecycleWarning.icon && <lifecycleWarning.icon className="h-4 w-4 text-warning flex-shrink-0" />}
              <Badge variant={lifecycleWarning.variant === 'warning' ? 'destructive' : lifecycleWarning.variant} className="truncate text-xs">
                {lifecycleWarning.message}
              </Badge>
            </div>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-1 md:gap-2 flex-shrink-0">
            <GlobalSearchTrigger />
            
            {/* Hide less critical buttons on mobile */}
            {!isMobile && (
              <>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setPlannerOpen(true)}>
                        <Sparkles className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>AI Daily Planner</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <VoiceCommandButton />
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setHelpModalOpen(true)}>
                        <Keyboard className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>Keyboard Shortcuts (⌘/)</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </>
            )}
            
            <AIAlertCenter />
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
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
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {/* Content */}
        <div className={`flex-1 overflow-y-auto animate-fade-in ${isMobile ? 'p-3 pb-20' : 'p-4 lg:p-6'}`}>
          {children}
        </div>
        <GlobalSearchDialog />
        <KeyboardShortcutsHelp open={helpModalOpen} onOpenChange={setHelpModalOpen} />
        <DailyActionPlanner asSheet isOpen={plannerOpen} onOpenChange={setPlannerOpen} />
        <MobileQuickActionBar />
      </main>
    </div>
  );
};

export default MainLayout;
