import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useIncentiveEngine } from '@/hooks/useIncentiveEngine';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency } from '@/lib/formatters';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

const IncentiveExport: React.FC = () => {
  const { targets, trackingRecords, aiBonus, teamDistributions } = useIncentiveEngine();
  const { users } = useUsers();
  const [exportType, setExportType] = useState('targets');
  const [isExporting, setIsExporting] = useState(false);

  const getUserName = (userId: string) => users.find(u => u.id === userId)?.full_name || userId;

  const exportCSV = (headers: string[], rows: any[][], filename: string) => {
    const csv = [headers, ...rows].map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      switch (exportType) {
        case 'targets': {
          const headers = ['Rep Name', 'Period', 'Type', 'Start Date', 'End Date', 'Target Amount', 'Status'];
          const rows = targets.map(t => [
            t.user_name || getUserName(t.user_id),
            t.target_period,
            t.target_type,
            t.target_start_date,
            t.target_end_date,
            t.target_amount,
            t.is_active ? 'Active' : 'Inactive',
          ]);
          exportCSV(headers, rows, 'sales-targets');
          break;
        }
        case 'tracking': {
          const headers = ['Rep Name', 'Period Start', 'Period End', 'Achieved Amount', 'Achievement %', 'Slab', 'Incentive', 'Status'];
          const rows = trackingRecords.map(t => [
            t.user_name || getUserName(t.user_id),
            t.period_start,
            t.period_end,
            t.achieved_amount,
            `${t.achievement_percentage.toFixed(1)}%`,
            t.slab_label || 'N/A',
            t.calculated_incentive,
            t.incentive_status,
          ]);
          exportCSV(headers, rows, 'incentive-tracking');
          break;
        }
        case 'ai-bonus': {
          const headers = ['Rep Name', 'AI Score', 'Bonus Amount', 'Reason', 'Status', 'Period Start', 'Period End', 'Date'];
          const rows = aiBonus.map(b => [
            b.user_name || getUserName(b.user_id),
            b.ai_score,
            b.bonus_amount,
            b.calculation_reason || '',
            b.payout_status,
            b.period_start || '',
            b.period_end || '',
            format(new Date(b.created_at), 'yyyy-MM-dd'),
          ]);
          exportCSV(headers, rows, 'ai-bonus');
          break;
        }
        case 'team': {
          const headers = ['Team ID', 'Total Incentive', 'Achieved Amount', 'Achievement %', 'Distribution Logic', 'Payout Status', 'Period'];
          const rows = teamDistributions.map(d => [
            d.team_id || 'N/A',
            d.total_team_incentive,
            d.achieved_amount,
            `${d.achievement_percentage.toFixed(1)}%`,
            d.distribution_logic,
            d.payout_status,
            `${d.period_start} - ${d.period_end}`,
          ]);
          exportCSV(headers, rows, 'team-incentives');
          break;
        }
      }
    } finally {
      setIsExporting(false);
    }
  };

  const exportCounts: Record<string, number> = {
    targets: targets.length,
    tracking: trackingRecords.length,
    'ai-bonus': aiBonus.length,
    team: teamDistributions.length,
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          Export & Analytics
        </h2>
        <p className="text-sm text-muted-foreground">Download incentive reports and data</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Export Data</CardTitle>
          <CardDescription>Select data type and export as CSV file</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Export Type</Label>
            <Select value={exportType} onValueChange={setExportType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="targets">Sales Targets ({exportCounts.targets} records)</SelectItem>
                <SelectItem value="tracking">Incentive Tracking ({exportCounts.tracking} records)</SelectItem>
                <SelectItem value="ai-bonus">AI Bonus ({exportCounts['ai-bonus']} records)</SelectItem>
                <SelectItem value="team">Team Incentives ({exportCounts.team} records)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleExport} disabled={isExporting} className="w-full">
            {isExporting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Export as CSV
          </Button>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3 text-center">
            <p className="text-2xl font-bold">{targets.length}</p>
            <p className="text-xs text-muted-foreground">Total Targets</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 text-center">
            <p className="text-2xl font-bold">{trackingRecords.length}</p>
            <p className="text-xs text-muted-foreground">Tracking Records</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 text-center">
            <p className="text-2xl font-bold">{aiBonus.length}</p>
            <p className="text-xs text-muted-foreground">AI Bonuses</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 text-center">
            <p className="text-2xl font-bold">{teamDistributions.length}</p>
            <p className="text-xs text-muted-foreground">Team Distributions</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default IncentiveExport;
