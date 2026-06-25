import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useAppraisals } from '@/hooks/useAppraisals';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { ChevronRight, Users } from 'lucide-react';
import { finalRatingLabel } from '@/lib/appraisal/sections';

const TeamAppraisals: React.FC = () => {
  const { user } = useAuth();
  const { data: appraisals = [], isLoading } = useAppraisals({ managerId: user?.id });

  const pending = appraisals.filter(a => a.status === 'self_submitted');
  const rest = appraisals.filter(a => a.status !== 'self_submitted');

  const Row = ({ a }: { a: typeof appraisals[number] }) => (
    <Link to={`/hr/appraisals/${a.id}`} className="flex items-center justify-between p-3 hover:bg-muted/40 transition">
      <div>
        <div className="font-medium text-sm">{a.employee_user_id.slice(0, 8)} · {a.department_key || '—'}</div>
        <div className="text-xs text-muted-foreground">Updated {new Date(a.updated_at).toLocaleDateString()}</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-sm font-semibold">{a.final_score ?? '—'}</div>
          <div className="text-xs text-muted-foreground">{finalRatingLabel(a.final_score)}</div>
        </div>
        <Badge variant={a.status === 'self_submitted' ? 'default' : 'outline'} className="capitalize">{a.status.replace(/_/g, ' ')}</Badge>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </Link>
  );

  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Team Appraisals</h1>
          <p className="text-sm text-muted-foreground">Review performance appraisals for your direct reports.</p>
        </div>

        {isLoading ? <div className="text-sm text-muted-foreground">Loading…</div>
          : appraisals.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <div>No appraisals to review.</div>
            </CardContent></Card>
          ) : (
            <>
              {pending.length > 0 && (
                <Card><CardContent className="p-0">
                  <div className="p-3 text-xs uppercase text-muted-foreground font-medium border-b">Pending Your Review ({pending.length})</div>
                  <div className="divide-y">{pending.map(a => <Row key={a.id} a={a} />)}</div>
                </CardContent></Card>
              )}
              {rest.length > 0 && (
                <Card><CardContent className="p-0">
                  <div className="p-3 text-xs uppercase text-muted-foreground font-medium border-b">All ({rest.length})</div>
                  <div className="divide-y">{rest.map(a => <Row key={a.id} a={a} />)}</div>
                </CardContent></Card>
              )}
            </>
          )}
      </div>
    </MainLayout>
  );
};

export default TeamAppraisals;
