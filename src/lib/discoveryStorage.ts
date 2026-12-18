// Discovery storage - config only (localStorage).
// NOTE: The old localStorage-based prospect pipeline is DISABLED.
// All prospects now go directly to the database via the ai-prospect-discovery edge function.

// One-time cleanup: remove old fake/generated prospect data from localStorage
(function cleanupOldProspectData() {
  try {
    localStorage.removeItem('futura_it_discovered_prospects');
  } catch { /* ignore */ }
})();

export interface DiscoveredProspect {
  id: string;
  company_name: string;
  primary_contact_name: string | null;
  primary_contact_email: string | null;
  primary_contact_phone: string | null;
  website: string | null;
  industry: string | null;
  country: string | null;
  city: string | null;
  employee_count: string | null;
  lead_score: number;
  lead_classification: 'hot' | 'warm' | 'cold';
  intent_level: 'low' | 'medium' | 'high';
  status: 'new' | 'enriched' | 'converted';
  source: string;
  discovery_signals: string[];
  ai_research_summary: string | null;
  discovered_at: string;
  updated_at: string;
}

export interface DiscoveryTargetCriteria {
  targetIndustry: string;
  targetCountry: string;
  targetCity: string;
  employeeRange: string;
  signalTypes: string[];
}

export interface DiscoveryConfig {
  enabled: boolean;
  frequencyHours: number;
  dailyCap: number;
  lastRunAt: string | null;
  nextRunAt: string | null;
  status: 'running' | 'paused' | 'error' | 'idle';
  lastError: string | null;
  totalDiscoveredToday: number;
  todayDate: string;
  criteria: DiscoveryTargetCriteria;
}

export interface DiscoveryLog {
  timestamp: string;
  prospectsFound: number;
  duplicatesSkipped: number;
  errors: string[];
  status: 'success' | 'partial' | 'error';
}

const PROSPECTS_KEY = 'futura_it_discovered_prospects';
const CONFIG_KEY = 'futura_it_discovery_config';
const LOGS_KEY = 'futura_it_discovery_logs';

const DEFAULT_CRITERIA: DiscoveryTargetCriteria = {
  targetIndustry: 'IT Services, FinTech, Healthcare, E-Commerce',
  targetCountry: 'India',
  targetCity: 'Mumbai, Bangalore, Delhi, Hyderabad, Pune',
  employeeRange: '50-500',
  signalTypes: ['Cloud/DevOps hiring', 'Cybersecurity roles', 'IT Manager hiring', 'Funding announcements'],
};

// --- Config ---

export const getDiscoveryConfig = (): DiscoveryConfig => {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const config = JSON.parse(raw) as DiscoveryConfig;
      // Reset daily count if new day
      const today = new Date().toISOString().split('T')[0];
      if (config.todayDate !== today) {
        config.totalDiscoveredToday = 0;
        config.todayDate = today;
        saveDiscoveryConfig(config);
      }
      // Ensure criteria exists for older configs
      if (!config.criteria) {
        config.criteria = DEFAULT_CRITERIA;
        saveDiscoveryConfig(config);
      }
      return config;
    }
  } catch (e) {
    console.error('Failed to read discovery config:', e);
  }
  const defaultConfig: DiscoveryConfig = {
    enabled: false,
    frequencyHours: 6,
    dailyCap: 50,
    lastRunAt: null,
    nextRunAt: null,
    status: 'idle',
    lastError: null,
    totalDiscoveredToday: 0,
    todayDate: new Date().toISOString().split('T')[0],
    criteria: DEFAULT_CRITERIA,
  };
  saveDiscoveryConfig(defaultConfig);
  return defaultConfig;
};

export const saveDiscoveryConfig = (config: DiscoveryConfig): void => {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save discovery config:', e);
  }
};

// --- Prospects ---

export const getDiscoveredProspects = (): DiscoveredProspect[] => {
  try {
    const raw = localStorage.getItem(PROSPECTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to read prospects:', e);
    return [];
  }
};

export const appendProspects = (newProspects: DiscoveredProspect[]): { added: number; duplicates: number } => {
  const existing = getDiscoveredProspects();
  const existingKeys = new Set(
    existing.map(p => `${p.company_name.toLowerCase()}|${(p.city || '').toLowerCase()}`)
  );

  let added = 0;
  let duplicates = 0;

  for (const prospect of newProspects) {
    const key = `${prospect.company_name.toLowerCase()}|${(prospect.city || '').toLowerCase()}`;
    if (existingKeys.has(key)) {
      duplicates++;
    } else {
      existing.push(prospect);
      existingKeys.add(key);
      added++;
    }
  }

  try {
    localStorage.setItem(PROSPECTS_KEY, JSON.stringify(existing));
  } catch (e) {
    console.error('Failed to save prospects:', e);
    if (existing.length > 500) {
      const trimmed = existing.slice(-500);
      localStorage.setItem(PROSPECTS_KEY, JSON.stringify(trimmed));
    }
  }

  return { added, duplicates };
};

export const clearDiscoveredProspects = (): void => {
  localStorage.removeItem(PROSPECTS_KEY);
};

// --- Logs ---

export const getDiscoveryLogs = (): DiscoveryLog[] => {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const addDiscoveryLog = (log: DiscoveryLog): void => {
  const logs = getDiscoveryLogs();
  logs.unshift(log);
  const trimmed = logs.slice(0, 50);
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(trimmed));
  } catch {
    localStorage.setItem(LOGS_KEY, JSON.stringify(trimmed.slice(0, 20)));
  }
};
