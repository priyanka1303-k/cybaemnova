import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileWarning, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { useWorkItemRca, RcaCategory, RCA_CATEGORY_LABELS } from '@/hooks/useItilGovernance';

interface RcaFormProps {
  workItemId: string;
  severity: string;
  requiresRca: boolean;
  rcaCompleted: boolean;
}

export const RcaForm = ({ workItemId, severity, requiresRca, rcaCompleted }: RcaFormProps) => {
  const { rca, isLoading, createRca, updateRca } = useWorkItemRca(workItemId);
  const [isEditing, setIsEditing] = useState(!rca);
  
  const [formData, setFormData] = useState({
    root_cause_category: rca?.root_cause_category || 'technology' as RcaCategory,
    root_cause_description: rca?.root_cause_description || '',
    corrective_action: rca?.corrective_action || '',
    preventive_action: rca?.preventive_action || '',
    target_completion_date: rca?.target_completion_date || '',
    status: rca?.status || 'pending' as 'pending' | 'in_progress' | 'completed',
  });

  if (!requiresRca && !rca) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileWarning className="h-5 w-5" />
            Root Cause Analysis
          </CardTitle>
          <CardDescription>
            RCA is optional for Severity 3/4 issues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            Add Optional RCA
          </Button>
        </CardContent>
      </Card>
    );
  }

  const handleSubmit = async () => {
    if (rca) {
      await updateRca.mutateAsync({ id: rca.id, ...formData });
    } else {
      await createRca.mutateAsync(formData);
    }
    setIsEditing(false);
  };

  if (isLoading) {
    return <div className="p-4 text-muted-foreground">Loading RCA...</div>;
  }

  if (rca && !isEditing) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileWarning className="h-5 w-5" />
              Root Cause Analysis
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant={rca.status === 'completed' ? 'default' : 'secondary'}>
                {rca.status === 'completed' ? (
                  <><CheckCircle className="h-3 w-3 mr-1" /> Completed</>
                ) : rca.status === 'in_progress' ? (
                  <><Clock className="h-3 w-3 mr-1" /> In Progress</>
                ) : (
                  <><AlertTriangle className="h-3 w-3 mr-1" /> Pending</>
                )}
              </Badge>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                Edit
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Category</Label>
            <p className="font-medium">{RCA_CATEGORY_LABELS[rca.root_cause_category]}</p>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Root Cause Description</Label>
            <p className="text-sm">{rca.root_cause_description}</p>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Corrective Action</Label>
            <p className="text-sm">{rca.corrective_action}</p>
          </div>
          {rca.preventive_action && (
            <div>
              <Label className="text-xs text-muted-foreground">Preventive Action</Label>
              <p className="text-sm">{rca.preventive_action}</p>
            </div>
          )}
          {rca.target_completion_date && (
            <div>
              <Label className="text-xs text-muted-foreground">Target Completion</Label>
              <p className="text-sm">{new Date(rca.target_completion_date).toLocaleDateString()}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={requiresRca && !rcaCompleted ? 'border-destructive' : ''}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileWarning className="h-5 w-5" />
          Root Cause Analysis
          {requiresRca && !rcaCompleted && (
            <Badge variant="destructive">Required for {severity}</Badge>
          )}
        </CardTitle>
        <CardDescription>
          Document the root cause, corrective and preventive actions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Root Cause Category *</Label>
          <Select
            value={formData.root_cause_category}
            onValueChange={(v) => setFormData({ ...formData, root_cause_category: v as RcaCategory })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.entries(RCA_CATEGORY_LABELS) as [RcaCategory, string][]).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Root Cause Description *</Label>
          <Textarea
            value={formData.root_cause_description}
            onChange={(e) => setFormData({ ...formData, root_cause_description: e.target.value })}
            placeholder="Describe the root cause of the issue..."
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>Corrective Action *</Label>
          <Textarea
            value={formData.corrective_action}
            onChange={(e) => setFormData({ ...formData, corrective_action: e.target.value })}
            placeholder="What action was taken to fix this specific issue?"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>Preventive Action</Label>
          <Textarea
            value={formData.preventive_action}
            onChange={(e) => setFormData({ ...formData, preventive_action: e.target.value })}
            placeholder="What steps will prevent similar issues in future?"
            rows={2}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Target Completion Date</Label>
            <Input
              type="date"
              value={formData.target_completion_date}
              onChange={(e) => setFormData({ ...formData, target_completion_date: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>RCA Status</Label>
            <Select
              value={formData.status}
              onValueChange={(v) => setFormData({ ...formData, status: v as 'pending' | 'in_progress' | 'completed' })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-2 pt-4">
          <Button
            onClick={handleSubmit}
            disabled={!formData.root_cause_description || !formData.corrective_action || createRca.isPending || updateRca.isPending}
          >
            {rca ? 'Update RCA' : 'Save RCA'}
          </Button>
          {rca && (
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
