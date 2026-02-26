import React, { useState, useMemo, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';
import { useSprints } from '@/hooks/useSprints';
import { useStories, StoryStatus, Story } from '@/hooks/useStories';
import { useUsers } from '@/hooks/useUsers';
import { EmptyState } from '@/components/common/EmptyState';
import {
  Plus, Target, Clock, AlertTriangle, Filter, Users, LayoutGrid,
  Calendar, Zap, Play, CheckCircle2, Layers
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';

interface EnterpriseSprintBoardProps {
  projectId: string;
}

const COLUMNS: { id: StoryStatus; label: string; wipLimit?: number }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress', wipLimit: 5 },
  { id: 'review', label: 'Review', wipLimit: 3 },
  { id: 'done', label: 'Done' },
];

const priorityDot: Record<string, string> = {
  urgent: 'bg-destructive',
  high: 'bg-warning',
  medium: 'bg-primary',
  low: 'bg-muted-foreground',
};

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const EnterpriseSprintBoard: React.FC<EnterpriseSprintBoardProps> = ({ projectId }) => {
  const { sprints, activeSprint, createSprint, updateSprint } = useSprints(projectId);
  const [selectedSprintId, setSelectedSprintId] = useState<string | undefined>(undefined);
  const sprintId = selectedSprintId || activeSprint?.id;
  const { stories, createStory, updateStory, storyStats } = useStories({ projectId, sprintId });
  const { activeUsers } = useUsers();

  const [isSprintOpen, setIsSprintOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [filterUser, setFilterUser] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'board' | 'swimlane'>('board');

  const [newSprint, setNewSprint] = useState({ sprint_name: '', start_date: '', end_date: '', sprint_goal: '' });
  const [newStory, setNewStory] = useState({ title: '', description: '', story_points: 0, priority: 'medium', owner_id: '' });

  const currentSprint = sprints.find(s => s.id === sprintId);

  const filteredStories = useMemo(() => {
    let result = stories;
    if (filterUser !== 'all') result = result.filter(s => s.owner_id === filterUser);
    if (filterPriority !== 'all') result = result.filter(s => s.priority === filterPriority);
    return result;
  }, [stories, filterUser, filterPriority]);

  const swimlaneUsers = useMemo(() => {
    const userMap = new Map<string, { name: string; stories: Story[] }>();
    userMap.set('unassigned', { name: 'Unassigned', stories: [] });
    filteredStories.forEach(s => {
      const key = s.owner_id || 'unassigned';
      if (!userMap.has(key)) userMap.set(key, { name: s.owner?.full_name || 'Unknown', stories: [] });
      userMap.get(key)!.stories.push(s);
    });
    return Array.from(userMap.entries());
  }, [filteredStories]);

  const handleDragEnd = useCallback((result: DropResult) => {
    if (!result.destination) return;
    const newStatus = result.destination.droppableId.split('__')[0] as StoryStatus;
    const storyId = result.draggableId;
    const story = stories.find(s => s.id === storyId);
    if (story && story.status !== newStatus) {
      updateStory.mutate({ id: storyId, status: newStatus as any });
    }
  }, [stories, updateStory]);

  const handleCreateSprint = () => {
    createSprint.mutate({ ...newSprint, project_id: projectId }, {
      onSuccess: () => { setIsSprintOpen(false); setNewSprint({ sprint_name: '', start_date: '', end_date: '', sprint_goal: '' }); },
    });
  };

  const handleCreateStory = () => {
    createStory.mutate({ ...newStory, project_id: projectId, sprint_id: sprintId }, {
      onSuccess: () => { setIsStoryOpen(false); setNewStory({ title: '', description: '', story_points: 0, priority: 'medium', owner_id: '' }); },
    });
  };

  const progressPercent = storyStats.totalPoints > 0
    ? Math.round((storyStats.completedPoints / storyStats.totalPoints) * 100)
    : 0;

  const sprintDaysLeft = currentSprint
    ? Math.max(0, differenceInDays(new Date(currentSprint.end_date), new Date()))
    : 0;

  const renderStoryCard = (story: Story, index: number) => (
    <Draggable key={story.id} draggableId={story.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={cn(
            'p-3 rounded-lg border bg-card cursor-grab transition-all duration-150',
            'hover:shadow-md hover:border-primary/30',
            snapshot.isDragging && 'shadow-lg ring-1 ring-primary/20 rotate-[0.5deg]',
            story.is_blocked && 'border-destructive/40'
          )}
        >
          {/* Priority dot + Title */}
          <div className="flex items-start gap-2">
            <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0', priorityDot[story.priority] || 'bg-muted-foreground')} />
            <h4 className="text-[13px] font-medium leading-snug line-clamp-2 flex-1">{story.title}</h4>
            {story.is_blocked && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p className="text-xs max-w-[200px]">Blocked: {story.blocked_reason || 'No reason provided'}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>

          {/* Meta row */}
          <div className="flex items-center justify-between mt-2.5 gap-1">
            <div className="flex items-center gap-1.5">
              {story.story_points > 0 && (
                <span className="text-[11px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                  {story.story_points} SP
                </span>
              )}
              {story.due_date && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                  <Calendar className="h-2.5 w-2.5" />
                  {format(new Date(story.due_date), 'MMM d')}
                </span>
              )}
            </div>
            {story.owner && (
              <Avatar className="h-5 w-5">
                <AvatarFallback className="text-[9px] bg-muted text-muted-foreground font-medium">
                  {getInitials(story.owner.full_name)}
                </AvatarFallback>
              </Avatar>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );

  const renderColumn = (col: typeof COLUMNS[0], columnStories: Story[], droppableId: string) => {
    const isOverWip = col.wipLimit && columnStories.length > col.wipLimit;
    const totalPoints = columnStories.reduce((s, st) => s + (st.story_points || 0), 0);

    return (
      <div key={droppableId} className="flex flex-col bg-muted/30 rounded-lg border border-border/50 min-w-[240px]">
        {/* Column header */}
        <div className="px-3 py-2.5 border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-foreground uppercase tracking-wide">{col.label}</h3>
              <span className={cn(
                'text-[10px] font-medium px-1.5 py-0.5 rounded-full',
                isOverWip ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
              )}>
                {columnStories.length}{col.wipLimit ? `/${col.wipLimit}` : ''}
              </span>
            </div>
            {totalPoints > 0 && (
              <span className="text-[10px] text-muted-foreground">{totalPoints} pts</span>
            )}
          </div>
          {isOverWip && (
            <p className="text-[10px] text-destructive mt-1 font-medium">WIP limit exceeded</p>
          )}
        </div>

        {/* Column body */}
        <Droppable droppableId={droppableId}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={cn(
                'p-2 space-y-2 min-h-[140px] flex-1 overflow-y-auto transition-colors duration-150',
                snapshot.isDraggingOver && 'bg-primary/[0.03]'
              )}
              style={{ maxHeight: 'calc(100vh - 340px)' }}
            >
              {columnStories.map((story, idx) => renderStoryCard(story, idx))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    );
  };

  // Empty state when no sprints
  if (sprints.length === 0) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={Layers}
          title="No sprints yet"
          description="Create your first sprint to start planning and tracking work."
          actionLabel="Create Sprint"
          onAction={() => setIsSprintOpen(true)}
        />
        <Dialog open={isSprintOpen} onOpenChange={setIsSprintOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Sprint</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Sprint Name *</Label><Input value={newSprint.sprint_name} onChange={e => setNewSprint({ ...newSprint, sprint_name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Start Date *</Label><Input type="date" value={newSprint.start_date} onChange={e => setNewSprint({ ...newSprint, start_date: e.target.value })} /></div>
                <div><Label>End Date *</Label><Input type="date" value={newSprint.end_date} onChange={e => setNewSprint({ ...newSprint, end_date: e.target.value })} /></div>
              </div>
              <div><Label>Sprint Goal</Label><Textarea value={newSprint.sprint_goal} onChange={e => setNewSprint({ ...newSprint, sprint_goal: e.target.value })} /></div>
              <Button onClick={handleCreateSprint} disabled={!newSprint.sprint_name || !newSprint.start_date || !newSprint.end_date} className="w-full">Create Sprint</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ─── SPRINT HEADER ─── */}
      <div className="bg-card border rounded-lg p-4 space-y-3">
        {/* Row 1: Sprint selector + actions */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <Select value={sprintId || ''} onValueChange={setSelectedSprintId}>
              <SelectTrigger className="w-[200px] h-8 text-sm">
                <SelectValue placeholder="Select Sprint" />
              </SelectTrigger>
              <SelectContent>
                {sprints.map(s => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="flex items-center gap-2">
                      {s.sprint_name}
                      <Badge variant={s.sprint_status === 'active' ? 'default' : 'secondary'} className="text-[10px]">
                        {s.sprint_status}
                      </Badge>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {currentSprint && (
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {format(new Date(currentSprint.start_date), 'MMM d')} – {format(new Date(currentSprint.end_date), 'MMM d')}
                <span className="ml-1.5 text-foreground font-medium">{sprintDaysLeft}d left</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentSprint?.sprint_status === 'planned' && (
              <Button size="sm" variant="outline" onClick={() => updateSprint.mutate({ id: currentSprint.id, sprint_status: 'active' as any })}>
                <Play className="h-3.5 w-3.5 mr-1" />Start Sprint
              </Button>
            )}
            {currentSprint?.sprint_status === 'active' && (
              <Button size="sm" variant="outline" onClick={() => updateSprint.mutate({ id: currentSprint.id, sprint_status: 'completed' as any })}>
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Complete
              </Button>
            )}

            <Dialog open={isStoryOpen} onOpenChange={setIsStoryOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1" />Add Story</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Story</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Title *</Label><Input value={newStory.title} onChange={e => setNewStory({ ...newStory, title: e.target.value })} /></div>
                  <div><Label>Description</Label><Textarea value={newStory.description} onChange={e => setNewStory({ ...newStory, description: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Story Points</Label><Input type="number" value={newStory.story_points} onChange={e => setNewStory({ ...newStory, story_points: parseInt(e.target.value) || 0 })} /></div>
                    <div><Label>Priority</Label>
                      <Select value={newStory.priority} onValueChange={v => setNewStory({ ...newStory, priority: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div><Label>Assign To</Label>
                    <Select value={newStory.owner_id} onValueChange={v => setNewStory({ ...newStory, owner_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>{activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreateStory} disabled={!newStory.title} className="w-full">Add Story</Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isSprintOpen} onOpenChange={setIsSprintOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><Plus className="h-3.5 w-3.5 mr-1" />Sprint</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Sprint</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div><Label>Sprint Name *</Label><Input value={newSprint.sprint_name} onChange={e => setNewSprint({ ...newSprint, sprint_name: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Start Date *</Label><Input type="date" value={newSprint.start_date} onChange={e => setNewSprint({ ...newSprint, start_date: e.target.value })} /></div>
                    <div><Label>End Date *</Label><Input type="date" value={newSprint.end_date} onChange={e => setNewSprint({ ...newSprint, end_date: e.target.value })} /></div>
                  </div>
                  <div><Label>Sprint Goal</Label><Textarea value={newSprint.sprint_goal} onChange={e => setNewSprint({ ...newSprint, sprint_goal: e.target.value })} /></div>
                  <Button onClick={handleCreateSprint} disabled={!newSprint.sprint_name || !newSprint.start_date || !newSprint.end_date} className="w-full">Create Sprint</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Row 2: Sprint progress + KPIs + Filters */}
        {currentSprint && (
          <div className="flex items-center justify-between flex-wrap gap-3">
            {/* Progress */}
            <div className="flex items-center gap-4 flex-1 min-w-[200px]">
              <div className="flex-1 max-w-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-muted-foreground">Sprint Progress</span>
                  <span className="text-[11px] font-semibold">{progressPercent}%</span>
                </div>
                <Progress value={progressPercent} className="h-1.5" />
              </div>

              {/* Compact KPI chips */}
              <div className="hidden sm:flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Target className="h-3 w-3" />{storyStats.totalPoints} pts
                </span>
                <span className="flex items-center gap-1 text-success">
                  <CheckCircle2 className="h-3 w-3" />{storyStats.completedPoints} done
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3 w-3" />{storyStats.total} stories
                </span>
                {filteredStories.filter(s => s.is_blocked).length > 0 && (
                  <span className="flex items-center gap-1 text-destructive font-medium">
                    <AlertTriangle className="h-3 w-3" />{filteredStories.filter(s => s.is_blocked).length} blocked
                  </span>
                )}
              </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2">
              <Select value={filterUser} onValueChange={setFilterUser}>
                <SelectTrigger className="h-7 w-[130px] text-xs">
                  <Users className="h-3 w-3 mr-1 text-muted-foreground" /><SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Members</SelectItem>
                  {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="h-7 w-[110px] text-xs">
                  <Filter className="h-3 w-3 mr-1 text-muted-foreground" /><SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant={viewMode === 'swimlane' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-7 px-2"
                onClick={() => setViewMode(viewMode === 'board' ? 'swimlane' : 'board')}
              >
                {viewMode === 'board' ? <Users className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        )}

        {currentSprint?.sprint_goal && (
          <p className="text-xs text-muted-foreground border-t border-border/50 pt-2">
            <span className="font-medium text-foreground">Goal:</span> {currentSprint.sprint_goal}
          </p>
        )}
      </div>

      {/* ─── BOARD ─── */}
      {sprintId ? (
        <DragDropContext onDragEnd={handleDragEnd}>
          {viewMode === 'board' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {COLUMNS.map(col => {
                const colStories = filteredStories.filter(s => s.status === col.id);
                return renderColumn(col, colStories, col.id);
              })}
            </div>
          ) : (
            <div className="space-y-5">
              {swimlaneUsers.map(([userId, { name, stories: userStories }]) => (
                <div key={userId}>
                  <div className="flex items-center gap-2 mb-2">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-[9px] bg-muted">{getInitials(name)}</AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold">{name}</span>
                    <span className="text-[10px] text-muted-foreground">{userStories.length} stories</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {COLUMNS.map(col => {
                      const colStories = userStories.filter(s => s.status === col.id);
                      return renderColumn(col, colStories, `${col.id}__${userId}`);
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DragDropContext>
      ) : (
        <EmptyState
          icon={Zap}
          title="Select a sprint"
          description="Choose a sprint from the dropdown above to view the board."
        />
      )}
    </div>
  );
};

export default EnterpriseSprintBoard;
