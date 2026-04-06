import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Mail, Send, Eye, MousePointerClick, MessageSquare, AlertTriangle,
  TrendingUp, Clock, CheckCircle2, BarChart3,
} from 'lucide-react';
import { useEmailAnalytics } from '@/hooks/useEmailAnalytics';
import { useEmailFollowUps } from '@/hooks/useEmailFollowUps';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { formatDistanceToNow, format } from 'date-fns';

const EmailPerformanceDashboard: React.FC = () => {
  const [dateRange, setDateRange] = useState('30d');

  const getDateRange = () => {
    const now = new Date();
    const to = now.toISOString();
    let from: string;
    switch (dateRange) {
      case '7d':
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
        break;
      case '30d':
        from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
        break;
      case '90d':
        from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
        break;
      default:
        from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    }
    return { from, to };
  };

  const { data: analytics, isLoading } = useEmailAnalytics(getDateRange());
  const { pendingTasks, overdueTasks, completeTask, snoozeTask } = useEmailFollowUps();

  const statCards = [
    {
      title: 'Total Emails Sent',
      value: analytics?.totalSent || 0,
      subtitle: `${analytics?.totalToday || 0} today`,
      icon: Send,
      color: 'text-primary',
    },
    {
      title: 'Open Rate',
      value: `${(analytics?.openRate || 0).toFixed(1)}%`,
      subtitle: 'Tracked opens',
      icon: Eye,
      color: 'text-emerald-500',
    },
    {
      title: 'Reply Rate',
      value: `${(analytics?.replyRate || 0).toFixed(1)}%`,
      subtitle: `${analytics?.repliesReceived || 0} replies`,
      icon: MessageSquare,
      color: 'text-blue-500',
    },
    {
      title: 'Click Rate',
      value: `${(analytics?.clickRate || 0).toFixed(1)}%`,
      subtitle: 'Link clicks',
      icon: MousePointerClick,
      color: 'text-amber-500',
    },
    {
      title: 'Bounce Rate',
      value: `${(analytics?.bounceRate || 0).toFixed(1)}%`,
      subtitle: 'Failed deliveries',
      icon: AlertTriangle,
      color: 'text-destructive',
    },
    {
      title: 'Pending Follow-ups',
      value: analytics?.pendingFollowUps || 0,
      subtitle: `${overdueTasks.length} overdue`,
      icon: Clock,
      color: 'text-orange-500',
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary" />
            Email Performance
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track email engagement, follow-ups, and team performance
          </p>
        </div>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardContent className="pt-4 pb-3 px-4">
              <div className="flex items-center gap-2 mb-2">
                <card.icon className={`w-4 h-4 ${card.color}`} />
                <span className="text-[11px] font-medium text-muted-foreground">{card.title}</span>
              </div>
              <p className="text-xl font-bold">{card.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{card.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="trends" className="space-y-4">
        <TabsList>
          <TabsTrigger value="trends">
            <TrendingUp className="w-4 h-4 mr-1.5" />
            Activity Trend
          </TabsTrigger>
          <TabsTrigger value="templates">
            <Mail className="w-4 h-4 mr-1.5" />
            Template Performance
          </TabsTrigger>
          <TabsTrigger value="followups">
            <Clock className="w-4 h-4 mr-1.5" />
            Follow-ups ({pendingTasks.length})
          </TabsTrigger>
          <TabsTrigger value="users">
            <BarChart3 className="w-4 h-4 mr-1.5" />
            User Performance
          </TabsTrigger>
        </TabsList>

        {/* Activity Trend */}
        <TabsContent value="trends">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Email Activity (Last 30 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics?.dailyTrend && analytics.dailyTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v) => format(new Date(v), 'MMM d')}
                      className="text-xs"
                    />
                    <YAxis className="text-xs" />
                    <Tooltip
                      labelFormatter={(v) => format(new Date(v as string), 'MMM d, yyyy')}
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      name="Emails Sent"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
                  No email activity data yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Template Performance */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Performance by Template</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics?.templatePerformance && analytics.templatePerformance.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.templatePerformance}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="template" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Bar dataKey="sent" name="Sent" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="opened" name="Opened" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="replied" name="Replied" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
                  No template data yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Follow-ups Tab */}
        <TabsContent value="followups">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                Pending Follow-ups
                {overdueTasks.length > 0 && (
                  <Badge variant="destructive" className="text-[10px]">
                    {overdueTasks.length} overdue
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <CheckCircle2 className="w-10 h-10 mb-2 opacity-50" />
                  <p className="text-sm">All caught up! No pending follow-ups.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Entity</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingTasks.slice(0, 20).map((task) => {
                      const isOverdue = new Date(task.due_date) < new Date();
                      return (
                        <TableRow key={task.id}>
                          <TableCell>
                            <div>
                              <p className="text-sm font-medium">{task.entity_name || 'Unknown'}</p>
                              <p className="text-[10px] text-muted-foreground capitalize">{task.entity_type}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">
                              {task.reminder_stage === 1 ? '24h' : task.reminder_stage === 2 ? '3 days' : 'Final'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className={`text-xs ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                              {formatDistanceToNow(new Date(task.due_date), { addSuffix: true })}
                            </span>
                          </TableCell>
                          <TableCell>
                            {isOverdue ? (
                              <Badge variant="destructive" className="text-[10px]">Overdue</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px]">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center gap-1 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                onClick={() => snoozeTask.mutate({ taskId: task.id, hours: 24 })}
                              >
                                Snooze
                              </Button>
                              <Button
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => completeTask.mutate(task.id)}
                              >
                                Done
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Performance */}
        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">User-wise Performance</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics?.userPerformance && analytics.userPerformance.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead className="text-center">Emails Sent</TableHead>
                      <TableHead className="text-center">Replies</TableHead>
                      <TableHead className="text-center">Reply Rate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analytics.userPerformance.map((u) => (
                      <TableRow key={u.user_id}>
                        <TableCell className="font-medium text-sm">{u.full_name}</TableCell>
                        <TableCell className="text-center">{u.sent}</TableCell>
                        <TableCell className="text-center">{u.replied}</TableCell>
                        <TableCell className="text-center">
                          {u.sent > 0 ? ((u.replied / u.sent) * 100).toFixed(1) : '0.0'}%
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">
                  No user data yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EmailPerformanceDashboard;
