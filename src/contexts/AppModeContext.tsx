import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

export type AppMode = 'crm' | 'founder';

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  canAccessFounderMode: boolean;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

export const AppModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { role } = useAuth();
  const [mode, setModeState] = useState<AppMode>('crm');

  const canAccessFounderMode = role === 'admin';

  // Reset to CRM mode if user doesn't have founder access
  useEffect(() => {
    if (!canAccessFounderMode && mode === 'founder') {
      setModeState('crm');
    }
  }, [canAccessFounderMode, mode]);

  const setMode = (newMode: AppMode) => {
    if (newMode === 'founder' && !canAccessFounderMode) return;
    setModeState(newMode);
  };

  return (
    <AppModeContext.Provider value={{ mode, setMode, canAccessFounderMode }}>
      {children}
    </AppModeContext.Provider>
  );
};

export const useAppMode = () => {
  const context = useContext(AppModeContext);
  if (context === undefined) {
    throw new Error('useAppMode must be used within an AppModeProvider');
  }
  return context;
};
