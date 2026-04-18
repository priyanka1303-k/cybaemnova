import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useNoteShares } from '@/hooks/useNoteShares';
import { useFolderShares } from '@/hooks/useFolderShares';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Trash2, UserPlus } from 'lucide-react';
import type { NotePermission } from '@/hooks/useNotes';

interface Props {
  open: boolean;
  onClose: () => void;
  targetType: 'note' | 'folder';
  targetId: string | null;
  targetName?: string;
}

const ShareDialog = ({ open, onClose, targetType, targetId, targetName }: Props) => {
  const noteShares = useNoteShares(targetType === 'note' ? targetId : null);
  const folderShares = useFolderShares(targetType === 'folder' ? targetId : null);
  const { shares, addShare, removeShare, isLoading } = targetType === 'note' ? noteShares : folderShares;

  const [search, setSearch] = useState('');
  const [permission, setPermission] = useState<NotePermission>('view');

  const { data: profiles = [] } = useQuery({
    queryKey: ['shareable-users', search],
    enabled: open && search.length > 1,
    queryFn: async () => {
      const { data } = await (supabase as any).from('profiles')
        .select('id, full_name, email')
        .or(`full_name.ilike.%${search}%,email.ilike.%${search}%`)
        .limit(8);
      return data || [];
    },
  });

  useEffect(() => {
    if (!open) { setSearch(''); setPermission('view'); }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Share {targetType === 'note' ? 'note' : 'folder'}{targetName ? ` — ${targetName}` : ''}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Add people</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Search by name or email"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="flex-1"
              />
              <Select value={permission} onValueChange={(v) => setPermission(v as NotePermission)}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="view">View</SelectItem>
                  <SelectItem value="edit">Edit</SelectItem>
                  <SelectItem value="full">Full access</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {profiles.length > 0 && (
              <div className="border border-border rounded-md max-h-44 overflow-auto">
                {profiles.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between px-3 py-2 hover:bg-muted/50">
                    <div className="text-sm">
                      <div className="font-medium text-foreground">{p.full_name || 'Unnamed'}</div>
                      <div className="text-xs text-muted-foreground">{p.email}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => { addShare.mutate({ user_id: p.id, permission }); setSearch(''); }}>
                      <UserPlus className="h-3.5 w-3.5 mr-1" /> Add
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Currently shared with</Label>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : shares.length === 0 ? (
              <p className="text-sm text-muted-foreground">Not shared yet.</p>
            ) : (
              <div className="space-y-1.5">
                {shares.map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-md border border-border">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-foreground">
                        {s.shared_with_user_id ? `User ${s.shared_with_user_id.slice(0, 8)}...` : `Role: ${s.shared_with_role}`}
                      </span>
                      <Badge variant="secondary" className="text-xs">{s.permission}</Badge>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeShare.mutate(s.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ShareDialog;
