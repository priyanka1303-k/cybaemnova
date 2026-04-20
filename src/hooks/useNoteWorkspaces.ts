import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface NoteWorkspace {
  id: string;
  tenant_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  description: string | null;
  position: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useNoteWorkspaces = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();

  const workspacesQuery = useQuery({
    queryKey: ['note-workspaces'],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('note_workspaces')
        .select('*')
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as NoteWorkspace[];
    },
  });

  const createWorkspace = useMutation({
    mutationFn: async (input: { name: string; icon?: string; color?: string; description?: string }) => {
      if (!user) throw new Error('Not authenticated');
      const { data: profile } = await (supabase as any).from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
      const { data: existing } = await (supabase as any).from('note_workspaces').select('position').order('position', { ascending: false }).limit(1);
      const nextPos = (existing?.[0]?.position ?? -1) + 1;
      const { data, error } = await (supabase as any).from('note_workspaces').insert({
        tenant_id: profile?.tenant_id,
        name: input.name,
        icon: input.icon ?? 'briefcase',
        color: input.color ?? 'hsl(217 91% 60%)',
        description: input.description ?? null,
        position: nextPos,
        created_by: user.id,
      }).select('*').single();
      if (error) throw error;
      return data as NoteWorkspace;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['note-workspaces'] });
      toast({ title: 'Workspace created' });
    },
    onError: (e: any) => toast({ title: 'Could not create workspace', description: e.message, variant: 'destructive' }),
  });

  const updateWorkspace = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<NoteWorkspace> }) => {
      const { data, error } = await (supabase as any).from('note_workspaces').update(patch).eq('id', id).select('*').single();
      if (error) throw error;
      return data as NoteWorkspace;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['note-workspaces'] }),
    onError: (e: any) => toast({ title: 'Could not update workspace', description: e.message, variant: 'destructive' }),
  });

  const deleteWorkspace = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('note_workspaces').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['note-workspaces'] });
      qc.invalidateQueries({ queryKey: ['notes-folders'] });
      qc.invalidateQueries({ queryKey: ['notes'] });
      toast({ title: 'Workspace deleted' });
    },
    onError: (e: any) => toast({ title: 'Could not delete workspace', description: e.message, variant: 'destructive' }),
  });

  return {
    workspaces: workspacesQuery.data || [],
    isLoading: workspacesQuery.isLoading,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
  };
};
