import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/AuthContext';
import { LayoutDashboard, Users, PhoneCall, CheckSquare, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavTab {
  path: string;
  label: string;
  icon: React.ElementType;
}

const tabs: NavTab[] = [
  { path: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { path: '/leads', label: 'Leads', icon: Users },
  { path: '/calling', label: 'Calls', icon: PhoneCall },
  { path: '/tasks', label: 'Tasks', icon: CheckSquare },
  { path: '/ai-action', label: 'AI', icon: Sparkles },
];

export const MobileBottomNav: React.FC = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  if (!isMobile || !user) return null;

  const handleAI = () => {
    window.dispatchEvent(new CustomEvent('open-action-planner'));
  };

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-lg border-t border-border/50 safe-area-pb">
        <div className="flex items-stretch justify-around h-14">
          {tabs.map((tab) => {
            const isAI = tab.path === '/ai-action';
            const isActive = !isAI && location.pathname.startsWith(tab.path);

            return (
              <button
                key={tab.path}
                onClick={() => isAI ? handleAI() : navigate(tab.path)}
                className={cn(
                  'flex flex-col items-center justify-center flex-1 gap-0.5 transition-colors',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground active:text-foreground',
                  isAI && 'text-primary'
                )}
              >
                {isAI ? (
                  <div className="w-9 h-9 -mt-4 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/25">
                    <tab.icon className="h-4 w-4 text-white" />
                  </div>
                ) : (
                  <tab.icon className={cn('h-5 w-5', isActive && 'scale-110')} />
                )}
                <span className={cn(
                  'text-[10px] font-medium leading-none',
                  isAI && '-mt-0.5'
                )}>
                  {tab.label}
                </span>
                {isActive && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
      {/* Spacer to prevent content from hiding behind nav */}
      <div className="h-16" />
    </>
  );
};
