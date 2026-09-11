import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Loader2, Wand2, UserCheck, MapPin, Briefcase, BarChart3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { fireCrmLeadAssignedNotify } from '@/lib/crmNotify';

interface SmartAssignmentEngineProps {
  leadId: string;
  leadCity?: string;
  leadServiceCategory?: string;
  leadSource?: string;
  currentAssigneeId?: string;
  onAssigned?: () => void;
}

interface AssignmentSuggestion {
  userId: string;
  userName: string;
  score: number;
  reasons: string[];
  workload: number;
  conversionRate: number;
}

export const SmartAssignmentEngine: React.FC<SmartAssignmentEngineProps> = ({
  leadId,
  leadCity,
  leadServiceCategory,
  leadSource,
  currentAssigneeId,
  onAssigned,
}) => {
  const { toast } = useToast();
  const [suggestions, setSuggestions] = useState<AssignmentSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string>('');

  const findBestAssignee = async () => {
    setIsLoading(true);
    try {
      // Fetch active sales users
      const { data: salesUsers } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['sales_executive', 'sales_manager']);

      if (!salesUsers?.length) {
        toast({ title: 'No sales users found', variant: 'destructive' });
        return;
      }

      const userIds = salesUsers.map(u => u.user_id);

      // Fetch profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      // Fetch current workload (open leads per user)
      const { data: leadCounts } = await supabase
        .from('leads')
        .select('assigned_to')
        .eq('is_archived', false)
        .in('assigned_to', userIds)
        .not('call_status', 'in', '("won","lost","not_interested")');

      const workloadMap = new Map<string, number>();
      leadCounts?.forEach(l => {
        workloadMap.set(l.assigned_to, (workloadMap.get(l.assigned_to) || 0) + 1);
      });

      // Fetch conversion rates (won / total)
      const { data: allLeads } = await supabase
        .from('leads')
        .select('assigned_to, call_status')
        .eq('is_archived', false)
        .in('assigned_to', userIds);

      const conversionMap = new Map<string, { total: number; won: number }>();
      allLeads?.forEach(l => {
        const current = conversionMap.get(l.assigned_to) || { total: 0, won: 0 };
        current.total++;
        if (l.call_status === 'won') current.won++;
        conversionMap.set(l.assigned_to, current);
      });

      // Score each user
      const scored: AssignmentSuggestion[] = userIds
        .filter(id => id !== currentAssigneeId)
        .map(userId => {
          const reasons: string[] = [];
          let score = 50; // base score

          // Workload factor (lower = better)
          const workload = workloadMap.get(userId) || 0;
          if (workload < 5) { score += 20; reasons.push('Low workload'); }
          else if (workload < 10) { score += 10; reasons.push('Moderate workload'); }
          else { score -= 10; reasons.push('High workload'); }

          // Conversion rate
          const conv = conversionMap.get(userId);
          const convRate = conv && conv.total > 0 ? (conv.won / conv.total) * 100 : 0;
          if (convRate > 30) { score += 20; reasons.push('High conversion rate'); }
          else if (convRate > 15) { score += 10; reasons.push('Good conversion rate'); }

          return {
            userId,
            userName: profileMap.get(userId) || 'Unknown',
            score: Math.min(100, Math.max(0, score)),
            reasons,
            workload,
            conversionRate: Math.round(convRate),
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      setSuggestions(scored);
      if (scored.length > 0) setSelectedUser(scored[0].userId);
    } catch (e: any) {
      toast({ title: 'Error finding assignees', description: e.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const assignUser = async () => {
    if (!selectedUser) return;
    try {
      const { data: userData } = await supabase.auth.getUser();

      // Add to lead_assignments junction table
      const { error } = await supabase.from('lead_assignments').upsert({
        lead_id: leadId,
        user_id: selectedUser,
      }, { onConflict: 'lead_id,user_id' });

      if (error) throw error;

      // Update leads table assigned_to and fetch updated lead details
      const { data: leadData } = await supabase
        .from('leads')
        .update({ assigned_to: selectedUser, last_updated_by: userData?.user?.id || null })
        .eq('id', leadId)
        .select('*')
        .maybeSingle();

      if (leadData) {
        fireCrmLeadAssignedNotify({
          lead_id: leadData.id,
          business_name: leadData.business_name,
          contact_person: leadData.contact_person,
          mobile: leadData.mobile,
          email: leadData.email,
          city: leadData.city,
          call_status: leadData.call_status,
          expected_amount: leadData.expected_amount,
          expected_currency: leadData.expected_currency,
          assigned_to: selectedUser,
          actor_user_id: userData?.user?.id,
          created_by_user_id: leadData.created_by_user_id,
          tenant_id: leadData.tenant_id,
        }).catch(err => console.error('Smart assignment email error:', err));
      }

      toast({ title: 'Prospect assigned successfully' });
      onAssigned?.();
    } catch (e: any) {
      toast({ title: 'Assignment failed', description: e.message, variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-primary" />
          Smart Assignment Engine
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Context badges */}
        <div className="flex gap-1.5 flex-wrap">
          {leadCity && (
            <Badge variant="outline" className="text-xs">
              <MapPin className="w-3 h-3 mr-1" /> {leadCity}
            </Badge>
          )}
          {leadServiceCategory && (
            <Badge variant="outline" className="text-xs">
              <Briefcase className="w-3 h-3 mr-1" /> {leadServiceCategory}
            </Badge>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={findBestAssignee}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Wand2 className="w-4 h-4 mr-2" />
          )}
          Find Best Assignee
        </Button>

        {suggestions.length > 0 && (
          <div className="space-y-2">
            {suggestions.map((s, i) => (
              <div
                key={s.userId}
                className={`p-2 rounded-lg border cursor-pointer transition-all ${
                  selectedUser === s.userId
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/40'
                }`}
                onClick={() => setSelectedUser(s.userId)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{s.userName}</span>
                    {i === 0 && <Badge className="bg-primary/10 text-primary text-[10px] px-1.5">Best Match</Badge>}
                  </div>
                  <Badge variant="outline" className="text-[10px]">{s.score}%</Badge>
                </div>
                <div className="flex gap-2 mt-1 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-0.5">
                    <BarChart3 className="w-3 h-3" /> {s.workload} leads
                  </span>
                  <span>• {s.conversionRate}% conv.</span>
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {s.reasons.map((r, j) => (
                    <Badge key={j} variant="secondary" className="text-[10px] px-1.5 py-0">{r}</Badge>
                  ))}
                </div>
              </div>
            ))}

            <Button
              size="sm"
              onClick={assignUser}
              disabled={!selectedUser}
              className="w-full"
            >
              Assign Selected User
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
