import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle, Circle, ClipboardList, AlertTriangle } from 'lucide-react';
import { useBillingSop, SOP_STAGES } from '@/hooks/useBillingSop';
import { formatDate } from '@/lib/formatters';

interface BillingSopChecklistProps {
  closureId: string;
  isDeliveryRole?: boolean;
}

const ROLE_COLORS: Record<string, string> = {
  sales: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  billing: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  admin: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
};

const BillingSopChecklist: React.FC<BillingSopChecklistProps> = ({
  closureId,
  isDeliveryRole = false,
}) => {
  const { checklist, isLoading, updateStage, getCompletionProgress, getCurrentStage, stages } = useBillingSop(closureId);

  const progress = getCompletionProgress();
  const currentStage = getCurrentStage();

  const handleToggleStage = async (stageKey: string, checked: boolean) => {
    await updateStage.mutateAsync({
      stageKey: stageKey as any,
      completed: checked,
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  // Delivery role can only view status, not financial details
  if (isDeliveryRole) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <ClipboardList className="w-4 h-4" />
            Billing Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Progress value={progress.percentage} className="h-2" />
            <p className="text-sm text-muted-foreground">
              {progress.completed} of {progress.total} stages complete
            </p>
            {currentStage && (
              <Badge variant="outline">
                Current: {currentStage.label}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              Billing SOP Checklist
            </CardTitle>
            <CardDescription>
              Track billing workflow stages
            </CardDescription>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{progress.percentage}%</p>
            <p className="text-xs text-muted-foreground">
              {progress.completed}/{progress.total} complete
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={progress.percentage} className="h-2" />

        <div className="space-y-3">
          {stages.map((stage, index) => {
            const isCompleted = checklist?.[stage.key] === true;
            const timestampKey = `${stage.key}_at` as keyof typeof checklist;
            const completedAt = checklist?.[timestampKey] as string | null;
            const isCurrentStage = currentStage?.key === stage.key;

            return (
              <div
                key={stage.key}
                className={`flex items-start gap-3 p-3 rounded-lg border ${
                  isCompleted
                    ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800'
                    : isCurrentStage
                    ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                    : 'bg-muted/30 border-muted'
                }`}
              >
                <div className="pt-0.5">
                  <Checkbox
                    id={stage.key}
                    checked={isCompleted}
                    onCheckedChange={(checked) => handleToggleStage(stage.key, checked as boolean)}
                    disabled={updateStage.isPending}
                  />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={stage.key}
                      className={`font-medium ${isCompleted ? 'line-through text-muted-foreground' : ''}`}
                    >
                      {stage.label}
                    </Label>
                    <Badge className={ROLE_COLORS[stage.role]} variant="outline">
                      {stage.role}
                    </Badge>
                    {isCurrentStage && !isCompleted && (
                      <Badge className="bg-blue-100 text-blue-700">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Current
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {stage.description}
                  </p>
                  {isCompleted && completedAt && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                      ✓ Completed on {formatDate(completedAt)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {checklist?.notes && (
          <div className="pt-3 border-t">
            <p className="text-sm text-muted-foreground">
              <strong>Notes:</strong> {checklist.notes}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BillingSopChecklist;
