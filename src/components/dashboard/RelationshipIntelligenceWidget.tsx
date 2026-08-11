import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, ListChecks, Star, TrendingUp } from 'lucide-react';

const RelationshipIntelligenceWidget: React.FC = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  const { data } = useQuery({
    queryKey: ['relationship_intel', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString();
      const now = new Date().toISOString();
      const [meetings, pending, key] = await Promise.all([
        (supabase as any).from('meetings').select('id', { count: 'exact', head: false })
          .eq('tenant_id', tenantId).gte('start_time', now).lte('start_time', weekAhead),
        (supabase as any).from('meeting_actions').select('id', { count: 'exact', head: false })
          .eq('tenant_id', tenantId).neq('status', 'completed'),
        (supabase as any).from('customer_classifications').select('*')
          .eq('tenant_id', tenantId).in('relationship_status', ['key_account', 'strategic']).limit(10),
      ]);
      return {
        meetingsWeek: meetings.count || 0,
        pendingActions: pending.count || 0,
        keyAccounts: key.data || [],
      };
    },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="w-4 h-4" /> Relationship Intelligence
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <Stat icon={<Calendar className="w-4 h-4" />} label="Meetings (7d)" value={data?.meetingsWeek ?? 0} />
          <Stat icon={<ListChecks className="w-4 h-4" />} label="Pending follow-ups" value={data?.pendingActions ?? 0} />
          <Stat icon={<Star className="w-4 h-4" />} label="Key accounts" value={data?.keyAccounts?.length ?? 0} />
        </div>
        {data?.keyAccounts && data.keyAccounts.length > 0 && (
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-2">Strategic & Key Accounts</div>
            <div className="flex flex-wrap gap-1">
              {data.keyAccounts.map((c: any) => (
                <Badge key={c.id} variant="secondary" className="text-xs">
                  {c.entity_type}/{c.entity_id.slice(0, 6)} • {c.relationship_status}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Stat = ({ icon, label, value }: any) => (
  <div className="rounded-md border p-3">
    <div className="flex items-center gap-2 text-muted-foreground text-xs">{icon}{label}</div>
    <div className="text-2xl font-bold mt-1">{value}</div>
  </div>
);

export default RelationshipIntelligenceWidget;
