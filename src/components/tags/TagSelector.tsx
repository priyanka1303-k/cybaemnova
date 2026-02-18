import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Plus, Tag as TagIcon, Search, Check } from 'lucide-react';
import { useTags, type Tag } from '@/hooks/useTags';
import { TagBadge } from './TagBadge';
import { cn } from '@/lib/utils';

interface TagSelectorProps {
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
  onCreateTag?: (name: string, color: string) => void;
  compact?: boolean;
}

const TAG_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6366f1', '#a855f7', '#ec4899'];

export const TagSelector: React.FC<TagSelectorProps> = ({
  selectedTagIds,
  onToggleTag,
  onCreateTag,
  compact = false,
}) => {
  const { tags } = useTags();
  const [search, setSearch] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6366f1');
  const [showCreate, setShowCreate] = useState(false);

  const filtered = tags.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size={compact ? 'xs' : 'sm'} className="gap-1.5">
          <TagIcon className="h-3 w-3" />
          {compact ? '' : 'Tags'}
          {selectedTagIds.length > 0 && (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[10px] font-bold">
              {selectedTagIds.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search tags..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-8 pl-7 text-xs"
            />
          </div>

          <div className="max-h-40 overflow-y-auto space-y-0.5">
            {filtered.map(tag => (
              <button
                key={tag.id}
                onClick={() => onToggleTag(tag.id)}
                className={cn(
                  'w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs hover:bg-muted/50 transition-colors',
                  selectedTagIds.includes(tag.id) && 'bg-muted'
                )}
              >
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                <span className="flex-1 text-left truncate">{tag.name}</span>
                {selectedTagIds.includes(tag.id) && <Check className="h-3 w-3 text-primary" />}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-2">No tags found</p>
            )}
          </div>

          {onCreateTag && (
            <>
              <div className="border-t pt-2">
                {showCreate ? (
                  <div className="space-y-2">
                    <Input
                      placeholder="Tag name"
                      value={newTagName}
                      onChange={e => setNewTagName(e.target.value)}
                      className="h-7 text-xs"
                    />
                    <div className="flex gap-1">
                      {TAG_COLORS.map(c => (
                        <button
                          key={c}
                          onClick={() => setNewTagColor(c)}
                          className={cn(
                            'w-5 h-5 rounded-full border-2 transition-transform',
                            newTagColor === c ? 'border-foreground scale-110' : 'border-transparent'
                          )}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="xs"
                        className="flex-1 text-xs"
                        disabled={!newTagName.trim()}
                        onClick={() => {
                          onCreateTag(newTagName.trim(), newTagColor);
                          setNewTagName('');
                          setShowCreate(false);
                        }}
                      >
                        Create
                      </Button>
                      <Button size="xs" variant="ghost" onClick={() => setShowCreate(false)} className="text-xs">
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs gap-1"
                    onClick={() => setShowCreate(true)}
                  >
                    <Plus className="h-3 w-3" /> Create Tag
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
