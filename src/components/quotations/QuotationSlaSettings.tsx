import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Edit2, Save, X, Globe } from 'lucide-react';
import { useQuotationSlaConfig, QuotationSlaConfig } from '@/hooks/useQuotationSla';

const STAGE_LABELS: Record<string, string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  sent_to_client: 'Sent to Client',
};

const QuotationSlaSettings: React.FC = () => {
  const { slaConfigs, isLoading, updateSlaConfig } = useQuotationSlaConfig();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<{ sla_hours: number; warning_hours: number }>({
    sla_hours: 24,
    warning_hours: 6,
  });

  const startEdit = (config: QuotationSlaConfig) => {
    setEditingId(config.id);
    setEditData({
      sla_hours: config.sla_hours,
      warning_hours: config.warning_hours,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({ sla_hours: 24, warning_hours: 6 });
  };

  const saveEdit = async (id: string) => {
    await updateSlaConfig.mutateAsync({
      id,
      sla_hours: editData.sla_hours,
      warning_hours: editData.warning_hours,
    });
    setEditingId(null);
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          Quotation SLA Configuration
        </CardTitle>
        <CardDescription>
          Configure time limits for quotation workflow transitions. Alerts will be triggered when deadlines approach or are breached.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transition</TableHead>
              <TableHead>SLA (Hours)</TableHead>
              <TableHead>Warning (Hours Before)</TableHead>
              <TableHead className="w-28">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slaConfigs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                  No SLA configurations found
                </TableCell>
              </TableRow>
            ) : (
              slaConfigs.map((config) => (
                <TableRow key={config.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{STAGE_LABELS[config.stage_from] || config.stage_from}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-medium">{STAGE_LABELS[config.stage_to] || config.stage_to}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {editingId === config.id ? (
                      <Input
                        type="number"
                        className="w-24"
                        value={editData.sla_hours}
                        onChange={(e) => setEditData({ ...editData, sla_hours: parseInt(e.target.value) || 0 })}
                        min={1}
                      />
                    ) : (
                      <span className="font-mono">{config.sla_hours}h</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === config.id ? (
                      <Input
                        type="number"
                        className="w-24"
                        value={editData.warning_hours}
                        onChange={(e) => setEditData({ ...editData, warning_hours: parseInt(e.target.value) || 0 })}
                        min={1}
                      />
                    ) : (
                      <span className="font-mono">{config.warning_hours}h</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === config.id ? (
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => saveEdit(config.id)}
                          disabled={updateSlaConfig.isPending}
                        >
                          {updateSlaConfig.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 text-green-600" />
                          )}
                        </Button>
                        <Button size="icon" variant="ghost" onClick={cancelEdit}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button size="icon" variant="ghost" onClick={() => startEdit(config)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default QuotationSlaSettings;
