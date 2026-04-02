import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { startOfDay, endOfDay, startOfMonth, endOfMonth, subMonths } from 'date-fns';

export type DatePreset = 'today' | 'current_month' | 'last_month' | 'custom';

export interface DashboardDateRange {
  from: Date;
  to: Date;
}

interface DashboardFilterContextValue {
  preset: DatePreset;
  dateRange: DashboardDateRange;
  setPreset: (preset: DatePreset) => void;
  setCustomRange: (from: Date, to: Date) => void;
  /** ISO strings for Supabase queries */
  fromISO: string;
  toISO: string;
}

const DashboardFilterContext = createContext<DashboardFilterContextValue | null>(null);

function getPresetRange(preset: DatePreset): DashboardDateRange {
  const now = new Date();
  switch (preset) {
    case 'today':
      return { from: startOfDay(now), to: endOfDay(now) };
    case 'current_month':
      return { from: startOfMonth(now), to: endOfDay(now) };
    case 'last_month': {
      const prev = subMonths(now, 1);
      return { from: startOfMonth(prev), to: endOfMonth(prev) };
    }
    default:
      return { from: startOfMonth(now), to: endOfDay(now) };
  }
}

export const DashboardFilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preset, setPresetState] = useState<DatePreset>('current_month');
  const [customRange, setCustomRangeState] = useState<DashboardDateRange | null>(null);

  const dateRange = useMemo(() => {
    if (preset === 'custom' && customRange) return customRange;
    return getPresetRange(preset);
  }, [preset, customRange]);

  const setPreset = useCallback((p: DatePreset) => {
    setPresetState(p);
    if (p !== 'custom') setCustomRangeState(null);
  }, []);

  const setCustomRange = useCallback((from: Date, to: Date) => {
    setPresetState('custom');
    setCustomRangeState({ from: startOfDay(from), to: endOfDay(to) });
  }, []);

  const fromISO = dateRange.from.toISOString();
  const toISO = dateRange.to.toISOString();

  return (
    <DashboardFilterContext.Provider value={{ preset, dateRange, setPreset, setCustomRange, fromISO, toISO }}>
      {children}
    </DashboardFilterContext.Provider>
  );
};

export const useDashboardFilter = () => {
  const ctx = useContext(DashboardFilterContext);
  if (!ctx) throw new Error('useDashboardFilter must be used within DashboardFilterProvider');
  return ctx;
};
