import { useEffect, useState } from 'react';
import { useNotesFolders, NotesFolder } from '@/hooks/useNotesFolders';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Folder, FolderPlus, ChevronRight, ChevronDown, Trash2, Share2, Users, Star, Inbox, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  selectedFolderId: string | null | 'unfiled' | 'favorites';
  onSelectFolder: (id: string | null | 'unfiled' | 'favorites') => void;
  onShareFolder?: (folder: NotesFolder) => void;
  openCreateSignal?: number;
}

const NotesFolderTree = ({ selectedFolderId, onSelectFolder, onShareFolder, openCreateSignal }: Props) => {
  const { folders, createFolder, deleteFolder } = useNotesFolders();
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    if (openCreateSignal && openCreateSignal > 0) setShowCreate(true);
  }, [openCreateSignal]);

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [parent, setParent] = useState<string>('root');
  const [shared, setShared] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [foldersSectionOpen, setFoldersSectionOpen] = useState<boolean>(() => {
    return localStorage.getItem('notes:folders-section-open') !== '0';
  });
  const [quickSectionOpen, setQuickSectionOpen] = useState<boolean>(() => {
    return localStorage.getItem('notes:quick-section-open') !== '0';
  });

  useEffect(() => {
    localStorage.setItem('notes:folders-section-open', foldersSectionOpen ? '1' : '0');
  }, [foldersSectionOpen]);

  useEffect(() => {
    localStorage.setItem('notes:quick-section-open', quickSectionOpen ? '1' : '0');
  }, [quickSectionOpen]);

  const expandAll = () => setExpanded(new Set(folders.map(f => f.id)));
  const collapseAll = () => setExpanded(new Set());

  const rootFolders = folders.filter(f => !f.parent_folder_id);
  const sharedFolders = folders.filter(f => f.is_shared);
  const getSubs = (id: string) => folders.filter(f => f.parent_folder_id === id);

  const toggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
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

  const QuickItem = ({
    icon: Icon,
    label,
    iconClass,
    active,
    onClick,
    count,
  }: {
    icon: any;
    label: string;
    iconClass?: string;
    active: boolean;
    onClick: () => void;
    count?: number;
  }) => (
    <button
      onClick={onClick}
      className={cn(
        'group w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm transition-all',
        active
          ? 'bg-primary/10 text-primary font-medium'
          : 'text-foreground/80 hover:bg-muted/70 hover:text-foreground'
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0', iconClass || (active ? 'text-primary' : 'text-muted-foreground'))} />
      <span className="flex-1 text-left truncate">{label}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground group-hover:bg-background">
          {count}
        </span>
      )}
    </button>
  );

  const renderFolder = (folder: NotesFolder, depth = 0) => {
    const subs = getSubs(folder.id);
    const isOpen = expanded.has(folder.id);
    const isSelected = selectedFolderId === folder.id;
    return (
      <div key={folder.id} className="animate-in fade-in slide-in-from-left-1 duration-200">
        <div
          className={cn(
            'group flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer text-sm transition-all',
            isSelected
              ? 'bg-primary/10 text-primary font-medium'
              : 'text-foreground/80 hover:bg-muted/70 hover:text-foreground'
          )}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          onClick={() => onSelectFolder(folder.id)}
        >
          {subs.length > 0 ? (
            <button
              onClick={e => { e.stopPropagation(); toggle(folder.id); }}
              className="p-0.5 hover:bg-background rounded transition-colors"
            >
              {isOpen
                ? <ChevronDown className="h-3 w-3 transition-transform" />
                : <ChevronRight className="h-3 w-3 transition-transform" />}
            </button>
          ) : <span className="w-4" />}
          <Folder className={cn('h-4 w-4 shrink-0', folder.is_shared ? 'text-primary' : 'text-muted-foreground')} />
          <span className="flex-1 truncate">{folder.folder_name}</span>
          {folder.is_shared && <Users className="h-3 w-3 text-muted-foreground shrink-0" />}
          <div className="opacity-0 group-hover:opacity-100 flex transition-opacity">
            {onShareFolder && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-background"
                onClick={e => { e.stopPropagation(); onShareFolder(folder); }}
              >
                <Share2 className="h-3 w-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 hover:bg-destructive/10"
              onClick={e => {
                e.stopPropagation();
                if (confirm(`Delete folder "${folder.folder_name}"? Notes inside will become unfiled.`)) deleteFolder.mutate(folder.id);
              }}
            >
              <Trash2 className="h-3 w-3 text-destructive" />
            </Button>
          </div>
        </div>
        {isOpen && subs.map(s => renderFolder(s, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Quick views */}
      <div>
        <div className="flex items-center justify-between px-2 mb-1.5">
          <button
            onClick={() => setQuickSectionOpen(o => !o)}
            className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
            title={quickSectionOpen ? 'Collapse' : 'Expand'}
          >
            {quickSectionOpen
              ? <ChevronDown className="h-3 w-3" />
              : <ChevronRight className="h-3 w-3" />}
            Library
          </button>
        </div>
        {quickSectionOpen && (
          <div className="space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-200">
            <QuickItem
              icon={Layers}
              label="All Notes"
              active={selectedFolderId === null}
              onClick={() => onSelectFolder(null)}
            />
            <QuickItem
              icon={Star}
              label="Favorites"
              iconClass={selectedFolderId === 'favorites' ? 'text-yellow-500 fill-yellow-500' : 'text-yellow-500'}
              active={selectedFolderId === 'favorites'}
              onClick={() => onSelectFolder('favorites')}
            />
            <QuickItem
              icon={Users}
              label="Shared"
              active={false}
              count={sharedFolders.length}
              onClick={() => {/* Could open shared scope */}}
            />
            <QuickItem
              icon={Inbox}
              label="Unfiled"
              active={selectedFolderId === 'unfiled'}
              onClick={() => onSelectFolder('unfiled')}
            />
          </div>
        )}
      </div>

      {/* Folders */}
      <div>
        <div className="flex items-center justify-between px-2 mb-1.5 group">
          <button
            onClick={() => setFoldersSectionOpen(o => !o)}
            className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
            title={foldersSectionOpen ? 'Collapse folders' : 'Expand folders'}
          >
            {foldersSectionOpen
              ? <ChevronDown className="h-3 w-3" />
              : <ChevronRight className="h-3 w-3" />}
            Folders
            {rootFolders.length > 0 && (
              <span className="ml-1 text-muted-foreground/70 normal-case font-normal">({rootFolders.length})</span>
            )}
          </button>
          <div className="flex items-center gap-0.5">
            {foldersSectionOpen && rootFolders.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => (expanded.size > 0 ? collapseAll() : expandAll())}
                title={expanded.size > 0 ? 'Collapse all' : 'Expand all'}
              >
                {expanded.size > 0
                  ? <ChevronDown className="h-3 w-3" />
                  : <ChevronRight className="h-3 w-3" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 hover:bg-muted"
              onClick={() => setShowCreate(true)}
              title="New folder"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        {foldersSectionOpen && (
          <div className="space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-200">
            {rootFolders.length === 0 ? (
              <button
                onClick={() => setShowCreate(true)}
                className="w-full px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md text-left transition-colors flex items-center gap-2"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Create your first folder
              </button>
            ) : (
              rootFolders.map(f => renderFolder(f))
            )}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label>Folder name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="My Folder" autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>Description (optional)</Label>
              <Textarea value={desc} onChange={e => setDesc(e.target.value)} rows={2} placeholder="What's this folder for?" />
            </div>
            <div className="space-y-1.5">
              <Label>Parent folder</Label>
              <Select value={parent} onValueChange={setParent}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="root">— Root —</SelectItem>
                  {folders.map(f => <SelectItem key={f.id} value={f.id}>{f.folder_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3 bg-muted/30">
              <div>
                <Label className="cursor-pointer">Shared folder</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Add specific users after creating.</p>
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
