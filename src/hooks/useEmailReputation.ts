import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ReputationStat {
  id: string;
  domain_id: string;
  period_date: string;
  emails_sent: number;
  emails_delivered: number;
  emails_failed: number;
  emails_bounced: number;
  open_rate: number;
  click_rate: number;
  reply_rate: number;
  spam_complaints: number;
  reputation_score: number;
  reputation_level: string;
}

export const useEmailReputation = (domainId?: string) => {
  const { data: stats = [], isLoading } = useQuery({
    queryKey: ['email-reputation', domainId],
    queryFn: async () => {
      let query = supabase
        .from('email_reputation_stats')
        .select('*')
        .order('period_date', { ascending: false })
        .limit(30);
      if (domainId) query = query.eq('domain_id', domainId);
      const { data, error } = await query;
      if (error) throw error;
      return data as ReputationStat[];
    },
  });

  const latest = stats[0] || null;

  const totals = stats.reduce(
    (acc, s) => ({
      sent: acc.sent + (s.emails_sent || 0),
      delivered: acc.delivered + (s.emails_delivered || 0),
      failed: acc.failed + (s.emails_failed || 0),
      bounced: acc.bounced + (s.emails_bounced || 0),
      spam: acc.spam + (s.spam_complaints || 0),
    }),
    { sent: 0, delivered: 0, failed: 0, bounced: 0, spam: 0 }
  );

  return { stats, latest, totals, isLoading };
};
