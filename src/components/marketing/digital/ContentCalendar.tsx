import React, { useState, useMemo, useCallback } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import { format, parse, startOfWeek, getDay, parseISO, set as setDate } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSocialPosts, useDMCampaigns } from '@/hooks/useDigitalMarketing';
import { toast } from 'sonner';
import {
  Calendar, Plus, Clock, Trash2, Edit, Eye, Send,
  Facebook, Instagram, Linkedin, Twitter, Youtube,
  Filter, X, FileText, CheckCircle, XCircle, LayoutGrid
} from 'lucide-react';

// ── Localizer ─────────────────────────────────────────────────────
const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });
const DnDCalendar = withDragAndDrop(BigCalendar);

// ── Constants ─────────────────────────────────────────────────────
const PLATFORMS = [
  { value: 'facebook', label: 'Facebook', icon: Facebook, color: '#1877F2' },
  { value: 'instagram', label: 'Instagram', icon: Instagram, color: '#E4405F' },
  { value: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: '#0A66C2' },
  { value: 'twitter', label: 'X (Twitter)', icon: Twitter, color: '#1DA1F2' },
  { value: 'youtube', label: 'YouTube', icon: Youtube, color: '#FF0000' },
];

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string; icon: React.ReactNode; label: string }> = {
  draft: { bg: 'bg-muted/60', text: 'text-muted-foreground', border: 'border-muted', icon: <FileText className="w-3 h-3" />, label: 'Draft' },
  scheduled: { bg: 'bg-blue-500/15', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-400/30', icon: <Clock className="w-3 h-3" />, label: 'Scheduled' },
  published: { bg: 'bg-green-500/15', text: 'text-green-700 dark:text-green-300', border: 'border-green-400/30', icon: <CheckCircle className="w-3 h-3" />, label: 'Published' },
  failed: { bg: 'bg-destructive/15', text: 'text-destructive', border: 'border-destructive/30', icon: <XCircle className="w-3 h-3" />, label: 'Failed' },
};

const platformColor = (p: string) => PLATFORMS.find(pl => pl.value === p)?.color || 'hsl(var(--muted-foreground))';
const PlatformIcon = ({ platform, className = 'w-3.5 h-3.5' }: { platform: string; className?: string }) => {
  const P = PLATFORMS.find(p => p.value === platform)?.icon;
  return P ? <P className={className} /> : <FileText className={className} />;
};

// ── Types ─────────────────────────────────────────────────────────
interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: any;
}

const emptyPost = { title: '', content: '', platform: 'linkedin', scheduled_at: '', hashtags: '', cta_text: '', campaign_id: '' };

