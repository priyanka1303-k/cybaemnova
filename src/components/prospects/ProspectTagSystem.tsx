import React, { useState } from 'react';
import { Check, Plus, X, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useProspects } from '@/hooks/useProspects';
import { useToast } from '@/hooks/use-toast';

export interface ProspectTag {
  label: string;
  emoji: string;
  color: string;       // tailwind bg class
  textColor: string;   // tailwind text class
  borderColor: string; // tailwind border class
}

export const PROSPECT_PRESET_TAGS: ProspectTag[] = [
  { label: 'Qualified Lead', emoji: '✅', color: 'bg-emerald-500/15', textColor: 'text-emerald-700 dark:text-emerald-400', borderColor: 'border-emerald-300 dark:border-emerald-700' },
  { label: 'Contacted', emoji: '📞', color: 'bg-blue-500/15', textColor: 'text-blue-700 dark:text-blue-400', borderColor: 'border-blue-300 dark:border-blue-700' },
  { label: 'Not Interested', emoji: '❌', color: 'bg-red-500/15', textColor: 'text-red-700 dark:text-red-400', borderColor: 'border-red-300 dark:border-red-700' },
  { label: 'Follow-up', emoji: '🔁', color: 'bg-amber-500/15', textColor: 'text-amber-700 dark:text-amber-400', borderColor: 'border-amber-300 dark:border-amber-700' },
  { label: 'Converted', emoji: '🔄', color: 'bg-purple-500/15', textColor: 'text-purple-700 dark:text-purple-400', borderColor: 'border-purple-300 dark:border-purple-700' },
  { label: 'Hot Lead', emoji: '🔥', color: 'bg-orange-500/15', textColor: 'text-orange-700 dark:text-orange-400', borderColor: 'border-orange-300 dark:border-orange-700' },
  { label: 'Meeting Set', emoji: '📅', color: 'bg-indigo-500/15', textColor: 'text-indigo-700 dark:text-indigo-400', borderColor: 'border-indigo-300 dark:border-indigo-700' },
  { label: 'Proposal Sent', emoji: '📄', color: 'bg-cyan-500/15', textColor: 'text-cyan-700 dark:text-cyan-400', borderColor: 'border-cyan-300 dark:border-cyan-700' },
];

const getTagMeta = (tagLabel: string): ProspectTag => {
  return PROSPECT_PRESET_TAGS.find(t => t.label === tagLabel) || {
    label: tagLabel,
    emoji: '🏷️',
    color: 'bg-muted',
    textColor: 'text-muted-foreground',
    borderColor: 'border-border',
  };
};

/** Color-coded tag badge */
export const ProspectTagBadge: React.FC<{
  tag: string;
  size?: 'sm' | 'md';
  onRemove?: () => void;
}> = ({ tag, size = 'sm', onRemove }) => {
  const meta = getTagMeta(tag);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium border',
        meta.color, meta.textColor, meta.borderColor,
        size === 'sm' ? 'px-1.5 py-0 text-[10px]' : 'px-2.5 py-0.5 text-xs',
      )}
    >
      <span className="shrink-0">{meta.emoji}</span>
      {tag}
      {onRemove && (
        <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="hover:opacity-70 ml-0.5">
          <X className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
        </button>
      )}
    </span>
  );
};

/** Inline tag list shown in table rows */
export const ProspectTagList: React.FC<{
  tags: string[] | null;
  max?: number;
}> = ({ tags, max = 2 }) => {
  if (!tags || tags.length === 0) return <span className="text-xs text-muted-foreground">-</span>;
  return (
    <div className="flex gap-1 flex-wrap max-w-[160px]">
      {tags.slice(0, max).map((tag) => (
        <ProspectTagBadge key={tag} tag={tag} />
      ))}
      {tags.length > max && (
        <span className="text-[10px] text-muted-foreground">+{tags.length - max}</span>
      )}
    </div>
  );
};

/** Quick-tag popover for adding/removing tags */
export const ProspectTagPicker: React.FC<{
  prospectId: string;
  currentTags: string[] | null;
  trigger?: React.ReactNode;
}> = ({ prospectId, currentTags, trigger }) => {
  const [open, setOpen] = useState(false);
  const { updateProspect } = useProspects();
  const { toast } = useToast();
  const tags = currentTags || [];

  const toggleTag = async (tagLabel: string) => {
    const newTags = tags.includes(tagLabel)
      ? tags.filter(t => t !== tagLabel)
      : [...tags, tagLabel];
    
    try {
      await updateProspect.mutateAsync({ id: prospectId, tags: newTags });
      toast({ title: tags.includes(tagLabel) ? `Removed "${tagLabel}"` : `Added "${tagLabel}"` });
    } catch {
      toast({ title: 'Failed to update tag', variant: 'destructive' });
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
            <Tag className="h-3 w-3" />
            Tag
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="end">
        <p className="text-xs font-medium text-muted-foreground mb-2 px-1">Select Tags</p>
        <div className="space-y-0.5">
          {PROSPECT_PRESET_TAGS.map((preset) => {
            const isActive = tags.includes(preset.label);
            return (
              <button
                key={preset.label}
                onClick={() => toggleTag(preset.label)}
                className={cn(
                  'w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors text-left',
                  isActive ? 'bg-accent' : 'hover:bg-accent/50',
                )}
              >
                <span>{preset.emoji}</span>
                <span className="flex-1">{preset.label}</span>
                {isActive && <Check className="h-3.5 w-3.5 text-primary" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};

/** Auto-tagging helper: returns tags that should be applied based on status */
export const getAutoTagsForStatus = (status: string): string[] => {
  const mapping: Record<string, string[]> = {
    interested: ['Qualified Lead'],
    contacted: ['Contacted'],
    connected: ['Contacted'],
    not_interested: ['Not Interested'],
    do_not_call: ['Not Interested'],
    follow_up_required: ['Follow-up'],
    callback_scheduled: ['Follow-up'],
    converted_to_lead: ['Converted'],
    meeting_scheduled: ['Meeting Set'],
    proposal_sent: ['Proposal Sent'],
  };
  return mapping[status] || [];
};

/** Merges auto-tags with existing tags (deduped) */
export const mergeAutoTags = (existing: string[] | null, status: string): string[] => {
  const current = existing || [];
  const autoTags = getAutoTagsForStatus(status);
  const merged = [...current];
  autoTags.forEach(t => {
    if (!merged.includes(t)) merged.push(t);
  });
  return merged;
};
