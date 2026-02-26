import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSprints, SprintStatus } from '@/hooks/useSprints';
import { useStories, StoryStatus } from '@/hooks/useStories';
import { useUsers } from '@/hooks/useUsers';
import { Plus, Target, Clock, TrendingUp, Zap } from 'lucide-react';
import { format } from 'date-fns';

interface SprintBoardProps {
  projectId: string;
}

const statusColumns: { key: StoryStatus; label: string; color: string }[] = [
  { key: 'todo', label: 'To Do', color: 'bg-muted' },
  { key: 'in_progress', label: 'In Progress', color: 'bg-primary/10' },
  { key: 'review', label: 'Review', color: 'bg-warning/10' },
  { key: 'done', label: 'Done', color: 'bg-success/10' },
];

const SprintBoard: React.FC<SprintBoardProps> = ({ projectId }) => {
  const { sprints, activeSprint, createSprint, updateSprint } = useSprints(projectId);
  const [selectedSprintId, setSelectedSprintId] = useState<string | undefined>(undefined);
  const sprintId = selectedSprintId || activeSprint?.id;
  const { stories, createStory, updateStory, storyStats } = useStories({ projectId, sprintId });
  const { activeUsers } = useUsers();
  const [isSprintOpen, setIsSprintOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [newSprint, setNewSprint] = useState({ sprint_name: '', start_date: '', end_date: '', sprint_goal: '' });
  const [newStory, setNewStory] = useState({ title: '', description: '', story_points: 0, priority: 'medium', owner_id: '' });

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

  const currentSprint = sprints.find(s => s.id === sprintId);
  const velocity = storyStats.completedPoints;

  return (
    <div className="space-y-4">
      {/* Sprint Selector & Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Select value={sprintId || ''} onValueChange={setSelectedSprintId}>
            <SelectTrigger className="w-[200px] h-8 text-xs">
              <SelectValue placeholder="Select Sprint" />
            </SelectTrigger>
            <SelectContent>
              {sprints.map(s => (
                <SelectItem key={s.id} value={s.id}>
                  <span className="flex items-center gap-1.5">
                    {s.sprint_name}
                    <Badge variant={s.sprint_status === 'active' ? 'default' : 'secondary'} className="text-[10px] ml-1">
                      {s.sprint_status}
                    </Badge>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {currentSprint && (
            <span className="text-xs text-muted-foreground">
              {format(new Date(currentSprint.start_date), 'MMM d')} – {format(new Date(currentSprint.end_date), 'MMM d, yyyy')}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          {currentSprint && currentSprint.sprint_status === 'planned' && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => updateSprint.mutate({ id: currentSprint.id, sprint_status: 'active' as any })}>
              <Zap className="h-3 w-3 mr-1" />Start Sprint
            </Button>
          )}
          {currentSprint && currentSprint.sprint_status === 'active' && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => updateSprint.mutate({ id: currentSprint.id, sprint_status: 'completed' as any })}>
              Complete Sprint
            </Button>
          )}
          <Dialog open={isStoryOpen} onOpenChange={setIsStoryOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-7 text-xs"><Plus className="h-3 w-3 mr-1" />Add Story</Button>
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
              <Button size="sm" variant="outline" className="h-7 text-xs"><Plus className="h-3 w-3 mr-1" />New Sprint</Button>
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card><CardContent className="p-3 flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            <div><p className="text-lg font-bold">{storyStats.totalPoints}</p><p className="text-[10px] text-muted-foreground">Total Points</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-500" />
            <div><p className="text-lg font-bold text-green-600">{velocity}</p><p className="text-[10px] text-muted-foreground">Velocity</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div><p className="text-lg font-bold">{storyStats.total}</p><p className="text-[10px] text-muted-foreground">Stories</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-orange-500" />
            <div><p className="text-lg font-bold">{storyStats.totalPoints > 0 ? Math.round((storyStats.completedPoints / storyStats.totalPoints) * 100) : 0}%</p><p className="text-[10px] text-muted-foreground">Progress</p></div>
          </CardContent></Card>
        </div>
      )}

      {/* Kanban Board */}
      {sprintId ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {statusColumns.map(col => {
            const colStories = stories.filter(s => s.status === col.key);
            return (
              <div key={col.key} className={`rounded-lg p-3 ${col.color} min-h-[200px]`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider">{col.label}</h3>
                  <Badge variant="secondary" className="text-[10px]">{colStories.length}</Badge>
                </div>
                <div className="space-y-2">
                  {colStories.map(story => (
                    <Card key={story.id} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-3">
                        <p className="text-sm font-medium">{story.title}</p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-1.5">
                            {story.story_points > 0 && (
                              <Badge variant="outline" className="text-[10px]">{story.story_points} pts</Badge>
                            )}
                            <Badge variant={story.priority === 'urgent' ? 'destructive' : story.priority === 'high' ? 'default' : 'secondary'} className="text-[10px]">
                              {story.priority}
                            </Badge>
                          </div>
                          {story.owner && (
                            <span className="text-[10px] text-muted-foreground">{story.owner.full_name}</span>
                          )}
                        </div>
                        {/* Status change buttons */}
                        <div className="flex gap-1 mt-2">
                          {col.key !== 'todo' && (
                            <Button size="sm" variant="ghost" className="h-5 text-[10px] px-1.5"
                              onClick={() => {
                                const prev = statusColumns[statusColumns.findIndex(c => c.key === col.key) - 1];
                                if (prev) updateStory.mutate({ id: story.id, status: prev.key as any });
                              }}>← Back</Button>
                          )}
                          {col.key !== 'done' && (
                            <Button size="sm" variant="ghost" className="h-5 text-[10px] px-1.5"
                              onClick={() => {
                                const next = statusColumns[statusColumns.findIndex(c => c.key === col.key) + 1];
                                if (next) updateStory.mutate({ id: story.id, status: next.key as any });
                              }}>Next →</Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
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

export default SprintBoard;
