import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, User, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const MarketingTimeTracking: React.FC = () => {
  const { user } = useAuth();

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['marketing_time_entries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('*, user:profiles!time_entries_user_id_fkey(full_name)')
        .eq('module_type', 'marketing')
        .order('entry_date', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
  });

  const totalHours = entries.reduce((s: number, e: any) => s + (e.hours || 0), 0);
  const billableHours = entries.filter((e: any) => e.is_billable).reduce((s: number, e: any) => s + (e.hours || 0), 0);

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Hours</p>
            <p className="text-2xl font-bold text-foreground">{totalHours.toFixed(1)}h</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Billable Hours</p>
            <p className="text-2xl font-bold text-foreground">{billableHours.toFixed(1)}h</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Entries</p>
            <p className="text-2xl font-bold text-foreground">{entries.length}</p>
          </CardContent>
        </Card>
      </div>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Clock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-medium text-foreground">No Time Entries</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Log time with module type "marketing" to see entries here.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link to="/my-time-tracker">Go to Time Tracker</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 text-muted-foreground font-medium">Date</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">User</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Description</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Hours</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Billable</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e: any) => (
                  <tr key={e.id} className="border-b hover:bg-muted/30">
                    <td className="p-3">{format(new Date(e.entry_date), 'dd MMM yyyy')}</td>
                    <td className="p-3">{e.user?.full_name || '—'}</td>
                    <td className="p-3 text-muted-foreground truncate max-w-[200px]">{e.related_record_name || e.notes || '—'}</td>
                    <td className="p-3 text-right font-medium">{(e.hours || 0).toFixed(1)}h</td>
                    <td className="p-3 text-center">
                      <Badge variant={e.is_billable ? 'default' : 'outline'} className="text-xs">
                        {e.is_billable ? 'Yes' : 'No'}
                      </Badge>
                    </td>
                    <td className="p-3 text-center">
                      <Badge variant="outline" className="text-xs">{e.approval_status || 'pending'}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MarketingTimeTracking;
