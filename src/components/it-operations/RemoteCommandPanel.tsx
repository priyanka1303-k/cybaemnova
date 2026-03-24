import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import {
  Terminal, Send, Loader2, CheckCircle, XCircle, Clock,
  AlertTriangle, Shield
} from 'lucide-react';
import { format } from 'date-fns';

interface RemoteCommandPanelProps {
  deviceId: string;
  deviceName: string;
}

const DANGEROUS_PATTERNS = [
  'rm -rf /', 'mkfs', 'dd if=', ':(){:|:&};:', 'shutdown', 'reboot', 'format c:'
];

const QUICK_COMMANDS = [
  { label: 'System Info', cmd: 'uname -a', type: 'shell' },
  { label: 'Disk Usage', cmd: 'df -h', type: 'shell' },
  { label: 'Memory', cmd: 'free -m', type: 'shell' },
  { label: 'CPU Load', cmd: 'uptime', type: 'shell' },
  { label: 'Top Processes', cmd: 'ps aux --sort=-%cpu | head -10', type: 'shell' },
  { label: 'Network', cmd: 'ip addr show', type: 'shell' },
  { label: 'Services', cmd: 'systemctl list-units --type=service --state=running', type: 'shell' },
  { label: 'Logs (last 50)', cmd: 'journalctl -n 50 --no-pager', type: 'shell' },
];

const statusConfig: Record<string, { icon: React.ReactNode; color: string }> = {
  pending: { icon: <Clock className="w-3.5 h-3.5" />, color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  sent: { icon: <Send className="w-3.5 h-3.5" />, color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  completed: { icon: <CheckCircle className="w-3.5 h-3.5" />, color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  failed: { icon: <XCircle className="w-3.5 h-3.5" />, color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  timeout: { icon: <AlertTriangle className="w-3.5 h-3.5" />, color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
};

const RemoteCommandPanel: React.FC<RemoteCommandPanelProps> = ({ deviceId, deviceName }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { tenant } = useTenant();
  const queryClient = useQueryClient();
  const [command, setCommand] = useState('');
  const [commandType, setCommandType] = useState('shell');
  const [timeout, setTimeout] = useState(60);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: commands = [], isLoading } = useQuery({
    queryKey: ['remote-commands', deviceId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('remote_commands')
        .select('*')
        .eq('device_id', deviceId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 5000,
  });

  const sendCommand = useMutation({
    mutationFn: async (cmd: string) => {
      // Client-side security check
      const lower = cmd.toLowerCase().trim();
      for (const pattern of DANGEROUS_PATTERNS) {
        if (lower.includes(pattern.toLowerCase())) {
          throw new Error(`Blocked: command matches dangerous pattern "${pattern}"`);
        }
      }

      const { error } = await (supabase as any)
        .from('remote_commands')
        .insert({
          tenant_id: tenant?.id,
          device_id: deviceId,
          command: cmd,
          command_type: commandType,
          issued_by: user?.id,
          timeout_seconds: timeout,
          status: 'pending',
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['remote-commands', deviceId] });
      setCommand('');
      toast({ title: 'Command sent', description: 'Waiting for agent to execute...' });
    },
    onError: (e: Error) => {
      toast({ title: 'Command blocked', description: e.message, variant: 'destructive' });
    },
  });

  const handleSend = () => {
    if (!command.trim()) return;
    sendCommand.mutate(command.trim());
  };

  const handleQuickCommand = (cmd: string) => {
    sendCommand.mutate(cmd);
  };

  return (
    <div className="space-y-4">
      {/* Command Input */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Terminal className="w-4 h-4" /> Remote Command Execution
          </CardTitle>
          <CardDescription className="text-xs">
            Send commands to <strong>{deviceName}</strong>. Agent will execute and return output.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Security Notice */}
          <div className="flex items-start gap-2 bg-muted/50 border border-dashed rounded-lg p-2.5">
            <Shield className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-[11px] text-muted-foreground">
              Commands are validated against security rules. Dangerous commands (rm -rf, format, shutdown) are blocked.
              All executions are logged and auditable.
            </p>
          </div>

          {/* Quick Commands */}
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">Quick Commands:</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_COMMANDS.map(qc => (
                <Button
                  key={qc.cmd}
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => handleQuickCommand(qc.cmd)}
                  disabled={sendCommand.isPending}
                >
                  {qc.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Command */}
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                placeholder="Enter command (e.g., df -h, systemctl status nginx)"
                value={command}
                onChange={e => setCommand(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                className="font-mono text-sm"
              />
            </div>
            <Select value={commandType} onValueChange={setCommandType}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shell">Shell</SelectItem>
                <SelectItem value="powershell">PowerShell</SelectItem>
                <SelectItem value="cmd">CMD</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleSend} disabled={!command.trim() || sendCommand.isPending} size="sm">
              {sendCommand.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Command History */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Command History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : commands.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No commands sent yet.</p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {commands.map((cmd: any) => {
                const st = statusConfig[cmd.status] || statusConfig.pending;
                const isExpanded = expandedId === cmd.id;
                return (
                  <div
                    key={cmd.id}
                    className="border rounded-lg p-3 cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => setExpandedId(isExpanded ? null : cmd.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Badge className={`text-[10px] shrink-0 ${st.color}`}>
                          {st.icon}
                          <span className="ml-1">{cmd.status}</span>
                        </Badge>
                        <code className="text-xs font-mono truncate">{cmd.command}</code>
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {format(new Date(cmd.created_at), 'HH:mm:ss')}
                      </span>
                    </div>

                    {isExpanded && (
                      <div className="mt-2 space-y-2">
                        <div className="grid grid-cols-3 gap-2 text-[11px]">
                          <div>
                            <span className="text-muted-foreground">Type:</span> {cmd.command_type}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Exit Code:</span> {cmd.exit_code ?? '—'}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Issued:</span> {format(new Date(cmd.created_at), 'dd MMM HH:mm')}
                          </div>
                        </div>
                        {cmd.output && (
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-1">Output:</p>
                            <pre className="bg-muted/70 rounded p-2 text-[11px] font-mono overflow-x-auto max-h-48 whitespace-pre-wrap">
                              {cmd.output}
                            </pre>
                          </div>
                        )}
                        {cmd.error_message && (
                          <div>
                            <p className="text-[10px] text-destructive mb-1">Error:</p>
                            <pre className="bg-destructive/10 rounded p-2 text-[11px] font-mono overflow-x-auto text-destructive">
                              {cmd.error_message}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RemoteCommandPanel;
