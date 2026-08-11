import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface EmailAnalytics {
  totalSent: number;
  totalToday: number;
  totalThisMonth: number;
  repliesReceived: number;
  pendingFollowUps: number;
  openRate: number;
  clickRate: number;
  replyRate: number;
  bounceRate: number;
  byStatus: Record<string, number>;
  dailyTrend: { date: string; count: number }[];
  templatePerformance: { template: string; sent: number; opened: number; replied: number }[];
  userPerformance: { user_id: string; full_name: string; sent: number; replied: number }[];
}

export const useEmailAnalytics = (dateRange?: { from: string; to: string }) => {
  return useQuery({
    queryKey: ['email-analytics', dateRange],
    queryFn: async (): Promise<EmailAnalytics> => {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      // Fetch all email logs
      let query = (supabase.from('email_logs') as any)
        .select('id, status, direction, email_type, sender_email, sent_at, created_at');

      if (dateRange?.from) {
        query = query.gte('created_at', dateRange.from);
      }
      if (dateRange?.to) {
        query = query.lte('created_at', dateRange.to);
      }

      const { data: emails = [], error } = await query.order('created_at', { ascending: false }).limit(1000);
      if (error) throw error;

      // Fetch email events for open/click/reply tracking
      const emailIds = emails.map((e: any) => e.id);
      let events: any[] = [];
      if (emailIds.length > 0) {
        const { data: eventsData } = await (supabase
          .from('email_events') as any)
          .select('email_id, event_type')
          .in('email_id', emailIds.slice(0, 100));
        events = eventsData || [];
      }

      // Fetch pending follow-up count
      const { count: pendingFollowUps } = await (supabase
        .from('email_follow_up_tasks') as any)
        .select('id', { count: 'exact', head: false })
        .eq('status', 'pending');

      const totalSent = emails.filter((e: any) => e.direction === 'outgoing').length;
      const totalToday = emails.filter((e: any) =>
        e.direction === 'outgoing' && e.created_at >= todayStart
      ).length;
      const totalThisMonth = emails.filter((e: any) =>
        e.direction === 'outgoing' && e.created_at >= monthStart
      ).length;

      const openEvents = events.filter((e: any) => e.event_type === 'opened');
      const clickEvents = events.filter((e: any) => e.event_type === 'clicked');
      const replyEvents = events.filter((e: any) => e.event_type === 'replied');
      const bounceEvents = emails.filter((e: any) => e.status === 'bounced');

      const openRate = totalSent > 0 ? (openEvents.length / totalSent) * 100 : 0;
      const clickRate = totalSent > 0 ? (clickEvents.length / totalSent) * 100 : 0;
      const replyRate = totalSent > 0 ? (replyEvents.length / totalSent) * 100 : 0;
      const bounceRate = totalSent > 0 ? (bounceEvents.length / totalSent) * 100 : 0;

      // Status breakdown
      const byStatus: Record<string, number> = {};
      emails.forEach((e: any) => {
        byStatus[e.status] = (byStatus[e.status] || 0) + 1;
      });

      // Daily trend (last 30 days)
      const dailyMap: Record<string, number> = {};
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      emails
        .filter((e: any) => e.direction === 'outgoing' && new Date(e.created_at) >= thirtyDaysAgo)
        .forEach((e: any) => {
          const day = e.created_at.split('T')[0];
          dailyMap[day] = (dailyMap[day] || 0) + 1;
        });

      const dailyTrend = Object.entries(dailyMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Template performance
      const templateMap: Record<string, { sent: number; opened: number; replied: number }> = {};
      emails
        .filter((e: any) => e.direction === 'outgoing')
        .forEach((e: any) => {
          const key = e.email_type || 'manual';
          if (!templateMap[key]) templateMap[key] = { sent: 0, opened: 0, replied: 0 };
          templateMap[key].sent++;
        });

      const templatePerformance = Object.entries(templateMap).map(([template, stats]) => ({
        template,
        ...stats,
      }));

      // User-wise performance
      const userMap: Record<string, { sent: number; replied: number }> = {};
      emails
        .filter((e: any) => e.direction === 'outgoing')
        .forEach((e: any) => {
          const key = e.sender_email || 'unknown';
          if (!userMap[key]) userMap[key] = { sent: 0, replied: 0 };
          userMap[key].sent++;
        });

      const userPerformance = Object.entries(userMap).map(([email, stats]) => ({
        user_id: email,
        full_name: email,
        ...stats,
      }));

      return {
        totalSent,
        totalToday,
        totalThisMonth,
        repliesReceived: replyEvents.length,
        pendingFollowUps: pendingFollowUps || 0,
        openRate,
        clickRate,
        replyRate,
        bounceRate,
        byStatus,
        dailyTrend,
        templatePerformance,
        userPerformance,
      };
    },
  });
};
