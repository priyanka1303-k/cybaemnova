import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pencil, Trash2, Sliders, RotateCw, ArrowRightCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { PERIOD_LABELS, TYPE_LABELS, useTargets, type TargetWithAchievement } from '@/hooks/useTargets';

interface Props {
  targets: TargetWithAchievement[];
  onEdit?: (t: TargetWithAchievement) => void;
  onAdjust?: (t: TargetWithAchievement) => void;
  showActions?: boolean;
}

const TargetTable: React.FC<Props> = ({ targets, onEdit, onAdjust, showActions = true }) => {
  const { deleteTarget, recompute, carryForward } = useTargets();

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Range</TableHead>
            <TableHead className="text-right">Target</TableHead>
            <TableHead className="text-right">Achieved</TableHead>
            <TableHead className="text-right">%</TableHead>
            <TableHead>Status</TableHead>
            {showActions && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {targets.length === 0 && (
            <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No targets yet</TableCell></TableRow>
          )}
          {targets.map(t => {
            const pct = t.achievement?.achievement_percent || 0;
            const status = t.achievement?.status || 'on_track';
            return (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.user_name || '—'}</TableCell>
                <TableCell>{TYPE_LABELS[t.target_type]}</TableCell>
                <TableCell>{PERIOD_LABELS[t.target_period]}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {format(new Date(t.target_start_date), 'd MMM')} – {format(new Date(t.target_end_date), 'd MMM yy')}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(t.achievement?.effective_target || t.target_amount)}
                </TableCell>
                <TableCell className="text-right text-green-600 font-medium">
                  {formatCurrency(t.achievement?.achieved_revenue || 0)}
                </TableCell>
                <TableCell className={cn(
                  'text-right font-semibold',
                  pct >= 100 && 'text-green-600',
                  pct >= 50 && pct < 100 && 'text-amber-600',
                  pct < 50 && 'text-red-600',
                )}>
                  {Math.round(pct)}%
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn(
                    'capitalize text-[10px]',
                    status === 'exceeded' && 'border-green-500/40 text-green-600',
                    status === 'on_track' && 'border-amber-500/40 text-amber-600',
                    status === 'at_risk' && 'border-red-500/40 text-red-600',
                  )}>
                    {status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                {showActions && (
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" title="Recalculate" onClick={() => recompute.mutate(t.id)}>
                        <RotateCw className="h-3.5 w-3.5" />
                      </Button>
                      {t.carry_forward_enabled && (
                        <Button variant="ghost" size="icon" title="Carry forward deficit" onClick={() => carryForward.mutate(t.id)}>
                          <ArrowRightCircle className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {onAdjust && (
                        <Button variant="ghost" size="icon" title="Manual adjustment" onClick={() => onAdjust(t)}>
                          <Sliders className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {onEdit && (
                        <Button variant="ghost" size="icon" title="Edit" onClick={() => onEdit(t)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" title="Delete" onClick={() => {
                        if (confirm('Delete this target?')) deleteTarget.mutate(t.id);
                      }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

export default TargetTable;
