import React from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ExternalLink, Mail, Phone } from 'lucide-react';

export interface DuplicateMatchRow {
  id: string;
  primary: string;        // display name (business / contact)
  email?: string | null;
  mobile?: string | null;
  status?: string | null; // call_status / payment_status
  score: number;
  match_reason: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matches: DuplicateMatchRow[];
  entityLabel: string;        // 'lead' | 'deal'
  onContinue: () => void;     // proceed and create — caller will tag as duplicate after
  onCancel?: () => void;
  onView?: (id: string) => void;
}

const scoreVariant = (s: number): 'destructive' | 'default' | 'secondary' => {
  if (s >= 95) return 'destructive';
  if (s >= 80) return 'default';
  return 'secondary';
};

export const DuplicateWarningDialog: React.FC<Props> = ({
  open, onOpenChange, matches, entityLabel, onContinue, onCancel, onView,
}) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Possible duplicate {entityLabel}{matches.length > 1 ? 's' : ''} detected
          </AlertDialogTitle>
          <AlertDialogDescription>
            We found {matches.length} existing {entityLabel}{matches.length > 1 ? 's' : ''} that look similar to what you're entering.
            You can review them, continue anyway (the new {entityLabel} will be tagged <span className="font-medium">Duplicate</span>), or cancel.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="max-h-[320px] overflow-y-auto rounded-md border divide-y">
          {matches.map(m => (
            <div key={m.id} className="p-3 flex items-start justify-between gap-3 hover:bg-muted/40">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm truncate">{m.primary || '—'}</span>
                  <Badge variant={scoreVariant(m.score)} className="text-[10px]">
                    {Math.round(m.score)}% · {m.match_reason}
                  </Badge>
                  {m.status && <Badge variant="outline" className="text-[10px] capitalize">{m.status.replace(/_/g, ' ')}</Badge>}
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {m.email && <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{m.email}</span>}
                  {m.mobile && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{m.mobile}</span>}
                </div>
              </div>
              {onView && (
                <Button type="button" variant="ghost" size="sm" onClick={() => onView(m.id)}>
                  View <ExternalLink className="h-3 w-3 ml-1" />
                </Button>
              )}
            </div>
          ))}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel entry</AlertDialogCancel>
          <AlertDialogAction onClick={onContinue} className="bg-warning text-warning-foreground hover:bg-warning/90">
            Continue anyway & tag as duplicate
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DuplicateWarningDialog;
