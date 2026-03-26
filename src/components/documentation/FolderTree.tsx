import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDocumentFolders, DocumentFolder } from '@/hooks/useDocumentFolders';
import { Folder, FolderPlus, Trash2, ChevronRight, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  canManage: boolean;
}

const FolderTree = ({ selectedFolderId, onSelectFolder, canManage }: Props) => {
  const { folders, createFolder, deleteFolder, getRootFolders, getSubfolders } = useDocumentFolders();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [parentId, setParentId] = useState<string>('root');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleCreate = () => {
    if (!newName) return;
    createFolder.mutate({ name: newName, parentId: parentId === 'root' ? null : parentId }, {
      onSuccess: () => { setShowCreate(false); setNewName(''); },
    });
  };

  const renderFolder = (folder: DocumentFolder, depth = 0) => {
    const subs = getSubfolders(folder.id);
    const isExpanded = expanded.has(folder.id);
    const isSelected = selectedFolderId === folder.id;

    return (
      <div key={folder.id}>
        <div
          className={cn(
            'flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-muted/50 group',
            isSelected && 'bg-primary/10 text-primary font-medium'
          )}
          style={{ paddingLeft: `${8 + depth * 16}px` }}
          onClick={() => onSelectFolder(isSelected ? null : folder.id)}
        >
          {subs.length > 0 ? (
            <button onClick={e => { e.stopPropagation(); toggle(folder.id); }} className="p-0.5">
              {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
          ) : <span className="w-4" />}
          <Folder className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1 truncate">{folder.folder_name}</span>
          {canManage && (
            <Button
              variant="ghost" size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100"
              onClick={e => { e.stopPropagation(); deleteFolder.mutate(folder.id); }}
            >
              <Trash2 className="h-3 w-3 text-destructive" />
            </Button>
          )}
        </div>
        {isExpanded && subs.map(sub => renderFolder(sub, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground">Folders</h3>
        {canManage && (
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowCreate(true)}>
            <FolderPlus className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div
        className={cn(
          'flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer text-sm hover:bg-muted/50',
          !selectedFolderId && 'bg-primary/10 text-primary font-medium'
        )}
        onClick={() => onSelectFolder(null)}
      >
        <Folder className="h-4 w-4 text-muted-foreground" />
        <span>All Documents</span>
      </div>

      {getRootFolders().map(f => renderFolder(f))}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create Folder</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Folder Name</Label>
              <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="New Folder" />
            </div>
            <div>
              <Label>Parent Folder</Label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="root">Root</SelectItem>
                  {folders.map(f => <SelectItem key={f.id} value={f.id}>{f.folder_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCreate} disabled={!newName || createFolder.isPending} className="w-full">
              {createFolder.isPending ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FolderTree;
