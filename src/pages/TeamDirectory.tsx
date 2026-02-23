import React, { useState, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, 
  Users, 
  Linkedin, 
  MessageSquare, 
  Eye,
  Building2,
  UserCircle,
  BarChart3
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useEnhancedUsers, EnhancedUser } from '@/hooks/useEnhancedUsers';
import { useTeamProfileCompletion } from '@/hooks/useProfileCompletion';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';

const TeamDirectory: React.FC = () => {
  const { role, user } = useAuth();
  const { users, isLoading } = useEnhancedUsers();
  const { calculateScore } = useTeamProfileCompletion();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');

  // Fetch current user's branch and team for filtering
  const { data: currentUserProfile } = useQuery({
    queryKey: ['current-user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('branch_id, primary_team_id')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch branches for filter
  const { data: branches = [] } = useQuery({
    queryKey: ['branches-list'],
    queryFn: async () => {
      const { data } = await supabase
        .from('branches')
        .select('id, name')
        .eq('is_active', true)
        .order('name');
      return data || [];
    },
  });

  // Fetch team members for sales_executive role
  const { data: teamMembers = [] } = useQuery({
    queryKey: ['team-members', currentUserProfile?.primary_team_id],
    queryFn: async () => {
      if (!currentUserProfile?.primary_team_id) return [];
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .eq('primary_team_id', currentUserProfile.primary_team_id);
      return data?.map(p => p.id) || [];
    },
    enabled: !!currentUserProfile?.primary_team_id && role === 'sales_executive',
  });

  // Filter users based on role-based visibility
  const visibleUsers = useMemo(() => {
    if (!users.length) return [];

    // Clients have no access
    if (role === 'client') return [];

    let filtered = users.filter(u => !u.is_deleted && u.is_active);

    // Role-based filtering
    if (role === 'sales_executive') {
      // Sales users see only their team members
      if (teamMembers.length > 0) {
        filtered = filtered.filter(u => teamMembers.includes(u.id));
      } else {
        // If no team, show only self
        filtered = filtered.filter(u => u.id === user?.id);
      }
    } else if (role === 'branch_manager') {
      // Branch managers see their branch teams
      if (currentUserProfile?.branch_id) {
        filtered = filtered.filter(u => u.branch_id === currentUserProfile.branch_id);
      }
    }
    // Admin/Founder see everyone (no additional filtering)

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(u =>
        u.full_name?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.role?.toLowerCase().includes(query)
      );
    }

    // Apply role filter
    if (roleFilter !== 'all') {
      filtered = filtered.filter(u => u.role === roleFilter);
    }

    // Apply branch filter
    if (branchFilter !== 'all') {
      filtered = filtered.filter(u => u.branch_id === branchFilter);
    }

    return filtered;
  }, [users, role, user?.id, teamMembers, currentUserProfile, searchQuery, roleFilter, branchFilter]);

  // Calculate team stats for admin
  const teamStats = useMemo(() => {
    if (role !== 'admin' || !users.length) return null;

    const activeUsers = users.filter(u => !u.is_deleted && u.is_active);
    const scores = activeUsers.map(u => calculateScore(u));
    const avgScore = scores.length > 0 
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) 
      : 0;
    const lowCompletion = scores.filter(s => s < 50).length;
    const highCompletion = scores.filter(s => s >= 80).length;

    return {
      totalUsers: activeUsers.length,
      avgScore,
      lowCompletion,
      highCompletion,
    };
  }, [users, role, calculateScore]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin': return 'default';
      case 'branch_manager': return 'secondary';
      case 'sales_executive': return 'outline';
      case 'delivery': return 'outline';
      default: return 'outline';
    }
  };

  if (role === 'client') {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Card className="max-w-md">
            <CardContent className="pt-6 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-lg font-semibold mb-2">Access Restricted</h2>
              <p className="text-muted-foreground">
                The team directory is not available for client accounts.
              </p>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6" />
              Team Directory
            </h1>
            <p className="text-muted-foreground">
              Find and connect with team members
            </p>
          </div>
          {teamStats && (
            <Badge variant="outline" className="text-sm">
              {teamStats.totalUsers} team members
            </Badge>
          )}
        </div>

        {/* Admin Stats */}
        {teamStats && role === 'admin' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Users</span>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </div>
                <p className="text-2xl font-bold mt-1">{teamStats.totalUsers}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Avg. Profile Score</span>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </div>
                <p className="text-2xl font-bold mt-1">{teamStats.avgScore}%</p>
              </CardContent>
            </Card>
            <Card className={teamStats.lowCompletion > 0 ? 'border-warning/50' : ''}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Low Completion</span>
                  <UserCircle className="h-4 w-4 text-warning" />
                </div>
                <p className="text-2xl font-bold mt-1 text-warning">{teamStats.lowCompletion}</p>
              </CardContent>
            </Card>
            <Card className="border-success/50">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Complete Profiles</span>
                  <UserCircle className="h-4 w-4 text-success" />
                </div>
                <p className="text-2xl font-bold mt-1 text-success">{teamStats.highCompletion}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="branch_manager">Branch Manager</SelectItem>
                  <SelectItem value="sales_executive">Sales Executive</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
              {(role === 'admin' || role === 'branch_manager' || role === 'sales_manager') && branches.length > 0 && (
                <Select value={branchFilter} onValueChange={setBranchFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by branch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Branches</SelectItem>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardContent>
        </Card>

        {/* User Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-14 w-14 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-32 mb-2" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : visibleUsers.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">No team members found</h3>
              <p className="text-muted-foreground">
                {searchQuery || roleFilter !== 'all' || branchFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'No team members available'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleUsers.map((member) => {
              const completionScore = calculateScore(member);
              return (
                <Card key={member.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-14 w-14">
                        <AvatarImage src={(member as any).avatar_url || undefined} />
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {getInitials(member.full_name || 'U')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{member.full_name}</h3>
                        <Badge 
                          variant={getRoleBadgeVariant(member.role || '')}
                          className="capitalize text-xs mt-1"
                        >
                          {member.role?.replace('_', ' ') || 'User'}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      {member.team_name && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Users className="h-3.5 w-3.5" />
                          <span className="truncate">{member.team_name}</span>
                        </div>
                      )}
                      {member.branch_name && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Building2 className="h-3.5 w-3.5" />
                          <span className="truncate">{member.branch_name}</span>
                        </div>
                      )}
                    </div>

                    {/* Profile Completion (visible to admin/manager) */}
                    {(role === 'admin' || role === 'branch_manager' || role === 'sales_manager') && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Profile</span>
                          <span className={completionScore >= 80 ? 'text-success' : completionScore >= 50 ? 'text-warning' : 'text-destructive'}>
                            {completionScore}%
                          </span>
                        </div>
                        <Progress value={completionScore} className="h-1.5" />
                      </div>
                    )}

                    {/* Quick Actions */}
                    <div className="mt-4 flex gap-2">
                      {(member as any).linkedin_url && (
                        <a
                          href={(member as any).linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" size="sm">
                            <Linkedin className="h-4 w-4" />
                          </Button>
                        </a>
                      )}
                      <Button variant="outline" size="sm" className="flex-1">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default TeamDirectory;
