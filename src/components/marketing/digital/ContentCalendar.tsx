import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSocialPosts } from '@/hooks/useDigitalMarketing';
import { Calendar, ChevronLeft, ChevronRight, Plus, Clock, Edit, Trash2, Eye } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, isToday, parseISO } from 'date-fns';

const PLATFORM_COLORS: Record<string, string> = {
  linkedin: 'bg-blue-500',
  facebook: 'bg-blue-600',
  instagram: 'bg-pink-500',
  twitter: 'bg-sky-500',
  youtube: 'bg-red-500',
  google_ads: 'bg-yellow-500',
  meta_ads: 'bg-indigo-500',
};

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  scheduled: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  published: 'bg-green-500/10 text-green-600 border-green-500/20',
  failed: 'bg-red-500/10 text-red-600 border-red-500/20',
};

const ContentCalendar: React.FC = () => {
  const { posts, isLoading, createPost, updatePost, deletePost } = useSocialPosts();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showPostDetail, setShowPostDetail] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    platform: 'linkedin',
    scheduled_at: '',
    hashtags: '',
    cta_text: '',
  });

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const getPostsForDay = (day: Date) =>
    posts.filter(p => {
      const postDate = p.scheduled_at || p.created_at;
      return postDate && isSameDay(parseISO(postDate), day);
    });

  const handleCreatePost = async () => {
    if (!newPost.content) return;
    await createPost.mutateAsync({
      title: newPost.title || undefined,
      content: newPost.content,
      platform: newPost.platform,
      scheduled_at: newPost.scheduled_at || undefined,
      hashtags: newPost.hashtags ? newPost.hashtags.split(',').map(h => h.trim()) : [],
      cta_text: newPost.cta_text || undefined,
    });
    setShowCreateDialog(false);
    setNewPost({ title: '', content: '', platform: 'linkedin', scheduled_at: '', hashtags: '', cta_text: '' });
  };

  const handleDateClick = (day: Date) => {
    setSelectedDate(day);
    setNewPost(prev => ({
      ...prev,
      scheduled_at: format(day, "yyyy-MM-dd'T'HH:mm"),
    }));
    setShowCreateDialog(true);
  };

  // ── Stats
  const stats = useMemo(() => ({
    total: posts.length,
    drafts: posts.filter(p => p.status === 'draft').length,
    scheduled: posts.filter(p => p.status === 'scheduled').length,
    published: posts.filter(p => p.status === 'published').length,
  }), [posts]);

  // Fill in start-of-week padding
  const firstDayOfMonth = startOfMonth(currentMonth).getDay();

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Posts', value: stats.total, color: 'text-primary' },
          { label: 'Drafts', value: stats.drafts, color: 'text-muted-foreground' },
          { label: 'Scheduled', value: stats.scheduled, color: 'text-blue-500' },
          { label: 'Published', value: stats.published, color: 'text-green-500' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Calendar Header */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <CardTitle className="text-lg">{format(currentMonth, 'MMMM yyyy')}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex gap-2">
              <Button variant={viewMode === 'calendar' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('calendar')}>
                <Calendar className="w-4 h-4 mr-1" />Calendar
              </Button>
              <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('list')}>
                List
              </Button>
              <Button size="sm" onClick={() => { setNewPost(prev => ({ ...prev, scheduled_at: '' })); setShowCreateDialog(true); }}>
                <Plus className="w-4 h-4 mr-1" />New Post
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {viewMode === 'calendar' ? (
            <div>
              {/* Day Headers */}
              <div className="grid grid-cols-7 gap-px mb-1">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                  <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
                ))}
              </div>
              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-px">
                {/* Empty cells for padding */}
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`pad-${i}`} className="min-h-[80px] bg-muted/20 rounded" />
                ))}
                {days.map(day => {
                  const dayPosts = getPostsForDay(day);
                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => handleDateClick(day)}
                      className={`min-h-[80px] p-1 rounded border cursor-pointer transition-colors hover:bg-accent/50 ${
                        isToday(day) ? 'border-primary bg-primary/5' : 'border-border/50'
                      }`}
                    >
                      <p className={`text-xs font-medium mb-1 ${isToday(day) ? 'text-primary' : ''}`}>
                        {format(day, 'd')}
                      </p>
                      <div className="space-y-0.5">
                        {dayPosts.slice(0, 3).map(post => (
                          <div
                            key={post.id}
                            onClick={e => { e.stopPropagation(); setShowPostDetail(post); }}
                            className={`text-[10px] px-1 py-0.5 rounded truncate text-white cursor-pointer ${PLATFORM_COLORS[post.platform] || 'bg-muted'}`}
                            title={post.title || post.content?.substring(0, 50)}
                          >
                            {post.title || post.content?.substring(0, 20)}
                          </div>
                        ))}
                        {dayPosts.length > 3 && (
                          <p className="text-[10px] text-muted-foreground">+{dayPosts.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* List View */
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {posts.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No posts yet. Create your first post!</p>
              ) : posts.map(post => (
                <div key={post.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/30 transition-colors">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-2 h-2 rounded-full ${PLATFORM_COLORS[post.platform] || 'bg-muted'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{post.title || post.content?.substring(0, 60)}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[10px]">{post.platform}</Badge>
                        <Badge className={`text-[10px] ${STATUS_COLORS[post.status] || ''}`}>{post.status}</Badge>
                        {post.scheduled_at && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />{format(parseISO(post.scheduled_at), 'MMM d, h:mm a')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowPostDetail(post)}>
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deletePost.mutate(post.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Post Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Post</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Title (optional)</Label>
              <Input value={newPost.title} onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))} placeholder="Post title" />
            </div>
            <div>
              <Label className="text-xs">Content *</Label>
              <Textarea value={newPost.content} onChange={e => setNewPost(p => ({ ...p, content: e.target.value }))} placeholder="Write your post content..." rows={4} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Platform</Label>
                <Select value={newPost.platform} onValueChange={v => setNewPost(p => ({ ...p, platform: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="twitter">X (Twitter)</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Schedule</Label>
                <Input type="datetime-local" value={newPost.scheduled_at} onChange={e => setNewPost(p => ({ ...p, scheduled_at: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Hashtags (comma separated)</Label>
              <Input value={newPost.hashtags} onChange={e => setNewPost(p => ({ ...p, hashtags: e.target.value }))} placeholder="marketing, digital, growth" />
            </div>
            <div>
              <Label className="text-xs">CTA Text</Label>
              <Input value={newPost.cta_text} onChange={e => setNewPost(p => ({ ...p, cta_text: e.target.value }))} placeholder="Learn more, Contact us..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button onClick={handleCreatePost} disabled={!newPost.content || createPost.isPending}>
              {newPost.scheduled_at ? 'Schedule Post' : 'Save as Draft'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Post Detail Dialog */}
      <Dialog open={!!showPostDetail} onOpenChange={() => setShowPostDetail(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{showPostDetail?.title || 'Post Details'}</DialogTitle>
          </DialogHeader>
          {showPostDetail && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Badge variant="outline">{showPostDetail.platform}</Badge>
                <Badge className={STATUS_COLORS[showPostDetail.status] || ''}>{showPostDetail.status}</Badge>
                {showPostDetail.ai_generated && <Badge className="bg-purple-500/10 text-purple-600">AI Generated</Badge>}
              </div>
              <div className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap">{showPostDetail.content}</div>
              {showPostDetail.hashtags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {showPostDetail.hashtags.map((h: string, i: number) => (
                    <Badge key={i} variant="secondary" className="text-xs">#{h.replace('#', '')}</Badge>
                  ))}
                </div>
              )}
              {showPostDetail.scheduled_at && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Clock className="w-4 h-4" />Scheduled: {format(parseISO(showPostDetail.scheduled_at), 'PPp')}
                </p>
              )}
              {showPostDetail.cta_text && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-2 text-sm">CTA: {showPostDetail.cta_text}</div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ContentCalendar;
