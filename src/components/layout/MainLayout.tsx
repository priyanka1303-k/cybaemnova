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

interface MainLayoutProps {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, allowedRoles }) => {
  const { user, role, isActive, lifecycleState, loading } = useAuth();
  const { helpModalOpen, setHelpModalOpen } = useKeyboardShortcuts();
  const [plannerOpen, setPlannerOpen] = useState(false);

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

  // Super Admin should use their dedicated layout
  if (role === 'super_admin') {
    return <Navigate to="/super-admin" replace />;
  }

  // Block deactivated users
  if (!isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-destructive mb-2">Account Deactivated</h1>
          <p className="text-muted-foreground">Your account has been deactivated. Please contact your administrator.</p>
        </div>
      </div>
    );
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  // Lifecycle state warnings
  const getLifecycleWarning = () => {
    switch (lifecycleState) {
      case 'on_pip':
        return {
          message: 'You are currently on a Performance Improvement Plan. Some features may be restricted.',
          icon: AlertTriangle,
          variant: 'warning' as const
        };
      case 'notice_period':
        return {
          message: 'You are in your notice period. New ownership assignments are disabled.',
          icon: Clock,
          variant: 'secondary' as const
        };
      case 'onboarding':
        return {
          message: 'Welcome! Complete your profile setup for full access.',
          icon: null,
          variant: 'default' as const
        };
      default:
        return null;
    }
  };

  const lifecycleWarning = getLifecycleWarning();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 min-h-screen max-md:ml-0">
        <SubscriptionStatusBanner />
        <div className="flex items-center justify-between p-4 border-b border-border">
          {lifecycleWarning && (
            <div className="flex items-center gap-2">
              {lifecycleWarning.icon && <lifecycleWarning.icon className="h-4 w-4 text-warning" />}
              <Badge variant={lifecycleWarning.variant === 'warning' ? 'destructive' : lifecycleWarning.variant}>
                {lifecycleWarning.message}
              </Badge>
            </div>
          )}
          {!lifecycleWarning && <div />}
          <div className="flex items-center gap-2">
            <GlobalSearchTrigger />
            
            {/* AI Daily Planner Button */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setPlannerOpen(true)}
                  >
                    <Sparkles className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>AI Daily Planner</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            
            {/* Voice Commands */}
            <VoiceCommandButton />
            
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setHelpModalOpen(true)}
                  >
                    <Keyboard className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Keyboard Shortcuts (⌘/)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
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
                  <div className="text-sm font-medium">{user?.email}</div>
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
        <div className="p-6 lg:p-8 animate-fade-in">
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
