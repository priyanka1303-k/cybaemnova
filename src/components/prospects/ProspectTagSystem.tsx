import React, { useState } from 'react';
import { Check, Plus, X, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useProspects, type ProspectStatus } from '@/hooks/useProspects';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

// ─── Pipeline Stage System ─────────────────────────────────────────
// 7 high-level stages that group granular prospect statuses

export type PipelineStage = 'new' | 'contacted' | 'qualified' | 'follow_up' | 'not_interested' | 'invalid' | 'converted';

export interface PipelineStageMeta {
  key: PipelineStage;
  label: string;
  emoji: string;
  color: string;       // bg class
  textColor: string;
  borderColor: string;
}

export const PIPELINE_STAGES: PipelineStageMeta[] = [
  { key: 'new', label: 'NEW', emoji: '🆕', color: 'bg-slate-500/15', textColor: 'text-slate-700 dark:text-slate-300', borderColor: 'border-slate-300 dark:border-slate-600' },
  { key: 'contacted', label: 'CONTACTED', emoji: '📞', color: 'bg-blue-500/15', textColor: 'text-blue-700 dark:text-blue-400', borderColor: 'border-blue-300 dark:border-blue-700' },
  { key: 'qualified', label: 'QUALIFIED', emoji: '✅', color: 'bg-emerald-500/15', textColor: 'text-emerald-700 dark:text-emerald-400', borderColor: 'border-emerald-300 dark:border-emerald-700' },
  { key: 'follow_up', label: 'FOLLOW UP', emoji: '🔁', color: 'bg-amber-500/15', textColor: 'text-amber-700 dark:text-amber-400', borderColor: 'border-amber-300 dark:border-amber-700' },
  { key: 'not_interested', label: 'NOT INTERESTED', emoji: '❌', color: 'bg-red-500/15', textColor: 'text-red-700 dark:text-red-400', borderColor: 'border-red-300 dark:border-red-700' },
  { key: 'invalid', label: 'INVALID', emoji: '🚫', color: 'bg-rose-500/15', textColor: 'text-rose-700 dark:text-rose-400', borderColor: 'border-rose-300 dark:border-rose-700' },
  { key: 'converted', label: 'CONVERTED', emoji: '🔄', color: 'bg-purple-500/15', textColor: 'text-purple-700 dark:text-purple-400', borderColor: 'border-purple-300 dark:border-purple-700' },
];

/** Map granular DB status → pipeline stage */
export const STATUS_TO_PIPELINE: Record<ProspectStatus, PipelineStage> = {
  not_called: 'new',
  call_attempted: 'contacted',
  connected: 'contacted',
  contacted: 'contacted',
  not_reachable: 'contacted',
  mail_sent: 'contacted',
  interested: 'qualified',
  requirement_received: 'qualified',
  meeting_scheduled: 'qualified',
  proposal_sent: 'qualified',
  follow_up_required: 'follow_up',
  callback_scheduled: 'follow_up',
  nurturing: 'follow_up',
  not_interested: 'not_interested',
  do_not_call: 'invalid',
  converted_to_lead: 'converted',
};

/** Get pipeline stage metadata from a granular status */
export const getPipelineStage = (status: ProspectStatus): PipelineStageMeta => {
  const stageKey = STATUS_TO_PIPELINE[status] || 'new';
  return PIPELINE_STAGES.find(s => s.key === stageKey) || PIPELINE_STAGES[0];
};

/** Get all granular statuses that belong to a pipeline stage */
export const getStatusesForPipelineStage = (stage: PipelineStage): ProspectStatus[] => {
  return (Object.entries(STATUS_TO_PIPELINE) as [ProspectStatus, PipelineStage][])
    .filter(([_, s]) => s === stage)
    .map(([status]) => status);
};

/** Pipeline Stage Badge component */
export const PipelineStageBadge: React.FC<{
  status: ProspectStatus;
  size?: 'sm' | 'md';
}> = ({ status, size = 'sm' }) => {
  const stage = getPipelineStage(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md font-semibold border uppercase tracking-wide',
        stage.color, stage.textColor, stage.borderColor,
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs',
      )}
    >
      {stage.emoji} {stage.label}
    </span>
  );
};

// ─── Tag System ─────────────────────────────────────────────────────

