import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useAppraisals } from '@/hooks/useAppraisals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardCheck } from 'lucide-react';
import { finalRatingLabel } from '@/lib/appraisal/sections';

const MyAppraisals: React.FC = () => {
  const { user } = useAuth();
  const { data: appraisals = [], isLoading } = useAppraisals({ employeeId: user?.id });

  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">My Appraisals</h1>
          <p className="text-sm text-muted-foreground">Your performance appraisals across all cycles.</p>
        </div>

        {isLoading ? <div className="text-sm text-muted-foreground">Loading…</div>
          : appraisals.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">
              <ClipboardCheck className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <div>No appraisals assigned yet.</div>
            </CardContent></Card>
          ) : (
            <Card><CardContent className="p-0 divide-y">
              {appraisals.map((a) => (
                <Link key={a.id} to={`/hr/appraisals/${a.id}`} className="flex items-center justify-between p-3 hover:bg-muted/40 transition">
                  <div>
                    <div className="font-medium text-sm">Appraisal · {a.department_key || 'General'}</div>
                    <div className="text-xs text-muted-foreground">Last updated {new Date(a.updated_at).toLocaleDateString()}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-sm font-semibold">{a.final_score != null ? a.final_score : '—'}</div>
                      <div className="text-xs text-muted-foreground">{finalRatingLabel(a.final_score)}</div>
                    </div>
                    <Badge variant="outline" className="capitalize">{a.status.replace(/_/g, ' ')}</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </CardContent></Card>
          )}
      </div>
    </MainLayout>
  );
};

export default MyAppraisals;
