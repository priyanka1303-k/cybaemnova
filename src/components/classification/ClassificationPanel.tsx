import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Save, TrendingUp } from 'lucide-react';
import {
  CLASSIFICATION_OPTIONS,
  EntityType,
  useCustomerClassification,
  useEngagementMetrics,
} from '@/hooks/useCustomerClassification';

interface Props {
  entityType: EntityType;
  entityId: string;
}

const priorityClass: Record<string, string> = {
  platinum: 'bg-slate-900 text-white',
  gold: 'bg-yellow-500 text-white',
  silver: 'bg-zinc-400 text-white',
  standard: 'bg-muted text-foreground',
};

const ClassificationPanel: React.FC<Props> = ({ entityType, entityId }) => {
  const { classification, isLoading, save, isSaving } = useCustomerClassification(entityType, entityId);
  const { data: metrics } = useEngagementMetrics(entityType, entityId);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (classification) setForm(classification);
  }, [classification]);

  const set = (k: string, v: string) => setForm((f: any) => ({ ...f, [k]: v || null }));

  if (isLoading) return <div className="text-sm text-muted-foreground p-4">Loading…</div>;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Customer Classification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(['customer_size','revenue_potential','relationship_status','industry_type','support_priority'] as const).map((key) => (
            <div key={key} className="grid grid-cols-3 items-center gap-2">
              <Label className="capitalize text-xs col-span-1">{key.replace('_',' ')}</Label>
              <div className="col-span-2">
                <Select value={form[key] || ''} onValueChange={(v) => set(key, v)}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {(CLASSIFICATION_OPTIONS as any)[key].map((o: any) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-1 pt-1">
            {form.customer_size && <Badge variant="secondary">{form.customer_size.replace('_',' ')}</Badge>}
            {form.revenue_potential && <Badge variant="outline">{form.revenue_potential} value</Badge>}
            {form.relationship_status && <Badge>{form.relationship_status.replace('_',' ')}</Badge>}
            {form.support_priority && <Badge className={priorityClass[form.support_priority]}>{form.support_priority}</Badge>}
          </div>
          <Button size="sm" onClick={() => save(form)} disabled={isSaving} className="w-full">
            <Save className="w-3 h-3 mr-1" /> {isSaving ? 'Saving…' : 'Save Classification'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Engagement Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Stat label="Meetings (90d)" value={metrics?.meetings_90d ?? 0} />
            <Stat label="Total Meetings" value={metrics?.meetings_total ?? 0} />
            <Stat label="Actions Completed" value={`${metrics?.actions_completed ?? 0}/${metrics?.actions_total ?? 0}`} />
            <Stat label="Follow-up Rate" value={`${metrics?.follow_up_completion_rate ?? 0}%`} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: any }) => (
  <div className="rounded-md border p-2">
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="font-semibold">{value}</div>
  </div>
);

export default ClassificationPanel;
