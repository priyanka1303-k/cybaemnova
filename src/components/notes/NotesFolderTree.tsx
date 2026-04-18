import { useState } from 'react';
import { useNotesFolders, NotesFolder } from '@/hooks/useNotesFolders';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Folder, FolderPlus, ChevronRight, ChevronDown, Trash2, Share2, Users, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  selectedFolderId: string | null | 'unfiled' | 'favorites';
  onSelectFolder: (id: string | null | 'unfiled' | 'favorites') => void;
  onShareFolder?: (folder: NotesFolder) => void;
}

const NotesFolderTree = ({ selectedFolderId, onSelectFolder, onShareFolder }: Props) => {
  const { folders, createFolder, deleteFolder } = useNotesFolders();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [parent, setParent] = useState<string>('root');
  const [shared, setShared] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const rootFolders = folders.filter(f => !f.parent_folder_id);
  const getSubs = (id: string) => folders.filter(f => f.parent_folder_id === id);

  const toggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleCreate = () => {
    if (!name.trim()) return;
    createFolder.mutate(
      { folder_name: name.trim(), description: desc || undefined, parent_folder_id: parent === 'root' ? null : parent, is_shared: shared },
      {
        onSuccess: () => {
          setShowCreate(false);
          setName(''); setDesc(''); setParent('root'); setShared(false);
        },
      },
    );
  };

  const renderFolder = (folder: NotesFolder, depth = 0) => {
    const subs = getSubs(folder.id);
    const isOpen = expanded.has(folder.id);
    const isSelected = selectedFolderId === folder.id;
    return (
      <div key={folder.id}>
        <div
          className={cn(
            'group flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-muted/60',
            isSelected && 'bg-primary/10 text-primary font-medium',
          )}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          onClick={() => onSelectFolder(folder.id)}
        >
          {subs.length > 0 ? (
            <button onClick={e => { e.stopPropagation(); toggle(folder.id); }} className="p-0.5 hover:bg-muted rounded">
              {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
          ) : <span className="w-4" />}
          <Folder className={cn('h-4 w-4', folder.is_shared ? 'text-primary' : 'text-muted-foreground')} />
          <span className="flex-1 truncate">{folder.folder_name}</span>
          {folder.is_shared && <Users className="h-3 w-3 text-muted-foreground" />}
          <div className="opacity-0 group-hover:opacity-100 flex">
            {onShareFolder && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); onShareFolder(folder); }}>
                <Share2 className="h-3 w-3" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); if (confirm(`Delete folder "${folder.folder_name}"? Notes inside will become unfiled.`)) deleteFolder.mutate(folder.id); }}>
              <Trash2 className="h-3 w-3 text-destructive" />
            </Button>
          </div>
        </div>
        {isOpen && subs.map(s => renderFolder(s, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-2 mb-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Folders</h3>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowCreate(true)}>
          <FolderPlus className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div
        className={cn('flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-muted/60', selectedFolderId === null && 'bg-primary/10 text-primary font-medium')}
        onClick={() => onSelectFolder(null)}
      >
        <Folder className="h-4 w-4 text-muted-foreground" />
        <span>All Notes</span>
      </div>
      <div
        className={cn('flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-muted/60', selectedFolderId === 'favorites' && 'bg-primary/10 text-primary font-medium')}
        onClick={() => onSelectFolder('favorites')}
      >
        <Star className="h-4 w-4 text-yellow-500" />
        <span>Favorites</span>
      </div>
      <div
        className={cn('flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-muted/60', selectedFolderId === 'unfiled' && 'bg-primary/10 text-primary font-medium')}
        onClick={() => onSelectFolder('unfiled')}
      >
        <Folder className="h-4 w-4 text-muted-foreground" />
        <span>Unfiled</span>
      </div>
      <div className="pt-2">
        {rootFolders.map(f => renderFolder(f))}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Folder</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Folder name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="My Folder" autoFocus />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea value={desc} onChange={e => setDesc(e.target.value)} rows={2} />
            </div>
            <div>
              <Label>Parent folder</Label>
              <Select value={parent} onValueChange={setParent}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="root">— Root —</SelectItem>
                  {folders.map(f => <SelectItem key={f.id} value={f.id}>{f.folder_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <Label className="cursor-pointer">Shared folder</Label>
                <p className="text-xs text-muted-foreground">Mark as shared. Add specific users after creating.</p>
              </div>
              <Switch checked={shared} onCheckedChange={setShared} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!name.trim() || createFolder.isPending}>
              {createFolder.isPending ? 'Creating...' : 'Create folder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NotesFolderTree;
