import { useNotesFolders } from '@/hooks/useNotesFolders';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Folder, FolderPlus, Inbox, Layers, NotebookPen, Star, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  selectedFolderId: string | null | 'unfiled' | 'favorites';
  onSelectFolder: (id: string | null | 'unfiled' | 'favorites') => void;
  onCreateFolder: () => void;
}

const NotesCollapsedRail = ({ selectedFolderId, onSelectFolder, onCreateFolder }: Props) => {
  const { folders } = useNotesFolders();
  const rootFolders = folders.filter(f => !f.parent_folder_id);

  const RailItem = ({
    icon: Icon,
    label,
    active,
    onClick,
    iconClass,
  }: {
    icon: any;
    label: string;
    active: boolean;
    onClick: () => void;
    iconClass?: string;
  }) => (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        <button
          onClick={onClick}
          className={cn(
            'h-9 w-9 rounded-lg flex items-center justify-center transition-all',
            active
              ? 'bg-primary/10 text-primary ring-1 ring-primary/20'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
          aria-label={label}
        >
          <Icon className={cn('h-4 w-4', iconClass)} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" className="text-xs">{label}</TooltipContent>
    </Tooltip>
  );

  return (
    <TooltipProvider>
      <div className="flex flex-col items-center gap-1 py-3">
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-sm mb-2">
          <NotebookPen className="h-4 w-4 text-primary-foreground" />
        </div>

        <RailItem icon={Layers} label="All Notes" active={selectedFolderId === null} onClick={() => onSelectFolder(null)} />
        <RailItem
          icon={Star}
          label="Favorites"
          active={selectedFolderId === 'favorites'}
          onClick={() => onSelectFolder('favorites')}
          iconClass={selectedFolderId === 'favorites' ? 'text-yellow-500 fill-yellow-500' : 'text-yellow-500'}
        />
        <RailItem icon={Users} label="Shared" active={false} onClick={() => {}} />
        <RailItem icon={Inbox} label="Unfiled" active={selectedFolderId === 'unfiled'} onClick={() => onSelectFolder('unfiled')} />

        {rootFolders.length > 0 && <div className="h-px w-6 bg-border my-2" />}

        {rootFolders.slice(0, 12).map(f => (
          <RailItem
            key={f.id}
            icon={Folder}
            label={f.folder_name}
            active={selectedFolderId === f.id}
            onClick={() => onSelectFolder(f.id)}
            iconClass={f.is_shared ? 'text-primary' : ''}
          />
        ))}

        <div className="h-px w-6 bg-border my-2" />
        <RailItem icon={FolderPlus} label="New folder" active={false} onClick={onCreateFolder} />
      </div>
    </TooltipProvider>
  );
};

export default NotesCollapsedRail;
