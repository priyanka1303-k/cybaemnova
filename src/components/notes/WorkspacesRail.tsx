import { useState } from 'react';
import { useNoteWorkspaces } from '@/hooks/useNoteWorkspaces';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Plus, Briefcase, Pencil, Trash2, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  selectedWorkspaceId: string | null;
  onSelect: (id: string) => void;
}

const PALETTE = [
  'hsl(217 91% 60%)', // blue
  'hsl(262 83% 62%)', // violet
  'hsl(173 80% 40%)', // teal
  'hsl(28 95% 60%)',  // orange
  'hsl(340 82% 60%)', // pink
  'hsl(142 71% 45%)', // green
];

const WorkspacesRail = ({ selectedWorkspaceId, onSelect }: Props) => {
  const { workspaces, createWorkspace, updateWorkspace, deleteWorkspace } = useNoteWorkspaces();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string; color: string } | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);

  const handleCreate = () => {
    if (!name.trim()) return;
    createWorkspace.mutate(
      { name: name.trim(), color },
      {
        onSuccess: (ws) => {
          onSelect(ws.id);
          setShowCreate(false);
          setName('');
          setColor(PALETTE[0]);
        },
      },
    );
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    updateWorkspace.mutate(
      { id: editing.id, patch: { name: editing.name.trim(), color: editing.color } },
      { onSuccess: () => setEditing(null) },
    );
  };

  return (
    <>
      <aside className="w-[56px] shrink-0 border-r border-border bg-muted/30 flex flex-col items-center py-3 gap-2">
        {workspaces.map(ws => {
          const initials = ws.name.split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();
          const active = ws.id === selectedWorkspaceId;
          return (
            <DropdownMenu key={ws.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <button
                      onClick={() => onSelect(ws.id)}
                      onContextMenu={(e) => { e.preventDefault(); }}
                      className={cn(
                        'group relative h-10 w-10 rounded-xl flex items-center justify-center text-xs font-semibold text-white transition-all',
                        'hover:scale-105 hover:rounded-lg active:scale-95',
                        active && 'ring-2 ring-offset-2 ring-offset-background ring-primary rounded-lg',
                      )}
                      style={{ backgroundColor: ws.color || PALETTE[0] }}
                    >
                      {initials || <Briefcase className="h-4 w-4" />}
                      {active && <span className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r bg-primary" />}
                    </button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">{ws.name}</TooltipContent>
              </Tooltip>
              <DropdownMenuContent side="right" align="start">
                <DropdownMenuItem onClick={() => setEditing({ id: ws.id, name: ws.name, color: ws.color || PALETTE[0] })}>
                  <Pencil className="h-3.5 w-3.5 mr-2" /> Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => {
                    if (confirm(`Delete workspace "${ws.name}"? All sections and notes inside will be deleted.`)) {
                      deleteWorkspace.mutate(ws.id);
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl border border-dashed border-border hover:bg-background hover:border-primary/40"
              onClick={() => setShowCreate(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" className="text-xs">New workspace</TooltipContent>
        </Tooltip>
      </aside>

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Workspace</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label>Workspace name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Marketing, Engineering, Personal..." autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-2">
                {PALETTE.map(c => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={cn('h-8 w-8 rounded-lg transition-all', color === c && 'ring-2 ring-offset-2 ring-primary')}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!name.trim() || createWorkspace.isPending}>
              {createWorkspace.isPending ? 'Creating…' : 'Create workspace'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rename Workspace</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label>Color</Label>
                <div className="flex gap-2">
                  {PALETTE.map(c => (
                    <button
                      key={c}
                      onClick={() => setEditing({ ...editing, color: c })}
                      className={cn('h-8 w-8 rounded-lg transition-all', editing.color === c && 'ring-2 ring-offset-2 ring-primary')}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={!editing?.name.trim() || updateWorkspace.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default WorkspacesRail;