// ── Component ─────────────────────────────────────────────────────
const ContentCalendar: React.FC = () => {
  const { posts, isLoading, createPost, updatePost, deletePost } = useSocialPosts();
  const { campaigns } = useDMCampaigns();

  // Filters
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCampaign, setFilterCampaign] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Dialogs
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [detailPost, setDetailPost] = useState<any>(null);
  const [formData, setFormData] = useState(emptyPost);

  // Calendar
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentView, setCurrentView] = useState<string>(Views.MONTH);

  // ── Filtered posts ──────────────────────────────────────────────
  const filteredPosts = useMemo(() => {
    return posts.filter((p: any) => {
      if (filterPlatform !== 'all' && p.platform !== filterPlatform) return false;
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;
      if (filterCampaign !== 'all' && p.campaign_id !== filterCampaign) return false;
      return true;
    });
  }, [posts, filterPlatform, filterStatus, filterCampaign]);

  // ── Map posts to calendar events ───────────────────────────────
  const events: CalendarEvent[] = useMemo(() => {
    return filteredPosts.map((p: any) => {
      const dateStr = p.scheduled_at || p.created_at;
      const start = dateStr ? parseISO(dateStr) : new Date();
      const end = new Date(start.getTime() + 30 * 60 * 1000);
      return {
        id: p.id,
        title: p.title || p.content?.substring(0, 40) || 'Untitled',
        start,
        end,
        resource: p,
      };
    });
  }, [filteredPosts]);

  // ── Stats ───────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    total: posts.length,
    drafts: posts.filter((p: any) => p.status === 'draft').length,
    scheduled: posts.filter((p: any) => p.status === 'scheduled').length,
    published: posts.filter((p: any) => p.status === 'published').length,
  }), [posts]);

  // ── Drag & Drop Handler ────────────────────────────────────────
  const handleEventDrop = useCallback(({ event, start }: { event: any; start: any }) => {
    const post = event.resource;
    if (post.status === 'published') {
      toast.error("Can't reschedule a published post");
      return;
    }
    const newDate = start instanceof Date ? start : new Date(start);
    const iso = newDate.toISOString();
    updatePost.mutate(
      { id: post.id, scheduled_at: iso, status: 'scheduled' },
      { onSuccess: () => toast.success(`Post rescheduled to ${format(newDate, 'PPp')}`) }
    );
  }, [updatePost]);

  const handleEventResize = useCallback(({ event, start }: { event: any; start: any }) => {
    handleEventDrop({ event, start });
  }, [handleEventDrop]);

  // ── Slot select (click empty cell) ─────────────────────────────
  const handleSelectSlot = useCallback(({ start }: { start: Date }) => {
    setFormData({
      ...emptyPost,
      scheduled_at: format(start, "yyyy-MM-dd'T'HH:mm"),
    });
    setEditingPost(null);
    setShowCreateDialog(true);
  }, []);

  // ── Event click ────────────────────────────────────────────────
  const handleSelectEvent = useCallback((event: CalendarEvent) => {
    setDetailPost(event.resource);
  }, []);

  // ── Create / Update ────────────────────────────────────────────
  const handleSavePost = async () => {
    if (!formData.content.trim()) {
      toast.error('Content is required');
      return;
    }
    const payload: any = {
      title: formData.title || undefined,
      content: formData.content,
      platform: formData.platform,
      scheduled_at: formData.scheduled_at || undefined,
      hashtags: formData.hashtags ? formData.hashtags.split(',').map(h => h.trim()).filter(Boolean) : [],
      cta_text: formData.cta_text || undefined,
      campaign_id: formData.campaign_id || undefined,
    };

    if (editingPost) {
      updatePost.mutate({ id: editingPost.id, ...payload }, {
        onSuccess: () => { setShowCreateDialog(false); setEditingPost(null); }
      });
    } else {
      createPost.mutate(payload, {
        onSuccess: () => { setShowCreateDialog(false); setFormData(emptyPost); }
      });
    }
  };

  const openEditDialog = (post: any) => {
    setEditingPost(post);
    setFormData({
      title: post.title || '',
      content: post.content || '',
      platform: post.platform || 'linkedin',
      scheduled_at: post.scheduled_at ? format(parseISO(post.scheduled_at), "yyyy-MM-dd'T'HH:mm") : '',
      hashtags: post.hashtags?.join(', ') || '',
      cta_text: post.cta_text || '',
      campaign_id: post.campaign_id || '',
    });
    setDetailPost(null);
    setShowCreateDialog(true);
  };

  // ── Custom event renderer ──────────────────────────────────────
  const EventComponent = ({ event }: { event: CalendarEvent }) => {
    const post = event.resource;
    const sc = STATUS_CONFIG[post.status] || STATUS_CONFIG.draft;
    return (
      <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium truncate ${sc.bg} ${sc.text} border ${sc.border}`}>
        <PlatformIcon platform={post.platform} className="w-3 h-3 shrink-0" />
        <span className="truncate">{event.title}</span>
      </div>
    );
  };

  // ── Custom event style ─────────────────────────────────────────
  const eventPropGetter = (event: CalendarEvent) => {
    const post = event.resource;
    const color = platformColor(post.platform);
    return {
      style: {
        backgroundColor: 'transparent',
        borderLeft: `3px solid ${color}`,
        borderRadius: '4px',
        padding: 0,
        fontSize: '11px',
      },
    };
  };

  const activeFilterCount = [filterPlatform, filterStatus, filterCampaign].filter(f => f !== 'all').length;

  return (
    <div className="space-y-4">
      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Posts', value: stats.total, icon: <LayoutGrid className="w-4 h-4" />, color: 'text-primary' },
          { label: 'Drafts', value: stats.drafts, icon: <FileText className="w-4 h-4" />, color: 'text-muted-foreground' },
          { label: 'Scheduled', value: stats.scheduled, icon: <Clock className="w-4 h-4" />, color: 'text-blue-500' },
          { label: 'Published', value: stats.published, icon: <CheckCircle className="w-4 h-4" />, color: 'text-green-500' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-3 flex items-center gap-3">
              <div className={`${s.color}`}>{s.icon}</div>
              <div>
                <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                variant={showFilters ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="gap-1.5"
              >
                <Filter className="w-4 h-4" />
                Filters
                {activeFilterCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]">
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setFilterPlatform('all'); setFilterStatus('all'); setFilterCampaign('all'); }}
                  className="gap-1 text-xs text-muted-foreground"
                >
                  <X className="w-3 h-3" /> Clear
                </Button>
              )}
            </div>
            <Button size="sm" onClick={() => { setFormData(emptyPost); setEditingPost(null); setShowCreateDialog(true); }} className="gap-1.5">
              <Plus className="w-4 h-4" /> Create Post
            </Button>
          </div>

          {/* Filter Bar */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t">
              <div>
                <Label className="text-xs mb-1 block">Platform</Label>
                <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Platforms</SelectItem>
                    {PLATFORMS.map(p => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1 block">Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1 block">Campaign</Label>
                <Select value={filterCampaign} onValueChange={setFilterCampaign}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Campaigns</SelectItem>
                    {campaigns.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>{c.campaign_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Calendar */}
      <Card>
        <CardContent className="p-2 md:p-4">
          <div className="calendar-container" style={{ height: 620 }}>
            <DnDCalendar
              localizer={localizer}
              events={events}
              date={currentDate}
              view={currentView as any}
              onNavigate={(date: Date) => setCurrentDate(date)}
              onView={(view: string) => setCurrentView(view)}
              views={[Views.MONTH, Views.WEEK, Views.DAY]}
              selectable
              resizable
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
              onEventDrop={handleEventDrop as any}
              onEventResize={handleEventResize as any}
              components={{ event: EventComponent as any }}
              eventPropGetter={eventPropGetter as any}
              popup
              step={30}
              timeslots={2}
              style={{ height: '100%' }}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Upcoming & Drafts Sidebar ──────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Clock className="w-4 h-4 text-blue-500" /> Upcoming Scheduled</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[250px] overflow-y-auto">
            {posts
              .filter((p: any) => p.status === 'scheduled' && p.scheduled_at)
              .sort((a: any, b: any) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
              .slice(0, 8)
              .map((p: any) => (
                <div key={p.id} className="flex items-center gap-2 p-2 rounded-lg border hover:bg-accent/30 cursor-pointer transition-colors" onClick={() => setDetailPost(p)}>
                  <PlatformIcon platform={p.platform} className="w-4 h-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{p.title || p.content?.substring(0, 40)}</p>
                    <p className="text-[10px] text-muted-foreground">{format(parseISO(p.scheduled_at), 'MMM d, h:mm a')}</p>
                  </div>
                </div>
              ))}
            {posts.filter((p: any) => p.status === 'scheduled').length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">No upcoming posts</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><FileText className="w-4 h-4 text-muted-foreground" /> Drafts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[250px] overflow-y-auto">
            {posts
              .filter((p: any) => p.status === 'draft')
              .slice(0, 8)
              .map((p: any) => (
                <div key={p.id} className="flex items-center justify-between gap-2 p-2 rounded-lg border hover:bg-accent/30 transition-colors">
                  <div className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer" onClick={() => setDetailPost(p)}>
                    <PlatformIcon platform={p.platform} className="w-4 h-4 shrink-0" />
                    <p className="text-xs font-medium truncate">{p.title || p.content?.substring(0, 40)}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 shrink-0" onClick={() => openEditDialog(p)}>
                    <Edit className="w-3 h-3" /> Edit
                  </Button>
                </div>
              ))}
            {posts.filter((p: any) => p.status === 'draft').length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">No drafts</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Create / Edit Dialog ───────────────────────────────── */}
      <Dialog open={showCreateDialog} onOpenChange={(open) => { if (!open) { setShowCreateDialog(false); setEditingPost(null); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingPost ? <><Edit className="w-5 h-5" /> Edit Post</> : <><Plus className="w-5 h-5" /> Create Post</>}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Title (optional)</Label>
              <Input value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} placeholder="Post title" />
            </div>
            <div>
              <Label className="text-xs">Content *</Label>
              <Textarea
                value={formData.content}
                onChange={e => setFormData(p => ({ ...p, content: e.target.value }))}
                placeholder="Write your post content..."
                rows={5}
                className="resize-none"
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                {formData.content.length} chars
                {formData.platform === 'twitter' && formData.content.length > 280 && (
                  <span className="text-destructive ml-1">— exceeds 280 limit</span>
                )}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Platform</Label>
                <Select value={formData.platform} onValueChange={v => setFormData(p => ({ ...p, platform: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map(p => (
                      <SelectItem key={p.value} value={p.value}>
                        <span className="flex items-center gap-2"><p.icon className="w-4 h-4" /> {p.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Schedule</Label>
                <Input type="datetime-local" value={formData.scheduled_at} onChange={e => setFormData(p => ({ ...p, scheduled_at: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Campaign (optional)</Label>
              <Select value={formData.campaign_id || 'none'} onValueChange={v => setFormData(p => ({ ...p, campaign_id: v === 'none' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Select campaign" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Campaign</SelectItem>
                  {campaigns.map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.campaign_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Hashtags (comma separated)</Label>
              <Input value={formData.hashtags} onChange={e => setFormData(p => ({ ...p, hashtags: e.target.value }))} placeholder="marketing, growth, AI" />
            </div>
            <div>
              <Label className="text-xs">CTA Text</Label>
              <Input value={formData.cta_text} onChange={e => setFormData(p => ({ ...p, cta_text: e.target.value }))} placeholder="Learn more →" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowCreateDialog(false); setEditingPost(null); }}>Cancel</Button>
            <Button onClick={handleSavePost} disabled={!formData.content.trim() || createPost.isPending || updatePost.isPending}>
              {editingPost
                ? 'Update Post'
                : formData.scheduled_at
                  ? <><Clock className="w-4 h-4 mr-1" /> Schedule Post</>
                  : <><FileText className="w-4 h-4 mr-1" /> Save Draft</>
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Detail Dialog ──────────────────────────────────────── */}
      <Dialog open={!!detailPost} onOpenChange={() => setDetailPost(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{detailPost?.title || 'Post Details'}</DialogTitle>
          </DialogHeader>
          {detailPost && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="gap-1">
                  <PlatformIcon platform={detailPost.platform} className="w-3 h-3" />
                  {PLATFORMS.find(p => p.value === detailPost.platform)?.label || detailPost.platform}
                </Badge>
                {(() => {
                  const sc = STATUS_CONFIG[detailPost.status] || STATUS_CONFIG.draft;
                  return <Badge className={`gap-1 ${sc.bg} ${sc.text} border ${sc.border}`}>{sc.icon} {sc.label}</Badge>;
                })()}
                {detailPost.ai_generated && <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">AI Generated</Badge>}
              </div>

              <div className="bg-muted/40 rounded-lg p-4 text-sm whitespace-pre-wrap leading-relaxed">{detailPost.content}</div>

              {detailPost.hashtags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {detailPost.hashtags.map((h: string, i: number) => (
                    <Badge key={i} variant="secondary" className="text-[10px]">#{h.replace('#', '')}</Badge>
                  ))}
                </div>
              )}

              {detailPost.scheduled_at && (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> Scheduled: {format(parseISO(detailPost.scheduled_at), 'PPp')}
                </p>
              )}

              {detailPost.cta_text && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 text-sm flex items-center gap-2">
                  <Send className="w-4 h-4 text-primary" /> CTA: {detailPost.cta_text}
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t">
                <Button size="sm" className="gap-1.5" onClick={() => openEditDialog(detailPost)}>
                  <Edit className="w-4 h-4" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="gap-1.5"
                  onClick={() => { deletePost.mutate(detailPost.id); setDetailPost(null); }}
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ContentCalendar;
