import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Filter, Clock, User, Shield, FileText, Cookie, LogIn, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface AuditLog {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  action_category: string;
  action_type: string;
  description: string;
  metadata: any;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'login', label: 'Login' },
  { value: 'consent', label: 'Consent' },
  { value: 'cookie', label: 'Cookie' },
  { value: 'data_change', label: 'Data Change' },
  { value: 'privacy', label: 'Privacy' },
  { value: 'export', label: 'Export' },
];

const categoryIcon = (cat: string) => {
  switch (cat) {
    case 'login': return <LogIn className="w-3.5 h-3.5" />;
    case 'consent': return <Shield className="w-3.5 h-3.5" />;
    case 'cookie': return <Cookie className="w-3.5 h-3.5" />;
    case 'data_change': return <FileText className="w-3.5 h-3.5" />;
    case 'privacy': return <Shield className="w-3.5 h-3.5" />;
    default: return <Clock className="w-3.5 h-3.5" />;
  }
};

const categoryColor = (cat: string) => {
  switch (cat) {
    case 'login': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
    case 'consent': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
    case 'cookie': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
    case 'data_change': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
    case 'privacy': return 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300';
    default: return 'bg-muted text-muted-foreground';
  }
};

const ComplianceAuditLogs = () => {
  const { role } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const isAdmin = ['super_admin', 'admin', 'tenant_admin'].includes(role || '');
  const isManager = (role || '').includes('manager');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const params: Record<string, any> = {
      p_limit: 100,
      p_offset: 0,
    };
    if (category !== 'all') params.p_category = category;
    if (searchTerm) params.p_action_type = searchTerm;
    if (fromDate) params.p_from_date = new Date(fromDate).toISOString();
    if (toDate) params.p_to_date = new Date(toDate + 'T23:59:59').toISOString();

    const { data, error } = await supabase.rpc('get_compliance_audit_logs' as any, params);
    if (!error && data) {
      setLogs(data as AuditLog[]);
    }
    setLoading(false);
  }, [category, searchTerm, fromDate, toDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Audit Logs
            <Badge variant="outline" className="text-[10px] ml-1">
              {isAdmin ? 'Full Access' : isManager ? 'Team View' : 'Personal'}
            </Badge>
          </CardTitle>
          <Button size="sm" variant="outline" onClick={fetchLogs} className="h-7 text-xs gap-1">
            <RefreshCw className="w-3 h-3" /> Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search actions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[150px] h-8 text-xs">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value} className="text-xs">{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-[140px] h-8 text-xs"
            placeholder="From"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-[140px] h-8 text-xs"
            placeholder="To"
          />
        </div>

        {/* Log Table */}
        <ScrollArea className="h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Shield className="w-8 h-8 mb-2 opacity-30" />
              <p className="text-sm">No audit logs found</p>
            </div>
          ) : (
            <div className="space-y-1">
              {logs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors border-b last:border-0">
                  <div className="mt-0.5 text-muted-foreground">{categoryIcon(log.action_category)}</div>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`text-[9px] px-1.5 py-0 ${categoryColor(log.action_category)}`}>
                        {log.action_category}
                      </Badge>
                      <span className="text-xs font-medium text-foreground">{log.action_type}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{log.description}</p>
                    {(isAdmin || isManager) && log.user_name && (
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <User className="w-2.5 h-2.5" />
                        {log.user_name} ({log.user_email})
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0 whitespace-nowrap">
                    {format(new Date(log.created_at), 'dd MMM HH:mm')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default ComplianceAuditLogs;
