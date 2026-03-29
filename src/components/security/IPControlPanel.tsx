import { useState } from 'react';
import { useIPControl } from '@/hooks/useIPControl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const IPControlPanel = () => {
  const { rules, isLoading, addRule, toggleRule, deleteRule } = useIPControl();
  const { toast } = useToast();
  const [newIP, setNewIP] = useState('');
  const [newType, setNewType] = useState<'allow' | 'block'>('block');
  const [newDesc, setNewDesc] = useState('');

  const handleAdd = async () => {
    if (!newIP.trim()) return;
    try {
      await addRule.mutateAsync({ ip_address: newIP.trim(), rule_type: newType, description: newDesc || undefined });
      toast({ title: `IP ${newType === 'block' ? 'blocked' : 'allowed'} successfully` });
      setNewIP('');
      setNewDesc('');
    } catch {
      toast({ title: 'Failed to add IP rule', variant: 'destructive' });
    }
  };

  if (isLoading) return <div className="text-muted-foreground text-sm p-4">Loading IP rules...</div>;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Shield className="h-4 w-4" />
          IP Access Control
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add new rule */}
        <div className="flex gap-2">
          <Input
            placeholder="IP Address (e.g. 192.168.1.0/24)"
            value={newIP}
            onChange={(e) => setNewIP(e.target.value)}
            className="flex-1"
          />
          <Select value={newType} onValueChange={(v: 'allow' | 'block') => setNewType(v)}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="allow">Allow</SelectItem>
              <SelectItem value="block">Block</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder="Description"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-[160px]"
          />
          <Button size="sm" onClick={handleAdd} disabled={addRule.isPending}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {/* Rules list */}
        {rules.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No IP rules configured</p>
        ) : (
          <div className="space-y-2">
            {rules.map((rule) => (
              <div key={rule.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                <div className="flex items-center gap-3">
                  <Badge variant={rule.rule_type === 'block' ? 'destructive' : 'default'}>
                    {rule.rule_type.toUpperCase()}
                  </Badge>
                  <div>
                    <p className="text-sm font-mono text-foreground">{rule.ip_address}</p>
                    {rule.description && (
                      <p className="text-xs text-muted-foreground">{rule.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7"
                    onClick={() => toggleRule.mutate({ id: rule.id, is_active: !rule.is_active })}
                  >
                    {rule.is_active ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-destructive"
                    onClick={() => deleteRule.mutate(rule.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default IPControlPanel;
