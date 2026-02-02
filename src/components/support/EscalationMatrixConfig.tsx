import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Save, Clock } from 'lucide-react';
import { useItilGovernance, SEVERITY_LABELS, ItilSeverity } from '@/hooks/useItilGovernance';

export const EscalationMatrixConfig = () => {
  const { escalationMatrix, severitySlaConfig, updateEscalationRule, updateSeveritySla, isLoading } = useItilGovernance();
  const [editingRule, setEditingRule] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});

  if (isLoading) {
    return <div className="p-4 text-muted-foreground">Loading configuration...</div>;
  }

  const handleEditRule = (ruleId: string, field: string, value: any) => {
    setEditValues(prev => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], [field]: value }
    }));
    setEditingRule(ruleId);
  };

  const saveRule = async (ruleId: string) => {
    if (editValues[ruleId]) {
      const rule = escalationMatrix.find(r => r.id === ruleId);
      await updateEscalationRule.mutateAsync({
        id: ruleId,
        ...rule,
        ...editValues[ruleId],
      });
      setEditingRule(null);
      setEditValues(prev => {
        const updated = { ...prev };
        delete updated[ruleId];
        return updated;
      });
    }
  };

  const formatMinutes = (mins: number) => {
    if (mins < 60) return `${mins} min`;
    if (mins < 1440) return `${(mins / 60).toFixed(1)} hrs`;
    return `${(mins / 1440).toFixed(1)} days`;
  };

  return (
    <div className="space-y-6">
      {/* Severity SLA Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            SLA by Severity
          </CardTitle>
          <CardDescription>
            Configure response time targets based on severity level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Severity</TableHead>
                <TableHead>SLA Hours</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {severitySlaConfig.map((config) => (
                <TableRow key={config.id}>
                  <TableCell>
                    <Badge variant={config.severity === 'sev_1' || config.severity === 'sev_2' ? 'destructive' : 'secondary'}>
                      {SEVERITY_LABELS[config.severity as ItilSeverity].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={editValues[config.id]?.sla_hours ?? config.sla_hours}
                      onChange={(e) => handleEditRule(config.id, 'sla_hours', parseInt(e.target.value))}
                      className="w-20"
                      min={1}
                    />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {SEVERITY_LABELS[config.severity as ItilSeverity].description}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingRule === config.id && (
                      <Button size="sm" onClick={() => saveRule(config.id)}>
                        <Save className="h-4 w-4 mr-1" /> Save
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Escalation Matrix Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Escalation Matrix
          </CardTitle>
          <CardDescription>
            Configure automatic escalation rules based on severity and time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Severity</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Escalate After</TableHead>
                <TableHead>Escalate To</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Chat</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {escalationMatrix.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell>
                    <Badge variant={rule.severity === 'sev_1' || rule.severity === 'sev_2' ? 'destructive' : 'secondary'}>
                      Sev {rule.severity.split('_')[1]}
                    </Badge>
                  </TableCell>
                  <TableCell>Level {rule.escalation_level}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={editValues[rule.id]?.escalate_after_minutes ?? rule.escalate_after_minutes}
                      onChange={(e) => handleEditRule(rule.id, 'escalate_after_minutes', parseInt(e.target.value))}
                      className="w-20"
                      min={1}
                    />
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({formatMinutes(editValues[rule.id]?.escalate_after_minutes ?? rule.escalate_after_minutes)})
                    </span>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={editValues[rule.id]?.escalate_to_role ?? rule.escalate_to_role}
                      onValueChange={(v) => handleEditRule(rule.id, 'escalate_to_role', v)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="team_lead">Team Lead</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="founder">Founder</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={editValues[rule.id]?.notify_via_email ?? rule.notify_via_email}
                      onCheckedChange={(v) => handleEditRule(rule.id, 'notify_via_email', v)}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={editValues[rule.id]?.notify_via_chat ?? rule.notify_via_chat}
                      onCheckedChange={(v) => handleEditRule(rule.id, 'notify_via_chat', v)}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={editValues[rule.id]?.is_active ?? rule.is_active}
                      onCheckedChange={(v) => handleEditRule(rule.id, 'is_active', v)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    {editingRule === rule.id && (
                      <Button size="sm" onClick={() => saveRule(rule.id)}>
                        <Save className="h-4 w-4 mr-1" /> Save
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
