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
  { path: '/ai-action', label: 'AI', icon: Sparkles },
  { path: '/calling', label: 'Calls', icon: PhoneCall },
  { path: '/tasks', label: 'Tasks', icon: CheckSquare },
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
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/85 backdrop-blur-xl border-t border-border/60 shadow-[0_-8px_24px_-12px_hsl(var(--foreground)/0.08)] safe-area-pb">
        <div className="flex items-stretch justify-around h-16">
          {tabs.map((tab) => {
            const isAI = tab.path === '/ai-action';
            const isActive = !isAI && location.pathname.startsWith(tab.path);

            return (
              <button
                key={tab.path}
                onClick={() => (isAI ? handleAI() : navigate(tab.path))}
                aria-label={tab.label}
                className={cn(
                  'relative flex flex-col items-center justify-center flex-1 gap-1 transition-colors min-h-[44px] touch-manipulation',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground active:text-foreground',
                  isAI && 'text-primary',
                )}
              >
                {isActive && (
                  <span
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-b-full bg-primary"
                    aria-hidden
                  />
                )}
                {isAI ? (
                  <div className="w-12 h-12 -mt-6 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30 ring-4 ring-background">
                    <tab.icon className="h-5 w-5 text-white" />
                  </div>
                ) : (
                  <tab.icon
                    className={cn(
                      'h-[22px] w-[22px] transition-transform',
                      isActive && 'scale-110',
                    )}
                  />
                )}
                <span
                  className={cn(
                    'text-[10px] font-medium leading-none tracking-wide',
                    isAI && '-mt-0.5',
                  )}
                >
                  {tab.label}
                </span>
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
