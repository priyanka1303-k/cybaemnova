import React from 'react';
import { useAppMode } from '@/contexts/AppModeContext';
import { LayoutDashboard, Target } from 'lucide-react';
import { cn } from '@/lib/utils';

const ModeSwitcher: React.FC = () => {
  const { mode, setMode, canAccessFounderMode } = useAppMode();

  if (!canAccessFounderMode) return null;

  return (
    <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
      <button
        onClick={() => setMode('crm')}
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
          mode === 'crm'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <LayoutDashboard className="w-4 h-4" />
        CRM
      </button>
      <button
        onClick={() => setMode('founder')}
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
          mode === 'founder'
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Target className="w-4 h-4" />
        Founder
      </button>
    </div>
  );
};

export default ModeSwitcher;
