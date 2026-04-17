import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, User } from 'lucide-react';
import { PROSPECT_STATUS_LABELS } from '@/hooks/useProspects';
import type { LeadBucket } from './ProspectDashboardConstants';
import { LEAD_BUCKETS } from './ProspectDashboardConstants';
import { cn } from '@/lib/utils';

interface DrillProspect {
  id: string;
  business_name: string | null;
  contact_person: string | null;
  mobile: string | null;
  status: string | null;
  ai_score: number | null;
  assigned_to: string | null;
  created_at: string;
}

interface ProspectDrillDownSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bucket: LeadBucket | null;
  prospects: DrillProspect[];
  profileMap: Map<string, string>;
}

export const ProspectDrillDownSheet: React.FC<ProspectDrillDownSheetProps> = ({
  open, onOpenChange, bucket, prospects, profileMap,
}) => {
  const navigate = useNavigate();
  const meta = bucket ? LEAD_BUCKETS.find(b => b.key === bucket) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-border/60">
          <SheetTitle className="flex items-center gap-2 text-base">
            {meta && <span className="text-lg">{meta.icon}</span>}
            <span>{meta?.label || 'Prospects'}</span>
            <Badge variant="secondary" className="ml-2">{prospects.length}</Badge>
          </SheetTitle>
          <SheetDescription className="text-xs">
            {prospects.length === 0
              ? 'No prospects in this bucket for the current filters.'
              : `Showing ${prospects.length} prospect${prospects.length === 1 ? '' : 's'} matching this status.`}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-1.5">
            {prospects.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground py-12">
                No prospects to display
              </div>
            ) : (
              prospects.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    onOpenChange(false);
                    navigate(`/prospect/${p.id}`);
                  }}
                  className={cn(
                    'w-full text-left flex items-start gap-3 p-3 rounded-lg border border-border/40',
                    'bg-card hover:bg-muted/40 hover:border-border transition-colors',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate">{p.business_name || 'Unnamed'}</p>
                      {p.ai_score != null && (
                        <Badge variant="outline" className="text-[10px] h-5 shrink-0">
                          {p.ai_score}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {p.contact_person || '—'} · {p.mobile || 'No phone'}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge variant="outline" className="text-[10px] h-5">
                        {PROSPECT_STATUS_LABELS[p.status as keyof typeof PROSPECT_STATUS_LABELS] || p.status}
                      </Badge>
                      {p.assigned_to && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                          <User className="h-3 w-3" />
                          {profileMap.get(p.assigned_to) || 'Unknown'}
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};

export default ProspectDrillDownSheet;
