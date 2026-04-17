import type { ProspectStatus } from '@/hooks/useProspects';

/**
 * Standardized lead-status taxonomy used across the Prospect Dashboard.
 * Maps high-level UI buckets → set of granular DB statuses.
 */
export type LeadBucket = 'new' | 'contacted' | 'interested' | 'qualified' | 'not_qualified' | 'converted';

export const LEAD_BUCKETS: { key: LeadBucket; label: string; color: string; bg: string; border: string; icon: string }[] = [
  { key: 'new', label: 'New', color: 'text-slate-700 dark:text-slate-300', bg: 'bg-slate-500/10', border: 'border-slate-300 dark:border-slate-700', icon: '🆕' },
  { key: 'contacted', label: 'Contacted', color: 'text-blue-700 dark:text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-300 dark:border-blue-700', icon: '📞' },
  { key: 'interested', label: 'Interested', color: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-300 dark:border-amber-700', icon: '💡' },
  { key: 'qualified', label: 'Qualified', color: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-300 dark:border-emerald-700', icon: '✅' },
  { key: 'not_qualified', label: 'Not Qualified', color: 'text-red-700 dark:text-red-400', bg: 'bg-red-500/10', border: 'border-red-300 dark:border-red-700', icon: '❌' },
  { key: 'converted', label: 'Converted', color: 'text-green-800 dark:text-green-300', bg: 'bg-green-600/15', border: 'border-green-400 dark:border-green-700', icon: '🔄' },
];

/**
 * Inclusive Qualified bucket — per product spec, Qualified counts:
 *   interested, requirement_received, meeting_scheduled, proposal_sent, converted_to_lead
 * (Converted is therefore a SUBSET of Qualified — Qualified ≥ Converted.)
 */
export const STATUS_TO_BUCKET: Record<ProspectStatus, LeadBucket> = {
  not_called: 'new',

  call_attempted: 'contacted',
  connected: 'contacted',
  contacted: 'contacted',
  not_reachable: 'contacted',
  mail_sent: 'contacted',
  callback_scheduled: 'contacted',
  follow_up_required: 'contacted',
  nurturing: 'contacted',

  interested: 'interested',
  requirement_received: 'interested',

  meeting_scheduled: 'qualified',
  proposal_sent: 'qualified',

  not_interested: 'not_qualified',
  do_not_call: 'not_qualified',

  converted_to_lead: 'converted',
};

/** Statuses that qualify a prospect under the inclusive "Qualified Leads" rule. */
export const QUALIFIED_STATUSES: ProspectStatus[] = [
  'interested',
  'requirement_received',
  'meeting_scheduled',
  'proposal_sent',
  'converted_to_lead',
];

export const NEW_STATUSES: ProspectStatus[] = ['not_called'];
export const CONTACTED_STATUSES: ProspectStatus[] = [
  'call_attempted', 'connected', 'contacted', 'not_reachable',
  'mail_sent', 'callback_scheduled', 'follow_up_required', 'nurturing',
];
export const INTERESTED_STATUSES: ProspectStatus[] = ['interested', 'requirement_received'];
export const NOT_QUALIFIED_STATUSES: ProspectStatus[] = ['not_interested', 'do_not_call'];
export const CONVERTED_STATUSES: ProspectStatus[] = ['converted_to_lead'];

export const BUCKET_TO_STATUSES: Record<LeadBucket, ProspectStatus[]> = {
  new: NEW_STATUSES,
  contacted: CONTACTED_STATUSES,
  interested: INTERESTED_STATUSES,
  qualified: QUALIFIED_STATUSES,
  not_qualified: NOT_QUALIFIED_STATUSES,
  converted: CONVERTED_STATUSES,
};

export const isQualifiedStatus = (status?: string | null): boolean =>
  !!status && QUALIFIED_STATUSES.includes(status as ProspectStatus);

export const isConverted = (p: { status?: string | null; is_converted?: boolean | null }): boolean =>
  p.status === 'converted_to_lead' || !!p.is_converted;
