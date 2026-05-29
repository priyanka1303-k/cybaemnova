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
  // Founder mode has been permanently removed; app is locked to CRM mode.
  const mode: AppMode = 'crm';
  const setMode = (_newMode: AppMode) => {
    // no-op: founder mode disabled
  };
  const canAccessFounderMode = false;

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
