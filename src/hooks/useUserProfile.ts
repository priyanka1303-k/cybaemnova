import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  display_name: string | null;
  avatar_url: string | null;
  mobile: string | null;
  timezone: string | null;
  preferred_language: string | null;
  linkedin_url: string | null;
  bio: string | null;
  city: string | null;
  branch_id: string | null;
  primary_team_id: string | null;
  is_active: boolean | null;
  last_login_at: string | null;
  password_changed_at: string | null;
  created_at: string;
  tenant_id: string | null;
}

export interface ProfileUpdateData {
  display_name?: string;
  mobile?: string;
  timezone?: string;
  preferred_language?: string;
  linkedin_url?: string;
  bio?: string;
  avatar_url?: string;
}

export interface ProfileAuditLog {
  id: string;
  user_id: string;
  action: string;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

// Common timezones
export const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Central European Time' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

// Supported languages
export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ar', label: 'Arabic' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ja', label: 'Japanese' },
];

// LinkedIn URL validation
export const validateLinkedInUrl = (url: string): boolean => {
  if (!url) return true; // Empty is valid
  const linkedInPattern = /^https?:\/\/(www\.)?linkedin\.com\/(in|company)\/[\w-]+\/?$/i;
  return linkedInPattern.test(url);
};

export const useUserProfile = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch current user's profile
  const { data: profile, isLoading, error, refetch } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      return data as UserProfile;
    },
    enabled: !!user?.id,
  });

  // Fetch user role (read-only)
  const { data: userRole } = useQuery({
    queryKey: ['user-role', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (error) return null;
      return data?.role;
    },
    enabled: !!user?.id,
  });

  // Fetch user's team/branch info (read-only)
  const { data: branchInfo } = useQuery({
    queryKey: ['user-branch', profile?.branch_id],
    queryFn: async () => {
      if (!profile?.branch_id) return null;

      const { data, error } = await supabase
        .from('branches')
        .select('name')
        .eq('id', profile.branch_id)
        .single();

      if (error) return null;
      return data as { name: string } | null;
    },
    enabled: !!profile?.branch_id,
  });

  // Fetch user's team info
  const teamId = profile?.primary_team_id;
  const { data: teamInfo } = useQuery({
    queryKey: ['user-team', teamId],
    queryFn: async () => {
      if (!teamId) return null;

      const { data, error } = await supabase
        .from('sales_teams')
        .select('name')
        .eq('id', teamId)
        .single();

      if (error) return null;
      return data;
    },
    enabled: !!teamId,
  });

  // Update profile mutation
  const updateProfile = useMutation({
    mutationFn: async (updates: ProfileUpdateData) => {
      if (!user?.id) throw new Error('Not authenticated');

      // Validate LinkedIn URL if provided
      if (updates.linkedin_url && !validateLinkedInUrl(updates.linkedin_url)) {
        throw new Error('Invalid LinkedIn URL format. Please use: https://linkedin.com/in/username');
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast({ title: 'Profile updated successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to update profile', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Upload avatar
  const uploadAvatar = useMutation({
    mutationFn: async (file: File) => {
      if (!user?.id) throw new Error('Not authenticated');

      // Validate file size (2MB max)
      if (file.size > 2 * 1024 * 1024) {
        throw new Error('File size must be less than 2MB');
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        throw new Error('File must be JPEG, PNG, GIF, or WebP');
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      // Update profile with new avatar URL
      const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`; // Cache bust

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      return avatarUrl;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast({ title: 'Avatar uploaded successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to upload avatar', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Remove avatar
  const removeAvatar = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Not authenticated');

      // List and remove files in user's folder
      const { data: files } = await supabase.storage
        .from('avatars')
        .list(user.id);

      if (files && files.length > 0) {
        const filesToRemove = files.map(f => `${user.id}/${f.name}`);
        await supabase.storage.from('avatars').remove(filesToRemove);
      }

      // Update profile
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast({ title: 'Avatar removed' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to remove avatar', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Fetch profile audit logs
  const { data: auditLogs = [] } = useQuery({
    queryKey: ['profile-audit-logs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('profile_audit_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as ProfileAuditLog[];
    },
    enabled: !!user?.id,
  });

  // Change password
  const changePassword = useMutation({
    mutationFn: async ({ newPassword }: { newPassword: string }) => {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      // Update password_changed_at
      if (user?.id) {
        await supabase
          .from('profiles')
          .update({ password_changed_at: new Date().toISOString() })
          .eq('id', user.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast({ title: 'Password changed successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to change password', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Sign out from all sessions
  const signOutAllSessions = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Signed out from all sessions' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to sign out', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  return {
    profile,
    userRole,
    branchInfo,
    teamInfo,
    auditLogs,
    isLoading,
    error,
    refetch,
    updateProfile,
    uploadAvatar,
    removeAvatar,
    changePassword,
    signOutAllSessions,
  };
};
