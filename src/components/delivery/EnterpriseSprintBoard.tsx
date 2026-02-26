import React, { useState, useMemo } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSprints } from '@/hooks/useSprints';
import { useStories, StoryStatus, Story } from '@/hooks/useStories';
import { useUsers } from '@/hooks/useUsers';
import { Plus, Target, Clock, TrendingUp, Zap, AlertTriangle, Filter, Users, LayoutGrid } from 'lucide-react';
import { format } from 'date-fns';

interface EnterpriseSprintBoardProps {
  projectId: string;
}

const COLUMNS: { id: StoryStatus; label: string; borderColor: string; wipLimit?: number }[] = [
  { id: 'todo', label: 'To Do', borderColor: 'border-t-blue-500' },
  { id: 'in_progress', label: 'In Progress', borderColor: 'border-t-yellow-500', wipLimit: 5 },
  { id: 'review', label: 'Review', borderColor: 'border-t-purple-500', wipLimit: 3 },
  { id: 'done', label: 'Done', borderColor: 'border-t-green-500' },
];

const priorityConfig: Record<string, { color: string; variant: 'destructive' | 'default' | 'secondary' | 'outline' }> = {
  urgent: { color: 'text-destructive', variant: 'destructive' },
  high: { color: 'text-orange-500', variant: 'default' },
  medium: { color: 'text-yellow-500', variant: 'secondary' },
  low: { color: 'text-muted-foreground', variant: 'outline' },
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

  // Swimlane grouping by assignee
  const swimlaneUsers = useMemo(() => {
    const userMap = new Map<string, { name: string; stories: Story[] }>();
    userMap.set('unassigned', { name: 'Unassigned', stories: [] });
    filteredStories.forEach(s => {
      const key = s.owner_id || 'unassigned';
      if (!userMap.has(key)) {
        userMap.set(key, { name: s.owner?.full_name || 'Unknown', stories: [] });
      }
      userMap.get(key)!.stories.push(s);
    });
    return Array.from(userMap.entries());
  }, [filteredStories]);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const newStatus = result.destination.droppableId.split('__')[0] as StoryStatus;
    const storyId = result.draggableId;
    const story = stories.find(s => s.id === storyId);
    if (story && story.status !== newStatus) {
      updateStory.mutate({ id: storyId, status: newStatus as any });
    }
  };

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

  const renderStoryCard = (story: Story, index: number) => (
    <Draggable key={story.id} draggableId={story.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`p-3 rounded-md border bg-background shadow-sm cursor-grab hover:shadow-md transition-all ${
            snapshot.isDragging ? 'shadow-lg ring-2 ring-primary/20 rotate-1' : ''
          } ${story.is_blocked ? 'border-destructive/50 bg-destructive/5' : ''}`}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-1">
              <h4 className="text-xs font-medium line-clamp-2 flex-1">{story.title}</h4>
              {story.is_blocked && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger><AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" /></TooltipTrigger>
                    <TooltipContent><p className="text-xs">Blocked: {story.blocked_reason || 'No reason'}</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {story.story_points > 0 && (
                <Badge variant="outline" className="text-[9px] h-4 px-1">{story.story_points} pts</Badge>
              )}
              <Badge variant={priorityConfig[story.priority]?.variant || 'secondary'} className="text-[9px] h-4 px-1">
                {story.priority}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              {story.due_date && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                  <Clock className="h-2.5 w-2.5" />
                  {format(new Date(story.due_date), 'M/d')}
                </span>
              )}
              {story.owner && (
                <Avatar className="h-5 w-5">
                  <AvatarFallback className="text-[8px] bg-primary/10">{getInitials(story.owner.full_name)}</AvatarFallback>
                </Avatar>
              )}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );

  const renderColumn = (col: typeof COLUMNS[0], columnStories: Story[], droppableId: string) => {
    const isOverWip = col.wipLimit && columnStories.length > col.wipLimit;
    return (
      <div key={droppableId} className={`rounded-lg border border-t-4 ${col.borderColor} bg-muted/20 min-w-[220px]`}>
        <div className="p-2 border-b">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-[11px] uppercase tracking-wider">{col.label}</h3>
            <div className="flex items-center gap-1">
              <Badge variant={isOverWip ? 'destructive' : 'outline'} className="text-[9px] h-4">
                {columnStories.length}{col.wipLimit ? `/${col.wipLimit}` : ''}
              </Badge>
            </div>
          </div>
          {isOverWip && <p className="text-[9px] text-destructive mt-0.5">WIP limit exceeded!</p>}
        </div>

        <Droppable droppableId={droppableId}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`p-1.5 space-y-1.5 min-h-[120px] transition-colors ${
                snapshot.isDraggingOver ? 'bg-primary/5' : ''
              }`}
            >
              {columnStories.map((story, idx) => renderStoryCard(story, idx))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Sprint Selector & Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Select value={sprintId || ''} onValueChange={setSelectedSprintId}>
            <SelectTrigger className="w-[180px] h-7 text-xs">
              <SelectValue placeholder="Select Sprint" />
            </SelectTrigger>
            <SelectContent>
              {sprints.map(s => (
                <SelectItem key={s.id} value={s.id}>
                  <span className="flex items-center gap-1">
                    {s.sprint_name}
                    <Badge variant={s.sprint_status === 'active' ? 'default' : 'secondary'} className="text-[9px] ml-1">
                      {s.sprint_status}
                    </Badge>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {currentSprint && (
            <span className="text-[10px] text-muted-foreground">
              {format(new Date(currentSprint.start_date), 'MMM d')} – {format(new Date(currentSprint.end_date), 'MMM d')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Filters */}
          <Select value={filterUser} onValueChange={setFilterUser}>
            <SelectTrigger className="w-[120px] h-7 text-[10px]">
              <Filter className="h-3 w-3 mr-1" /><SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {activeUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="w-[100px] h-7 text-[10px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          {/* View toggle */}
          <Button
            variant={viewMode === 'swimlane' ? 'default' : 'outline'}
            size="sm"
            className="h-7 text-[10px] px-2"
            onClick={() => setViewMode(viewMode === 'board' ? 'swimlane' : 'board')}
          >
            {viewMode === 'board' ? <Users className="h-3 w-3 mr-1" /> : <LayoutGrid className="h-3 w-3 mr-1" />}
            {viewMode === 'board' ? 'Swimlane' : 'Board'}
          </Button>

          {/* Sprint actions */}
          {currentSprint?.sprint_status === 'planned' && (
            <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => updateSprint.mutate({ id: currentSprint.id, sprint_status: 'active' as any })}>
              <Zap className="h-3 w-3 mr-1" />Start
            </Button>
          )}
          {currentSprint?.sprint_status === 'active' && (
            <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => updateSprint.mutate({ id: currentSprint.id, sprint_status: 'completed' as any })}>
              Complete
            </Button>
          )}

          <Dialog open={isStoryOpen} onOpenChange={setIsStoryOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-7 text-[10px]"><Plus className="h-3 w-3 mr-1" />Story</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Story</DialogTitle></DialogHeader>
              <div className="space-y-3">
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
              <Button size="sm" variant="outline" className="h-7 text-[10px]"><Plus className="h-3 w-3 mr-1" />Sprint</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Sprint</DialogTitle></DialogHeader>
              <div className="space-y-3">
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

      {/* Sprint KPIs */}
      {currentSprint && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <Card><CardContent className="p-2 flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            <div><p className="text-base font-bold">{storyStats.totalPoints}</p><p className="text-[9px] text-muted-foreground">Committed</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-2 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-500" />
            <div><p className="text-base font-bold text-green-600">{storyStats.completedPoints}</p><p className="text-[9px] text-muted-foreground">Velocity</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div><p className="text-base font-bold">{storyStats.total}</p><p className="text-[9px] text-muted-foreground">Stories</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-2 flex items-center gap-2">
            <Zap className="h-4 w-4 text-orange-500" />
            <div><p className="text-base font-bold">{storyStats.totalPoints > 0 ? Math.round((storyStats.completedPoints / storyStats.totalPoints) * 100) : 0}%</p><p className="text-[9px] text-muted-foreground">Progress</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-2 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <div><p className="text-base font-bold text-destructive">{filteredStories.filter(s => s.is_blocked).length}</p><p className="text-[9px] text-muted-foreground">Blocked</p></div>
          </CardContent></Card>
        </div>
      )}

      {/* Board */}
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
            /* Swimlane view */
            <div className="space-y-4">
              {swimlaneUsers.map(([userId, { name, stories: userStories }]) => (
                <div key={userId}>
                  <div className="flex items-center gap-2 mb-2">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-[8px]">{getInitials(name)}</AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold">{name}</span>
                    <Badge variant="outline" className="text-[9px]">{userStories.length} stories</Badge>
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
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground text-sm">
            {sprints.length === 0 ? 'No sprints yet. Create your first sprint to get started.' : 'Select a sprint to view the board.'}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EnterpriseSprintBoard;
