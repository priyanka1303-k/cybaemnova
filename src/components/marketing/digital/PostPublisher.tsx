import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSocialPosts, useSocialAccounts } from '@/hooks/useDigitalMarketing';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Send, Clock, FileText, Image, Video, CheckCircle, XCircle, Loader2, Facebook, Instagram, Linkedin, Twitter, Youtube, Trash2 } from 'lucide-react';

const platformIcons: Record<string, React.ReactNode> = {
  facebook: <Facebook className="w-4 h-4" />,
  instagram: <Instagram className="w-4 h-4" />,
  linkedin: <Linkedin className="w-4 h-4" />,
  twitter: <Twitter className="w-4 h-4" />,
  youtube: <Youtube className="w-4 h-4" />,
};

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  scheduled: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  published: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const statusIcons: Record<string, React.ReactNode> = {
  draft: <FileText className="w-3 h-3" />,
  scheduled: <Clock className="w-3 h-3" />,
  published: <CheckCircle className="w-3 h-3" />,
  failed: <XCircle className="w-3 h-3" />,
};

const PostPublisher: React.FC = () => {
  const { posts, isLoading, createPost, updatePost, deletePost } = useSocialPosts();
  const { accounts } = useSocialAccounts();
  const [content, setContent] = useState('');
  const [platform, setPlatform] = useState('linkedin');
  const [scheduledAt, setScheduledAt] = useState('');
  const [mediaType, setMediaType] = useState('text');
  const [publishing, setPublishing] = useState<string | null>(null);

  const handleCreateDraft = () => {
    if (!content.trim()) return;
    createPost.mutate(
      { content, platform, media_type: mediaType, scheduled_at: scheduledAt || undefined },
      {
        onSuccess: () => {
          setContent('');
          setScheduledAt('');
        },
      }
    );
  };

  const handlePublish = async (postId: string, postPlatform: string, postContent: string) => {
    // ── Check account validity before publishing ──
    const account = accounts.find((a: any) => a.platform === postPlatform);
    if (account && !account.can_post) {
      toast.error(`Posting permission not available for this ${postPlatform} account. Test the connection first.`);
      return;
    }
    if (account && (account.connection_status !== 'connected' || account.requires_reconnect)) {
      toast.error(`${postPlatform} account is not connected. Please reconnect or test the account first.`);
      return;
    }

    setPublishing(postId);
    try {
      const { data, error } = await supabase.functions.invoke('social-post-publisher', {
        body: {
          action: 'publish',
          post_id: postId,
          platform: postPlatform,
          content: postContent,
          account_id: account?.id,
        },
      });
      if (error) throw error;
      if (data?.success) {
        toast.success(`Published to ${postPlatform}!`);
      } else {
        toast.error(data?.error || 'Publishing failed');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish');
    } finally {
      setPublishing(null);
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="compose" className="space-y-4">
        <TabsList>
          <TabsTrigger value="compose" className="gap-1.5"><Send className="w-4 h-4" /> Compose</TabsTrigger>
          <TabsTrigger value="posts" className="gap-1.5"><FileText className="w-4 h-4" /> All Posts ({posts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="compose">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" /> Create & Publish Post
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Platform</Label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="twitter">X (Twitter)</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Media Type</Label>
                  <Select value={mediaType} onValueChange={setMediaType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text"><span className="flex items-center gap-2"><FileText className="w-4 h-4" /> Text</span></SelectItem>
                      <SelectItem value="image"><span className="flex items-center gap-2"><Image className="w-4 h-4" /> Image</span></SelectItem>
                      <SelectItem value="video"><span className="flex items-center gap-2"><Video className="w-4 h-4" /> Video</span></SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Schedule (optional)</Label>
                  <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Content</Label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your post content here..."
                  rows={5}
                  className="resize-none"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-muted-foreground">
                    {content.length} characters
                    {platform === 'twitter' && content.length > 280 && <span className="text-destructive ml-1">(exceeds 280 limit)</span>}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleCreateDraft} disabled={!content.trim() || createPost.isPending}>
                  {scheduledAt ? (
                    <><Clock className="w-4 h-4 mr-2" /> Schedule Post</>
                  ) : (
                    <><FileText className="w-4 h-4 mr-2" /> Save Draft</>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="posts">
          {isLoading ? (
            <div className="py-8 text-center text-muted-foreground">Loading posts...</div>
          ) : posts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No posts yet. Create your first post above!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {posts.map((post: any) => (
                <Card key={post.id}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          {platformIcons[post.platform] || <FileText className="w-4 h-4" />}
                          <span className="font-medium text-sm capitalize">{post.platform}</span>
                          <Badge className={`text-xs ${statusColors[post.status] || ''}`}>
                            {statusIcons[post.status]} {post.status}
                          </Badge>
                          {post.scheduled_at && (
                            <span className="text-xs text-muted-foreground">
                              <Clock className="w-3 h-3 inline mr-1" />
                              {new Date(post.scheduled_at).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-foreground line-clamp-3">{post.content}</p>
                        {post.hashtags?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {post.hashtags.map((tag: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs">#{tag}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {(post.status === 'draft' || post.status === 'scheduled') && (
                          <Button
                            size="sm"
                            onClick={() => handlePublish(post.id, post.platform, post.content)}
                            disabled={publishing === post.id}
                          >
                            {publishing === post.id ? (
                              <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Publishing...</>
                            ) : (
                              <><Send className="w-4 h-4 mr-1" /> Publish</>
                            )}
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => deletePost.mutate(post.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PostPublisher;