export interface ProspectTag {
  label: string;
  emoji: string;
  category: 'communication' | 'qualification' | 'followup' | 'rejection' | 'conversion';
  color: string;
  textColor: string;
  borderColor: string;
}

export const TAG_CATEGORIES = [
  { key: 'communication', label: 'Communication', icon: '📞' },
  { key: 'qualification', label: 'Qualification', icon: '✅' },
  { key: 'followup', label: 'Follow-up', icon: '🔁' },
  { key: 'rejection', label: 'Rejection', icon: '❌' },
  { key: 'conversion', label: 'Conversion', icon: '🔄' },
] as const;

export const PROSPECT_PRESET_TAGS: ProspectTag[] = [
  // Communication
  { label: 'Contacted', emoji: '📞', category: 'communication', color: 'bg-blue-500/15', textColor: 'text-blue-700 dark:text-blue-400', borderColor: 'border-blue-300 dark:border-blue-700' },
  { label: 'Not Reachable', emoji: '📵', category: 'communication', color: 'bg-slate-500/15', textColor: 'text-slate-700 dark:text-slate-400', borderColor: 'border-slate-300 dark:border-slate-700' },
  { label: 'Wrong Number', emoji: '❌', category: 'communication', color: 'bg-red-500/15', textColor: 'text-red-700 dark:text-red-400', borderColor: 'border-red-300 dark:border-red-700' },
  { label: 'Switched Off', emoji: '📵', category: 'communication', color: 'bg-gray-500/15', textColor: 'text-gray-700 dark:text-gray-400', borderColor: 'border-gray-300 dark:border-gray-700' },
  { label: 'No Response', emoji: '⏳', category: 'communication', color: 'bg-amber-500/15', textColor: 'text-amber-700 dark:text-amber-400', borderColor: 'border-amber-300 dark:border-amber-700' },

  // Qualification
  { label: 'Qualified Lead', emoji: '✅', category: 'qualification', color: 'bg-emerald-500/15', textColor: 'text-emerald-700 dark:text-emerald-400', borderColor: 'border-emerald-300 dark:border-emerald-700' },
  { label: 'High Potential', emoji: '🔥', category: 'qualification', color: 'bg-orange-500/15', textColor: 'text-orange-700 dark:text-orange-400', borderColor: 'border-orange-300 dark:border-orange-700' },
  { label: 'Budget Issue', emoji: '💰', category: 'qualification', color: 'bg-yellow-500/15', textColor: 'text-yellow-700 dark:text-yellow-400', borderColor: 'border-yellow-300 dark:border-yellow-700' },
  { label: 'Decision Pending', emoji: '🧠', category: 'qualification', color: 'bg-violet-500/15', textColor: 'text-violet-700 dark:text-violet-400', borderColor: 'border-violet-300 dark:border-violet-700' },
  { label: 'Interested', emoji: '👍', category: 'qualification', color: 'bg-green-500/15', textColor: 'text-green-700 dark:text-green-400', borderColor: 'border-green-300 dark:border-green-700' },

  // Follow-up
  { label: 'Follow-up Required', emoji: '🔁', category: 'followup', color: 'bg-amber-500/15', textColor: 'text-amber-700 dark:text-amber-400', borderColor: 'border-amber-300 dark:border-amber-700' },
  { label: 'Callback Scheduled', emoji: '📅', category: 'followup', color: 'bg-indigo-500/15', textColor: 'text-indigo-700 dark:text-indigo-400', borderColor: 'border-indigo-300 dark:border-indigo-700' },
  { label: 'Meeting Booked', emoji: '📆', category: 'followup', color: 'bg-teal-500/15', textColor: 'text-teal-700 dark:text-teal-400', borderColor: 'border-teal-300 dark:border-teal-700' },

  // Rejection
  { label: 'Not Interested', emoji: '❌', category: 'rejection', color: 'bg-red-500/15', textColor: 'text-red-700 dark:text-red-400', borderColor: 'border-red-300 dark:border-red-700' },
  { label: 'Competitor Selected', emoji: '⚠️', category: 'rejection', color: 'bg-orange-500/15', textColor: 'text-orange-700 dark:text-orange-400', borderColor: 'border-orange-300 dark:border-orange-700' },
  { label: 'Invalid Lead', emoji: '🚫', category: 'rejection', color: 'bg-rose-500/15', textColor: 'text-rose-700 dark:text-rose-400', borderColor: 'border-rose-300 dark:border-rose-700' },

  // Conversion
  { label: 'Converted', emoji: '🔄', category: 'conversion', color: 'bg-purple-500/15', textColor: 'text-purple-700 dark:text-purple-400', borderColor: 'border-purple-300 dark:border-purple-700' },
  { label: 'Proposal Sent', emoji: '📄', category: 'conversion', color: 'bg-cyan-500/15', textColor: 'text-cyan-700 dark:text-cyan-400', borderColor: 'border-cyan-300 dark:border-cyan-700' },
];

