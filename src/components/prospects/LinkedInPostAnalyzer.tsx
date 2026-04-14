import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLinkedInPostAnalysis, LinkedInPostAnalysis, SearchQuery } from '@/hooks/useLinkedInPostAnalysis';
import { useToast } from '@/hooks/use-toast';
import {
  Linkedin, Search, Zap, Copy, Check, ExternalLink, MessageSquare,
  Send, Target, Loader2, TrendingUp, AlertCircle, Eye, ChevronDown, ChevronUp,
} from 'lucide-react';

const scoreBadgeVariant = (score: number) => {
  if (score >= 8) return 'default';
  if (score >= 5) return 'secondary';
  return 'outline';
};

const urgencyColor = (urgency: string) => {
  if (urgency === 'High') return 'text-red-600 bg-red-50 border-red-200';
  if (urgency === 'Medium') return 'text-amber-600 bg-amber-50 border-amber-200';
  return 'text-muted-foreground bg-muted/50 border-border';
};

const AnalysisCard: React.FC<{ analysis: LinkedInPostAnalysis; onStatusChange: (id: string, status: string) => void }> = ({
  analysis,
  onStatusChange,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <Card className={`transition-all ${analysis.is_lead ? 'border-primary/30 bg-primary/5' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-medium text-sm">{analysis.author_name || 'Unknown Author'}</span>
              {analysis.is_lead && (
                <Badge variant={scoreBadgeVariant(analysis.lead_score)} className="text-xs">
                  <Target className="w-3 h-3 mr-1" />
                  Score: {analysis.lead_score}/10
                </Badge>
              )}
              <Badge variant="outline" className={`text-xs ${urgencyColor(analysis.urgency)}`}>
                {analysis.urgency}
              </Badge>
              {analysis.requirement_type && (
                <Badge variant="secondary" className="text-xs">{analysis.requirement_type}</Badge>
              )}
            </div>
            {analysis.author_headline && (
              <p className="text-xs text-muted-foreground mb-2">{analysis.author_headline}</p>
            )}
            <p className="text-sm text-foreground line-clamp-2">{analysis.post_content}</p>
            {analysis.intent_summary && (
              <p className="text-xs text-primary mt-1 font-medium">
                <Zap className="w-3 h-3 inline mr-1" />
                {analysis.intent_summary}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <Badge variant={analysis.is_lead ? 'default' : 'outline'} className="text-xs">
              {analysis.is_lead ? '🎯 Lead' : 'No Intent'}
            </Badge>
            <Badge variant="outline" className="text-xs capitalize">{analysis.status}</Badge>
          </div>
        </div>

        {/* Expandable section */}
        <div className="mt-3 flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)} className="text-xs p-0 h-6">
            {expanded ? <ChevronUp className="w-3 h-3 mr-1" /> : <ChevronDown className="w-3 h-3 mr-1" />}
            {expanded ? 'Less' : 'View AI Responses'}
          </Button>
          {analysis.post_url && (
            <a href={analysis.post_url} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="sm" className="text-xs p-0 h-6">
                <ExternalLink className="w-3 h-3 mr-1" /> Open Post
              </Button>
            </a>
          )}
          {analysis.status === 'new' && analysis.is_lead && (
            <>
              <Button variant="ghost" size="sm" onClick={() => onStatusChange(analysis.id, 'actioned')} className="text-xs h-6 text-primary">
                <Check className="w-3 h-3 mr-1" /> Mark Actioned
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onStatusChange(analysis.id, 'ignored')} className="text-xs h-6 text-muted-foreground">
                Ignore
              </Button>
            </>
          )}
        </div>

        {expanded && (
          <div className="mt-3 space-y-3 border-t pt-3">
            {analysis.suggested_action && (
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium">Suggested Action:</span>
                <Badge variant="outline">{analysis.suggested_action}</Badge>
              </div>
            )}

            {analysis.ai_comment && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" /> AI Comment
                  </Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => copyToClipboard(analysis.ai_comment!, 'comment')}
                  >
                    {copiedField === 'comment' ? <Check className="w-3 h-3 mr-1 text-green-500" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copiedField === 'comment' ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
                <div className="bg-muted/50 rounded-md p-2.5 text-xs border">{analysis.ai_comment}</div>
              </div>
            )}

            {analysis.ai_dm_message && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs flex items-center gap-1">
                    <Send className="w-3 h-3" /> AI DM Message
                  </Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => copyToClipboard(analysis.ai_dm_message!, 'dm')}
                  >
                    {copiedField === 'dm' ? <Check className="w-3 h-3 mr-1 text-green-500" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copiedField === 'dm' ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
                <div className="bg-muted/50 rounded-md p-2.5 text-xs border whitespace-pre-wrap">{analysis.ai_dm_message}</div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const LinkedInPostAnalyzer: React.FC = () => {
  const { analyses, isLoading, analyzePost, generateQueries, updateStatus } = useLinkedInPostAnalysis();
  const { toast } = useToast();

  const [showAnalyzeDialog, setShowAnalyzeDialog] = useState(false);
  const [postContent, setPostContent] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorHeadline, setAuthorHeadline] = useState('');
  const [postUrl, setPostUrl] = useState('');

  const [showQueriesDialog, setShowQueriesDialog] = useState(false);
  const [queries, setQueries] = useState<SearchQuery[]>([]);
  const [copiedQuery, setCopiedQuery] = useState<number | null>(null);

  const [activeTab, setActiveTab] = useState('all');

  const handleAnalyze = async () => {
    if (!postContent.trim()) {
      toast({ title: 'Post content is required', variant: 'destructive' });
      return;
    }
    await analyzePost.mutateAsync({
      post_content: postContent,
      author_name: authorName || undefined,
      author_headline: authorHeadline || undefined,
      post_url: postUrl || undefined,
    });
    setShowAnalyzeDialog(false);
    setPostContent('');
    setAuthorName('');
    setAuthorHeadline('');
    setPostUrl('');
  };

  const handleGenerateQueries = async () => {
    setShowQueriesDialog(true);
    const result = await generateQueries.mutateAsync();
    setQueries(result || []);
  };

  const copyQuery = (q: string, idx: number) => {
    navigator.clipboard.writeText(q);
    setCopiedQuery(idx);
    setTimeout(() => setCopiedQuery(null), 2000);
  };

  const filteredAnalyses = analyses.filter((a) => {
    if (activeTab === 'leads') return a.is_lead;
    if (activeTab === 'high') return a.lead_score >= 8;
    if (activeTab === 'actioned') return a.status === 'actioned';
    return true;
  });

  const leadCount = analyses.filter((a) => a.is_lead).length;
  const highIntentCount = analyses.filter((a) => a.lead_score >= 8).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#0A66C2]/10">
                <Linkedin className="h-5 w-5 text-[#0A66C2]" />
              </div>
              <div>
                <CardTitle className="text-lg">LinkedIn Post Intelligence</CardTitle>
                <CardDescription>AI-powered analysis of LinkedIn posts for lead identification</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleGenerateQueries} disabled={generateQueries.isPending}>
                {generateQueries.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Search className="w-4 h-4 mr-1" />}
                Search Queries
              </Button>
              <Button size="sm" onClick={() => setShowAnalyzeDialog(true)}>
                <Zap className="w-4 h-4 mr-1" />
                Analyze Post
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Total Analyzed</p>
              <p className="text-lg font-bold">{analyses.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Leads Found</p>
              <p className="text-lg font-bold text-primary">{leadCount}</p>
            </div>
          </div>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-600" />
            <div>
              <p className="text-xs text-muted-foreground">High Intent</p>
              <p className="text-lg font-bold text-green-600">{highIntentCount}</p>
            </div>
          </div>
        </Card>
        <Card className="p-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <div>
              <p className="text-xs text-muted-foreground">Conversion Rate</p>
              <p className="text-lg font-bold">{analyses.length ? Math.round((leadCount / analyses.length) * 100) : 0}%</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Results */}
      <Card>
        <CardContent className="p-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-3">
              <TabsTrigger value="all" className="text-xs">All ({analyses.length})</TabsTrigger>
              <TabsTrigger value="leads" className="text-xs">Leads ({leadCount})</TabsTrigger>
              <TabsTrigger value="high" className="text-xs">High Intent ({highIntentCount})</TabsTrigger>
              <TabsTrigger value="actioned" className="text-xs">Actioned</TabsTrigger>
            </TabsList>

            <div className="space-y-3">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : filteredAnalyses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Linkedin className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No analyses yet. Click "Analyze Post" to get started.</p>
                  <p className="text-xs mt-1">Or use the Chrome extension to capture posts directly from LinkedIn.</p>
                </div>
              ) : (
                filteredAnalyses.map((a) => (
                  <AnalysisCard
                    key={a.id}
                    analysis={a}
                    onStatusChange={(id, status) => updateStatus.mutate({ id, status })}
                  />
                ))
              )}
            </div>
          </Tabs>
        </CardContent>
      </Card>

      {/* Analyze Post Dialog */}
      <Dialog open={showAnalyzeDialog} onOpenChange={setShowAnalyzeDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Linkedin className="w-5 h-5 text-[#0A66C2]" />
              Analyze LinkedIn Post
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Author Name</Label>
                <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="John Doe" className="h-8 text-sm" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Post URL</Label>
                <Input value={postUrl} onChange={(e) => setPostUrl(e.target.value)} placeholder="https://linkedin.com/..." className="h-8 text-sm" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Author Headline</Label>
              <Input value={authorHeadline} onChange={(e) => setAuthorHeadline(e.target.value)} placeholder="CEO at Company" className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Post Content *</Label>
              <Textarea
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="Paste the LinkedIn post content here..."
                rows={6}
                className="text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAnalyzeDialog(false)}>Cancel</Button>
            <Button onClick={handleAnalyze} disabled={analyzePost.isPending || !postContent.trim()}>
              {analyzePost.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              Analyze
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Search Queries Dialog */}
      <Dialog open={showQueriesDialog} onOpenChange={setShowQueriesDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              LinkedIn Search Queries
            </DialogTitle>
          </DialogHeader>
          {generateQueries.isPending ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm text-muted-foreground">Generating high-intent queries...</span>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-3">
                Copy these queries and paste them into LinkedIn search to find potential leads.
              </p>
              {queries.map((q, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 p-2.5 border rounded-lg hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono truncate">{q.query}</p>
                    <div className="flex gap-1.5 mt-1">
                      <Badge variant="secondary" className="text-[10px]">{q.category}</Badge>
                      <Badge variant={q.intent_strength === 'high' ? 'default' : 'outline'} className="text-[10px]">{q.intent_strength}</Badge>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="shrink-0 h-7" onClick={() => copyQuery(q.query, idx)}>
                    {copiedQuery === idx ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LinkedInPostAnalyzer;
