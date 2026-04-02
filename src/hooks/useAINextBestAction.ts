import { useState, useMemo } from 'react';
import { differenceInDays, differenceInHours, parseISO } from 'date-fns';

export interface AIAction {
  type: string;
  title: string;
  reason: string;
  urgency: 'high' | 'medium' | 'low';
}

/**
 * Client-side heuristic engine for next-best-action recommendations.
 * Analyses entity data signals to produce prioritised action cards.
 */
export function useAINextBestAction(
  entityType: 'lead' | 'deal' | 'prospect' | 'client',
  entityId: string,
  entityData?: Record<string, any>,
) {
  const [dismissed, setDismissed] = useState<number[]>([]);

  const rawActions = useMemo<AIAction[]>(() => {
    if (!entityData) return [];
    const actions: AIAction[] = [];
    const now = new Date();

    // --- Staleness detection ---
    const lastActivity = entityData.updated_at || entityData.last_activity_at;
    if (lastActivity) {
      const daysSince = differenceInDays(now, parseISO(lastActivity));
      if (daysSince > 14) {
        actions.push({ type: 'call', title: 'Re-engage immediately', reason: `No activity for ${daysSince} days – at risk of going cold.`, urgency: 'high' });
      } else if (daysSince > 7) {
        actions.push({ type: 'follow_up', title: 'Schedule a follow-up', reason: `${daysSince} days since last activity. Keep momentum.`, urgency: 'medium' });
      } else if (daysSince > 3) {
        actions.push({ type: 'email', title: 'Send a check-in email', reason: 'Light touch to stay top-of-mind.', urgency: 'low' });
      }
    }

    // --- Deal-specific signals ---
    if (entityType === 'deal') {
      const status = entityData.status?.toLowerCase();
      const amount = entityData.amount || 0;

      if (status === 'proposal_sent' || status === 'proposal sent') {
        const proposalAge = entityData.proposal_sent_at
          ? differenceInDays(now, parseISO(entityData.proposal_sent_at))
          : null;
        if (proposalAge && proposalAge > 5) {
          actions.push({ type: 'call', title: 'Follow up on proposal', reason: `Proposal sent ${proposalAge} days ago with no response.`, urgency: 'high' });
        }
      }

      if (status === 'negotiation') {
        actions.push({ type: 'meeting', title: 'Schedule closing meeting', reason: 'Deal is in negotiation – push towards close.', urgency: 'medium' });
      }

      if (amount > 500000) {
        actions.push({ type: 'escalate', title: 'Involve senior leadership', reason: 'High-value deal – management sponsorship recommended.', urgency: 'medium' });
      }

      if (!entityData.deal_probability || entityData.deal_probability < 30) {
        actions.push({ type: 'note', title: 'Qualify deal further', reason: 'Low win probability – validate budget & timeline.', urgency: 'medium' });
      }
    }

    // --- Lead-specific signals ---
    if (entityType === 'lead') {
      const leadScore = entityData.lead_score;
      if (leadScore != null && leadScore >= 80) {
        actions.push({ type: 'call', title: 'Call hot lead now', reason: `Lead score is ${leadScore}/100 – convert before interest fades.`, urgency: 'high' });
      }

      const source = entityData.source?.toLowerCase();
      if (source === 'referral') {
        actions.push({ type: 'email', title: 'Send personalised intro', reason: 'Referral leads convert 4× higher – make a great first impression.', urgency: 'medium' });
      }

      if (entityData.status === 'New' || entityData.status === 'Unassigned') {
        actions.push({ type: 'follow_up', title: 'Make first contact', reason: 'New lead awaiting outreach.', urgency: 'high' });
      }
    }

    // --- Prospect signals ---
    if (entityType === 'prospect') {
      if (entityData.intent_level === 'hot') {
        actions.push({ type: 'call', title: 'Prioritise outreach', reason: 'Hot intent detected – high conversion potential.', urgency: 'high' });
      }
      if (entityData.conversion_probability && entityData.conversion_probability > 70) {
        actions.push({ type: 'follow_up', title: 'Convert to Lead', reason: `${entityData.conversion_probability}% conversion probability – ready for pipeline.`, urgency: 'medium' });
      }
    }

    // Deduplicate by type
    const seen = new Set<string>();
    return actions.filter(a => {
      if (seen.has(a.type + a.title)) return false;
      seen.add(a.type + a.title);
      return true;
    }).sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.urgency] - order[b.urgency];
    }).slice(0, 5);
  }, [entityType, entityId, entityData]);

  const actions = rawActions.filter((_, i) => !dismissed.includes(i));

  return {
    actions,
    isLoading: false,
    dismiss: (idx: number) => setDismissed(prev => [...prev, idx]),
  };
}
