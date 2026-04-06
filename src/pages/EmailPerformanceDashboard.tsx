import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Mail, Send, Eye, MousePointerClick, MessageSquare, AlertTriangle,
  TrendingUp, Clock, CheckCircle2, BarChart3, ArrowLeft,
} from 'lucide-react';
import { useEmailAnalytics } from '@/hooks/useEmailAnalytics';
import { useEmailFollowUps } from '@/hooks/useEmailFollowUps';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { formatDistanceToNow, format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const EmailPerformanceDashboard: React.FC = () => {
  const [dateRange, setDateRange] = useState('30d');
  const navigate = useNavigate();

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
      title: 'Emails Sent',
      value: analytics?.totalSent || 0,
      subtitle: `${analytics?.totalToday || 0} today`,
      icon: Send,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      title: 'Open Rate',
      value: `${(analytics?.openRate || 0).toFixed(1)}%`,
      subtitle: 'Tracked opens',
      icon: Eye,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10',
    },
    {
      title: 'Reply Rate',
      value: `${(analytics?.replyRate || 0).toFixed(1)}%`,
      subtitle: `${analytics?.repliesReceived || 0} replies`,
      icon: MessageSquare,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
    },
    {
      title: 'Click Rate',
      value: `${(analytics?.clickRate || 0).toFixed(1)}%`,
      subtitle: 'Link clicks',
      icon: MousePointerClick,
      color: 'text-amber-500',
      bg: 'bg-amber-500/10',
    },
    {
      title: 'Bounce Rate',
      value: `${(analytics?.bounceRate || 0).toFixed(1)}%`,
      subtitle: 'Failed deliveries',
      icon: AlertTriangle,
      color: 'text-destructive',
      bg: 'bg-destructive/10',
    },
    {
      title: 'Follow-ups',
      value: analytics?.pendingFollowUps || 0,
      subtitle: `${overdueTasks.length} overdue`,
      icon: Clock,
      color: 'text-orange-500',
      bg: 'bg-orange-500/10',
    },
  ];

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-lg font-bold tracking-tight flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Email Performance
              </h1>
              <p className="text-xs text-muted-foreground">
                Track engagement, follow-ups & team performance
              </p>
            </div>
          </div>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[130px] h-8 text-xs">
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {statCards.map((card) => (
            <Card key={card.title} className="border-border/50">
              <CardContent className="pt-3 pb-2.5 px-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`w-7 h-7 rounded-lg ${card.bg} flex items-center justify-center`}>
                    <card.icon className={`w-3.5 h-3.5 ${card.color}`} />
                  </div>
                </div>
                <p className="text-xl font-bold tracking-tight">{card.value}</p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5">{card.title}</p>
                <p className="text-[10px] text-muted-foreground/70">{card.subtitle}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="trends" className="space-y-3">
          <TabsList className="h-9">
            <TabsTrigger value="trends" className="text-xs gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Activity Trend
            </TabsTrigger>
            <TabsTrigger value="templates" className="text-xs gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="followups" className="text-xs gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Follow-ups
              {pendingTasks.length > 0 && (
                <Badge variant="secondary" className="text-[9px] h-4 px-1 ml-0.5">
                  {pendingTasks.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="users" className="text-xs gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              Team
            </TabsTrigger>
          </TabsList>

          {/* Activity Trend */}
          <TabsContent value="trends">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Email Activity (Last 30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                {analytics?.dailyTrend && analytics.dailyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={analytics.dailyTrend}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(v) => format(new Date(v), 'MMM d')}
                        className="text-[10px]"
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis className="text-[10px]" tick={{ fontSize: 10 }} />
                      <Tooltip
                        labelFormatter={(v) => format(new Date(v as string), 'MMM d, yyyy')}
                        contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid hsl(var(--border))' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="count"
                        name="Emails Sent"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[280px] text-muted-foreground">
                    <Mail className="w-8 h-8 mb-2 opacity-30" />
                    <p className="text-xs">No email activity data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Template Performance */}
          <TabsContent value="templates">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Performance by Template</CardTitle>
              </CardHeader>
              <CardContent>
                {analytics?.templatePerformance && analytics.templatePerformance.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={analytics.templatePerformance}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="template" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid hsl(var(--border))' }} />
                      <Bar dataKey="sent" name="Sent" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="opened" name="Opened" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="replied" name="Replied" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[280px] text-muted-foreground">
                    <Mail className="w-8 h-8 mb-2 opacity-30" />
                    <p className="text-xs">No template data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Follow-ups Tab */}
          <TabsContent value="followups">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    Pending Follow-ups
                    {overdueTasks.length > 0 && (
                      <Badge variant="destructive" className="text-[10px]">
                        {overdueTasks.length} overdue
                      </Badge>
                    )}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {pendingTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <CheckCircle2 className="w-8 h-8 mb-2 opacity-30" />
                    <p className="text-xs">All caught up! No pending follow-ups.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Entity</TableHead>
                        <TableHead className="text-xs">Stage</TableHead>
                        <TableHead className="text-xs">Due</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingTasks.slice(0, 20).map((task) => {
                        const isOverdue = new Date(task.due_date) < new Date();
                        return (
                          <TableRow key={task.id}>
                            <TableCell>
                              <div>
                                <p className="text-xs font-medium">{task.entity_name || 'Unknown'}</p>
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
                                  className="h-6 text-[10px] px-2"
                                  onClick={() => snoozeTask.mutate({ taskId: task.id, hours: 24 })}
                                >
                                  Snooze
                                </Button>
                                <Button
                                  size="sm"
                                  className="h-6 text-[10px] px-2"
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
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Team Performance</CardTitle>
              </CardHeader>
              <CardContent>
                {analytics?.userPerformance && analytics.userPerformance.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">User</TableHead>
                        <TableHead className="text-xs text-center">Sent</TableHead>
                        <TableHead className="text-xs text-center">Replies</TableHead>
                        <TableHead className="text-xs text-center">Reply Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.userPerformance.map((u) => (
                        <TableRow key={u.user_id}>
                          <TableCell className="font-medium text-xs">{u.full_name}</TableCell>
                          <TableCell className="text-center text-xs">{u.sent}</TableCell>
                          <TableCell className="text-center text-xs">{u.replied}</TableCell>
                          <TableCell className="text-center text-xs">
                            {u.sent > 0 ? ((u.replied / u.sent) * 100).toFixed(1) : '0.0'}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
                    <BarChart3 className="w-8 h-8 mb-2 opacity-30" />
                    <p className="text-xs">No user data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default EmailPerformanceDashboard;
