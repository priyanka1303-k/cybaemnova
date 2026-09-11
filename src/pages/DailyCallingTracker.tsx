import React from 'react';
import { format } from 'date-fns';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Search, Calendar } from 'lucide-react';
import { useDailyCallLogs, DailyCallLog, CALL_OUTCOME_LABELS, CallOutcome } from '@/hooks/useDailyCallLogs';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/contexts/AuthContext';
import { AddCallDialog } from '@/components/calling/AddCallDialog';
import { ConvertCallDialog } from '@/components/calling/ConvertCallDialog';
import { CallLogTable } from '@/components/calling/CallLogTable';
import { CallingStatsCards } from '@/components/calling/CallingStatsCards';
import { CallingTargetProgress } from '@/components/calling/CallingTargetProgress';

const DailyCallingTracker: React.FC = () => {
  const { role } = useAuth();
  const today = new Date().toISOString().split('T')[0];
  
  const [dateFilter, setDateFilter] = React.useState(today);
  const [salesExecFilter, setSalesExecFilter] = React.useState<string>('');
  const [outcomeFilter, setOutcomeFilter] = React.useState<string>('');
  const [searchQuery, setSearchQuery] = React.useState('');
  
  // Conversion dialog state
  const [convertDialog, setConvertDialog] = React.useState<{
    open: boolean;
    callData: { id: string; business_name: string; mobile: string; city?: string; contact_person?: string } | null;
    type: 'lead' | 'deal' | null;
  }>({ open: false, callData: null, type: null });

  const { callLogs, isLoading, stats } = useDailyCallLogs(dateFilter, salesExecFilter);
  const { users } = useUsers();

  const salesExecutives = users?.filter(u => u.role === 'sales_executive' || u.role === 'admin') || [];

  // Filter call logs
  const filteredLogs = React.useMemo(() => {
    if (!callLogs) return [];
    
    return callLogs.filter(log => {
      // Outcome filter
      if (outcomeFilter && log.call_outcome !== outcomeFilter) return false;
      
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          (log.business_name?.toLowerCase() || '').includes(query) ||
          (log.mobile || '').includes(query) ||
          (log.contact_person?.toLowerCase() || '').includes(query)
        );
      }
      
      return true;
    });
  }, [callLogs, outcomeFilter, searchQuery]);

  const handleCallAdded = (callData: { id: string; call_outcome: CallOutcome; business_name: string; mobile: string; city?: string }) => {
    if (callData.call_outcome === 'interested') {
      // Show conversion options dialog
      setConvertDialog({
        open: true,
        callData: {
          id: callData.id,
          business_name: callData.business_name,
          mobile: callData.mobile,
          city: callData.city,
        },
        type: null, // User will choose
      });
    }
  };

  const handleConvert = (callLog: DailyCallLog, type: 'lead' | 'deal') => {
    setConvertDialog({
      open: true,
      callData: {
        id: callLog.id,
        business_name: callLog.business_name,
        mobile: callLog.mobile,
        city: callLog.city || undefined,
        contact_person: callLog.contact_person || undefined,
      },
      type,
    });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Daily Calling Tracker</h1>
            <p className="text-muted-foreground">
              Log calls, track outcomes, and convert interested prospects
            </p>
          </div>
          <AddCallDialog onCallAdded={handleCallAdded} />
        </div>

        {/* Target Progress */}
        <CallingTargetProgress compact />

        {/* Stats Cards */}
        <CallingStatsCards stats={stats} />

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or mobile..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="pl-9 w-40"
              />
            </div>

            <Select value={outcomeFilter || "all"} onValueChange={(val) => setOutcomeFilter(val === "all" ? "" : val)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Outcomes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                {(Object.entries(CALL_OUTCOME_LABELS) as [CallOutcome, string][]).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {role === 'admin' && (
              <Select value={salesExecFilter || "all"} onValueChange={(val) => setSalesExecFilter(val === "all" ? "" : val)}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Sales Executives" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sales Executives</SelectItem>
                  {salesExecutives.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* Call Logs Table */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <CallLogTable callLogs={filteredLogs} onConvert={handleConvert} />
        )}

        {/* Conversion Dialog */}
        <ConvertCallDialog
          open={convertDialog.open}
          onOpenChange={(open) => setConvertDialog(prev => ({ ...prev, open }))}
          callData={convertDialog.callData}
          conversionType={convertDialog.type}
        />

        {/* Conversion Type Selection Dialog */}
        {convertDialog.open && !convertDialog.type && convertDialog.callData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80">
            <div className="bg-card p-6 rounded-lg shadow-lg max-w-sm w-full space-y-4">
              <h3 className="text-lg font-semibold">Convert Interested Call</h3>
              <p className="text-muted-foreground">
                {convertDialog.callData.business_name} - {convertDialog.callData.mobile}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setConvertDialog(prev => ({ ...prev, type: 'lead' }))}
                >
                  Convert to Lead
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => setConvertDialog(prev => ({ ...prev, type: 'deal' }))}
                >
                  Convert to Deal
                </Button>
              </div>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setConvertDialog({ open: false, callData: null, type: null })}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default DailyCallingTracker;
