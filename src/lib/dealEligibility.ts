/**
 * Deal eligibility helpers for incentive & target attainment.
 *
 * Rule: Only WON deals with payment received count toward target/incentive.
 *  - payment_status = 'paid'    → full closure.amount is eligible
 *  - payment_status = 'partial' → sum of payment_milestones.received_amount
 *  - payment_status = 'pending' → 0
 *
 * Attribution: primary assignee (closures.assigned_to) gets 100% credit.
 * Collaborators are tracked separately and do NOT receive target/incentive credit.
 */
import { supabase } from '@/integrations/supabase/client';

export interface ClosureLike {
  id: string;
  amount?: number | null;
  payment_status?: string | null;
  assigned_to?: string | null;
  is_archived?: boolean | null;
  created_at?: string;
  payment_type?: string | null;
  total_value?: number | null;
}

/**
 * Effective deal value used for targets/leaderboard/forecast.
 * - Recurring deals (monthly/quarterly/yearly/custom) → full contract `total_value`
 * - One-time / fallback → `amount`
 */
export const getEffectiveDealAmount = (c: ClosureLike): number => {
  const recurring = c.payment_type && ['monthly', 'quarterly', 'yearly', 'custom'].includes(c.payment_type);
  if (recurring && Number(c.total_value || 0) > 0) return Number(c.total_value);
  return Number(c.amount || 0);
};

export interface MilestoneLike {
  closure_id: string;
  received_amount?: number | null;
}

const isRecurring = (c: ClosureLike): boolean =>
  !!c.payment_type && ['monthly', 'quarterly', 'yearly', 'custom'].includes(c.payment_type)
  && Number(c.total_value || 0) > 0;

export const isEligibleClosure = (c: ClosureLike): boolean => {
  if (c.is_archived) return false;
  // Recurring deals: always count full contract value as committed revenue
  if (isRecurring(c)) return true;
  // One-time deals: must have payment received
  return c.payment_status === 'paid' || c.payment_status === 'partial';
};

/**
 * Eligible revenue for a single closure, given an optional milestones lookup.
 * - paid → full amount
 * - partial → sum of received_amount across milestones (or 0 if none provided)
 * - other → 0
 */
export const getEligibleRevenue = (
  c: ClosureLike,
  milestonesByClosure?: Map<string, MilestoneLike[]>
): number => {
  if (c.is_archived) return 0;
  // Recurring deals: full contract total_value counts regardless of payment_status
  if (c.payment_type && ['monthly','quarterly','yearly','custom'].includes(c.payment_type) && Number(c.total_value || 0) > 0) {
    return Number(c.total_value);
  }
  if (c.payment_status === 'paid') return getEffectiveDealAmount(c);
  if (c.payment_status === 'partial') {
    const ms = milestonesByClosure?.get(c.id) || [];
    return ms.reduce((s, m) => s + Number(m.received_amount || 0), 0);
  }
  return 0;
};

/**
 * Fetch payment milestones for a set of closure IDs and return
 * a Map keyed by closure_id.
 */
export const fetchMilestonesMap = async (
  closureIds: string[]
): Promise<Map<string, MilestoneLike[]>> => {
  const map = new Map<string, MilestoneLike[]>();
  if (!closureIds.length) return map;
  const { data } = await supabase
    .from('payment_milestones')
    .select('closure_id, received_amount')
    .in('closure_id', closureIds);
  (data || []).forEach((m: any) => {
    if (!m.closure_id) return;
    const arr = map.get(m.closure_id) || [];
    arr.push(m);
    map.set(m.closure_id, arr);
  });
  return map;
};

/**
 * Bulk: total eligible revenue across a set of closures.
 * Automatically pulls milestones for any 'partial' closures.
 */
export const sumEligibleRevenue = async (closures: ClosureLike[]): Promise<number> => {
  const partialIds = closures.filter(c => c.payment_status === 'partial').map(c => c.id);
  const milestones = partialIds.length ? await fetchMilestonesMap(partialIds) : undefined;
  return closures.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);
};

/** Count of eligible (paid or partial) closures. */
export const countEligibleDeals = (closures: ClosureLike[]): number =>
  closures.filter(isEligibleClosure).length;