const getTagMeta = (tagLabel: string): ProspectTag => {
  return PROSPECT_PRESET_TAGS.find(t => t.label === tagLabel) || {
    label: tagLabel,
    emoji: '🏷️',
    category: 'communication',
    color: 'bg-muted',
    textColor: 'text-muted-foreground',
    borderColor: 'border-border',
  };
};

/** Get tags grouped by category */
export const getTagsByCategory = () => {
  return TAG_CATEGORIES.map(cat => ({
    ...cat,
    tags: PROSPECT_PRESET_TAGS.filter(t => t.category === cat.key),
  }));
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

/** Inline tag list shown in table rows — shows max tags with expandable tooltip */
export const ProspectTagList: React.FC<{
  tags: string[] | null;
  max?: number;
}> = ({ tags, max = 3 }) => {
  if (!tags || tags.length === 0) return <span className="text-xs text-muted-foreground">—</span>;

  const visible = tags.slice(0, max);
  const overflow = tags.slice(max);

  return (
    <div className="flex gap-1 flex-wrap max-w-[220px]">
      {visible.map((tag) => (
        <ProspectTagBadge key={tag} tag={tag} />
      ))}
      {overflow.length > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex items-center px-1.5 py-0 text-[10px] rounded-full bg-muted text-muted-foreground border border-border cursor-default font-medium">
              +{overflow.length} more
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[240px]">
            <div className="flex flex-wrap gap-1">
              {overflow.map(t => <ProspectTagBadge key={t} tag={t} size="sm" />)}
            </div>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};

/** Quick-tag popover for adding/removing tags — categorized */
export const ProspectTagPicker: React.FC<{
  prospectId: string;
  currentTags: string[] | null;
  trigger?: React.ReactNode;
}> = ({ prospectId, currentTags, trigger }) => {
  const [open, setOpen] = useState(false);
  const { updateProspect } = useProspects();
  const { toast } = useToast();
  const tags = currentTags || [];
  const categorized = getTagsByCategory();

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
      <PopoverContent className="w-64 p-0" align="end">
        <div className="px-3 pt-3 pb-1.5">
          <p className="text-xs font-semibold text-foreground">Manage Tags</p>
          <p className="text-[10px] text-muted-foreground">{tags.length} tag{tags.length !== 1 ? 's' : ''} assigned</p>
        </div>
        <ScrollArea className="max-h-[320px]">
          <div className="px-2 pb-2">
            {categorized.map((cat) => (
              <div key={cat.key} className="mb-1">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1 py-1.5 flex items-center gap-1">
                  <span>{cat.icon}</span> {cat.label}
                </p>
                <div className="space-y-0.5">
                  {cat.tags.map((preset) => {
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
              </div>
            ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

/** Auto-tagging: returns tags that should be applied based on status change */
export const getAutoTagsForStatus = (status: string): string[] => {
  const mapping: Record<string, string[]> = {
    // NEW → no auto tags
    not_called: [],
    // CONTACTED statuses
    call_attempted: ['Contacted'],
    connected: ['Contacted'],
    contacted: ['Contacted'],
    not_reachable: ['Not Reachable'],
    mail_sent: ['Contacted'],
    // QUALIFIED statuses
    interested: ['Qualified Lead', 'Interested'],
    requirement_received: ['Qualified Lead'],
    meeting_scheduled: ['Qualified Lead', 'Meeting Booked'],
    proposal_sent: ['Qualified Lead', 'Proposal Sent'],
    // FOLLOW-UP statuses
    follow_up_required: ['Follow-up Required'],
    callback_scheduled: ['Callback Scheduled'],
    nurturing: ['Follow-up Required'],
    // NOT INTERESTED
    not_interested: ['Not Interested'],
    // INVALID
    do_not_call: ['Not Interested', 'Invalid Lead'],
    // CONVERTED
    converted_to_lead: ['Converted'],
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
