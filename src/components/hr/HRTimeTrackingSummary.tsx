import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { HRActivity } from '@/hooks/useHRActivities';
import { Clock, Users, Briefcase, TrendingUp, AlertTriangle, CheckCircle2, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HRTimeTrackingSummaryProps {
  activities: HRActivity[];
  members: { id: string; full_name: string }[];
}

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const formatTime = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const HRTimeTrackingSummary: React.FC<HRTimeTrackingSummaryProps> = ({ activities, members }) => {
  const [groupBy, setGroupBy] = useState<'user' | 'job'>('user');

  const totalMinutes = useMemo(() => activities.reduce((s, a) => s + (a.time_spent_minutes || 0), 0), [activities]);
  const completedCount = useMemo(() => activities.filter(a => a.status === 'completed').length, [activities]);
  const overdueCount = useMemo(() => activities.filter(a => {
    if (a.status === 'completed') return false;
    if (!a.created_at || !a.sla_hours) return false;
    return new Date() > new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
  }).length, [activities]);

  // User-wise breakdown
  const userStats = useMemo(() => {
    const map: Record<string, { name: string; totalMins: number; taskCount: number; completed: number; overdue: number }> = {};
    activities.forEach(a => {
      const uid = a.assigned_to || 'unassigned';
      const name = a.assigned_user?.full_name || 'Unassigned';
      if (!map[uid]) map[uid] = { name, totalMins: 0, taskCount: 0, completed: 0, overdue: 0 };
      map[uid].totalMins += a.time_spent_minutes || 0;
      map[uid].taskCount += 1;
      if (a.status === 'completed') map[uid].completed += 1;
      if (a.status !== 'completed' && a.sla_hours && a.created_at) {
        const deadline = new Date(new Date(a.created_at).getTime() + a.sla_hours * 3600000);
        if (new Date() > deadline) map[uid].overdue += 1;
      }
    });
    return Object.entries(map).sort((a, b) => b[1].totalMins - a[1].totalMins);
  }, [activities]);

  // Job opening breakdown
  const jobStats = useMemo(() => {
    const map: Record<string, { name: string; totalMins: number; taskCount: number; completed: number }> = {};
    activities.forEach(a => {
      const jid = a.job_opening_id || 'none';
      const name = a.job_opening?.title || 'No Job Opening';
      if (!map[jid]) map[jid] = { name, totalMins: 0, taskCount: 0, completed: 0 };
      map[jid].totalMins += a.time_spent_minutes || 0;
      map[jid].taskCount += 1;
      if (a.status === 'completed') map[jid].completed += 1;
    });
    return Object.entries(map).sort((a, b) => b[1].totalMins - a[1].totalMins);
  }, [activities]);

  const maxUserMins = userStats.length > 0 ? Math.max(...userStats.map(([, s]) => s.totalMins), 1) : 1;

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary"><Clock className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{formatTime(totalMinutes)}</p>
              <p className="text-xs text-muted-foreground">Total Hours Logged</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600"><Users className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{userStats.filter(([k]) => k !== 'unassigned').length}</p>
              <p className="text-xs text-muted-foreground">Active Members</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600"><CheckCircle2 className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{completedCount}/{activities.length}</p>
              <p className="text-xs text-muted-foreground">Tasks Completed</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive"><AlertTriangle className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{overdueCount}</p>
              <p className="text-xs text-muted-foreground">SLA Overdue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Section */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Time & Workload Breakdown</h3>
        <Select value={groupBy} onValueChange={v => setGroupBy(v as 'user' | 'job')}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="user">By Team Member</SelectItem>
            <SelectItem value="job">By Job Opening</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {groupBy === 'user' ? (
        <div className="space-y-2">
          {userStats.map(([uid, stat]) => (
            <Card key={uid} className="border border-border/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">{getInitials(stat.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-foreground">{stat.name}</span>
                      <span className="text-sm font-bold text-foreground">{formatTime(stat.totalMins)}</span>
                    </div>
                    <Progress value={(stat.totalMins / maxUserMins) * 100} className="h-1.5 mb-1.5" />
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                      <span>{stat.taskCount} tasks</span>
                      <span className="text-green-600">{stat.completed} done</span>
                      {stat.overdue > 0 && <span className="text-destructive font-medium">{stat.overdue} overdue</span>}
                      <span>Avg: {stat.taskCount > 0 ? formatTime(Math.round(stat.totalMins / stat.taskCount)) : '0m'}/task</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {userStats.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No data available yet.</p>}
        </div>
      ) : (
        <div className="space-y-2">
          {jobStats.map(([jid, stat]) => (
            <Card key={jid} className="border border-border/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10"><Briefcase className="w-4 h-4 text-primary" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-foreground truncate">{stat.name}</span>
                      <span className="text-sm font-bold text-foreground">{formatTime(stat.totalMins)}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                      <span>{stat.taskCount} tasks</span>
                      <span className="text-green-600">{stat.completed} completed</span>
                      <span>Completion: {stat.taskCount > 0 ? Math.round((stat.completed / stat.taskCount) * 100) : 0}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {jobStats.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No data available yet.</p>}
        </div>
      )}
    </div>
  );
};

export default HRTimeTrackingSummary;
