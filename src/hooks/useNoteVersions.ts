import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface NoteVersion {
  id: string;
  tenant_id: string;
  note_id: string;
  version_number: number;
  title: string;
  content: string | null;
  edited_by: string | null;
  created_at: string;
  editor?: { id: string; full_name: string | null; email: string | null };
}

export const useNoteVersions = (noteId: string | null) => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ['note_versions', noteId],
    enabled: !!noteId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('note_versions')
        .select('*')
        .eq('note_id', noteId)
        .order('version_number', { ascending: false });
      if (error) throw error;
      const rows = (data || []) as NoteVersion[];
      const ids = Array.from(new Set(rows.map(r => r.edited_by).filter(Boolean) as string[]));
      if (ids.length === 0) return rows;
      const { data: profs } = await (supabase as any).from('profiles').select('id, full_name, email').in('id', ids);
      const map = new Map((profs || []).map((p: any) => [p.id, p]));
      return rows.map(r => ({ ...r, editor: r.edited_by ? (map.get(r.edited_by) as any) : undefined }));
    },
  });

  const restoreVersion = useMutation({
    mutationFn: async (version: NoteVersion) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await (supabase as any)
        .from('notes')
        .update({
          title: version.title,
          content: version.content,
          last_edited_by: user.id,
          last_edited_at: new Date().toISOString(),
        })
        .eq('id', version.note_id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes'] });
      qc.invalidateQueries({ queryKey: ['note_versions', noteId] });
      toast({ title: 'Version restored' });
    },
    onError: (e: any) => toast({ title: 'Restore failed', description: e.message, variant: 'destructive' }),
  });

  return { versions: query.data || [], isLoading: query.isLoading, restoreVersion };
};
