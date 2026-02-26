import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type StoryStatus = 'todo' | 'in_progress' | 'review' | 'done';

export interface Story {
  id: string;
  tenant_id: string;
  sprint_id?: string;
  epic_id?: string;
  project_id: string;
  title: string;
  description?: string;
  story_points: number;
  priority: string;
  status: StoryStatus;
  owner_id?: string;
  is_blocked?: boolean;
  blocked_reason?: string;
  due_date?: string;
  created_at: string;
  updated_at: string;
  owner?: { full_name: string };
  sprint?: { sprint_name: string };
  epic?: { epic_name: string };
}

export const useStories = (filters?: { projectId?: string; sprintId?: string; epicId?: string }) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: stories = [], isLoading } = useQuery({
    queryKey: ['stories', filters],
    queryFn: async () => {
      let query = supabase
        .from('stories')
        .select('*, owner:profiles(full_name), sprint:sprints(sprint_name), epic:epics(epic_name)')
        .order('created_at', { ascending: false });

      if (filters?.projectId) query = query.eq('project_id', filters.projectId);
      if (filters?.sprintId) query = query.eq('sprint_id', filters.sprintId);
      if (filters?.epicId) query = query.eq('epic_id', filters.epicId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Story[];
    },
    enabled: !!user,
  });

  const createStory = useMutation({
    mutationFn: async (story: Partial<Story>) => {
      const { data, error } = await supabase
        .from('stories')
        .insert([{
          project_id: story.project_id!,
          sprint_id: story.sprint_id || null,
          epic_id: story.epic_id || null,
          title: story.title!,
          description: story.description || null,
          story_points: story.story_points || 0,
          priority: story.priority || 'medium',
          status: story.status || 'todo',
          owner_id: story.owner_id || null,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      queryClient.invalidateQueries({ queryKey: ['sprint_performance'] });
      toast({ title: 'Story created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create story', description: error.message, variant: 'destructive' });
    },
  });

  const updateStory = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Story> & { id: string }) => {
      const { data, error } = await supabase
        .from('stories')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      queryClient.invalidateQueries({ queryKey: ['sprint_performance'] });
      toast({ title: 'Story updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update story', description: error.message, variant: 'destructive' });
    },
  });

  const deleteStory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('stories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      toast({ title: 'Story deleted' });
    },
  });

  const storyStats = {
    total: stories.length,
    totalPoints: stories.reduce((s, st) => s + (st.story_points || 0), 0),
    completedPoints: stories.filter(s => s.status === 'done').reduce((s, st) => s + (st.story_points || 0), 0),
    todo: stories.filter(s => s.status === 'todo').length,
    inProgress: stories.filter(s => s.status === 'in_progress').length,
    review: stories.filter(s => s.status === 'review').length,
    done: stories.filter(s => s.status === 'done').length,
  };

  return { stories, isLoading, createStory, updateStory, deleteStory, storyStats };
};
