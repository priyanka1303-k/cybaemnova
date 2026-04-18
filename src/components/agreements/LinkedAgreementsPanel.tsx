import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLinkedAgreements } from '@/hooks/useLinkedAgreements';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, ExternalLink, Plus, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { usePermissions } from '@/hooks/usePermissions';

interface Props {
  /** Which foreign-key column on agreements to filter by */
  link: 'lead_id' | 'deal_id' | 'client_id';
  entityId: string | null | undefined;
  /** Compact (in detail sheet) vs full (page section) */
  variant?: 'compact' | 'full';
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  viewed: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  signed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  active: 'bg-primary/10 text-primary',
  expired: 'bg-destructive/10 text-destructive',
  terminated: 'bg-destructive/10 text-destructive',
};

const LinkedAgreementsPanel: React.FC<Props> = ({ link, entityId, variant = 'compact' }) => {
  const navigate = useNavigate();
  const { data: agreements = [], isLoading } = useLinkedAgreements(link, entityId);
  const { isAdmin, effectiveRoles } = usePermissions();
  const canSeeAgreements =
    isAdmin ||
    effectiveRoles.some((r) => ['legal', 'founder', 'tenant_admin', 'super_admin'].includes(String(r)));

  // Reference-only: if user can't see Agreements module, don't tease the data
  if (!canSeeAgreements) return null;

  const linkLabel = link === 'lead_id' ? 'lead' : link === 'deal_id' ? 'deal' : 'client';

  return (
    <Card className={variant === 'compact' ? 'border-dashed' : ''}>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          Linked Agreements
          {agreements.length > 0 && (
            <Badge variant="secondary" className="ml-1 text-xs">{agreements.length}</Badge>
          )}
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs"
          onClick={() => navigate('/agreements/list')}
        >
          <Plus className="h-3 w-3 mr-1" /> New
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : agreements.length === 0 ? (
          <p className="text-xs text-muted-foreground py-3 text-center">
            No agreements linked to this {linkLabel} yet.
          </p>
        ) : (
          <div className="space-y-2">
            {agreements.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 p-2.5 rounded-md border hover:bg-muted/40 transition cursor-pointer"
                onClick={() => navigate(`/agreements/${a.id}`)}
              >
                <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium truncate">{a.title}</span>
                    <Badge variant="outline" className="font-mono text-[10px] py-0 h-4">
                      {a.agreement_number}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                    <Badge className={`${STATUS_COLORS[a.status || 'draft']} text-[10px] py-0 h-4`}>
                      {a.status}
                    </Badge>
                    {a.created_at && <span>· {format(new Date(a.created_at), 'dd MMM yy')}</span>}
                    {a.contract_value && (
                      <span>· ₹{Number(a.contract_value).toLocaleString('en-IN')}</span>
                    )}
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LinkedAgreementsPanel;
