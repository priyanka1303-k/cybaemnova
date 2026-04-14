import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGenerateContent, useOptimizeSeo, useSocialPosts, type ContentGenerationParams } from '@/hooks/useDigitalMarketing';
import { Sparkles, Copy, Save, Send, RefreshCw, Hash, Target, TrendingUp, Wand2, Check } from 'lucide-react';
import { toast } from 'sonner';

const PLATFORMS = [
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'twitter', label: 'X (Twitter)' },
  { value: 'youtube', label: 'YouTube' },
];

const GOALS = [
  { value: 'lead_generation', label: 'Lead Generation' },
  { value: 'brand_awareness', label: 'Brand Awareness' },
  { value: 'engagement', label: 'Engagement' },
  { value: 'traffic', label: 'Website Traffic' },
  { value: 'thought_leadership', label: 'Thought Leadership' },
];

const TONES = [
  { value: 'professional', label: 'Professional' },
  { value: 'casual', label: 'Casual & Friendly' },
  { value: 'authoritative', label: 'Authoritative' },
  { value: 'inspirational', label: 'Inspirational' },
  { value: 'educational', label: 'Educational' },
];

const ContentCreator: React.FC = () => {
  const { generateContent, isGenerating } = useGenerateContent();
  const { optimizeSeo, isOptimizing } = useOptimizeSeo();
  const { createPost } = useSocialPosts();

  const [params, setParams] = useState<ContentGenerationParams>({
    industry: 'IT Services & Technology',
    goal: 'lead_generation',
    target_audience: 'Business owners, CTOs, IT managers',
    platform: 'linkedin',
    topic: '',
    tone: 'professional',
    content_type: 'text',
  });

  const [generatedContent, setGeneratedContent] = useState<any>(null);
  const [seoResult, setSeoResult] = useState<any>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const handleGenerate = async () => {
    try {
      const result = await generateContent(params);
      setGeneratedContent(result);
      setSeoResult(null);
    } catch {}
  };

  const handleOptimize = async () => {
    if (!generatedContent?.caption) return;
    try {
      const result = await optimizeSeo(generatedContent.caption, params.platform);
      setSeoResult(result);
    } catch {}
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSaveAsDraft = async () => {
    if (!generatedContent?.caption) return;
    try {
      await createPost.mutateAsync({
        title: params.topic || 'AI Generated Post',
        content: generatedContent.caption,
        platform: params.platform,
        hashtags: generatedContent.hashtags || [],
        cta_text: generatedContent.cta_text,
        seo_keywords: generatedContent.seo_keywords || [],
        ai_generated: true,
        ai_metadata: { params, generated: generatedContent },
        status: 'draft',
      });
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Wand2 className="w-5 h-5 text-primary" />
              Content Generator
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Platform</Label>
                <Select value={params.platform} onValueChange={v => setParams(p => ({ ...p, platform: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Goal</Label>
                <Select value={params.goal} onValueChange={v => setParams(p => ({ ...p, goal: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GOALS.map(g => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Industry</Label>
              <Input value={params.industry} onChange={e => setParams(p => ({ ...p, industry: e.target.value }))} placeholder="e.g. IT Services, Digital Marketing" />
            </div>

            <div>
              <Label className="text-xs">Target Audience</Label>
              <Input value={params.target_audience} onChange={e => setParams(p => ({ ...p, target_audience: e.target.value }))} placeholder="e.g. SMB owners, CTOs, Marketing managers" />
            </div>

            <div>
              <Label className="text-xs">Topic / Theme</Label>
              <Textarea value={params.topic} onChange={e => setParams(p => ({ ...p, topic: e.target.value }))} placeholder="Describe what the post should be about..." rows={3} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Tone</Label>
                <Select value={params.tone} onValueChange={v => setParams(p => ({ ...p, tone: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TONES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Content Type</Label>
                <Select value={params.content_type} onValueChange={v => setParams(p => ({ ...p, content_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text Post</SelectItem>
                    <SelectItem value="image">Image Post</SelectItem>
                    <SelectItem value="video">Video Post</SelectItem>
                    <SelectItem value="carousel">Carousel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={isGenerating} className="w-full">
              {isGenerating ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4 mr-2" />Generate Content</>}
            </Button>
          </CardContent>
        </Card>

        {/* Output Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="w-5 h-5 text-primary" />
              Generated Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!generatedContent ? (
              <div className="text-center py-12 text-muted-foreground">
                <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Configure your parameters and click Generate</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Caption */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-xs font-semibold">Caption / Post Text</Label>
                    <Button variant="ghost" size="sm" onClick={() => handleCopy(generatedContent.caption, 'caption')}>
                      {copied === 'caption' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </Button>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap">{generatedContent.caption}</div>
                </div>

                {/* Hashtags */}
                {generatedContent.hashtags?.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <Label className="text-xs font-semibold flex items-center gap-1"><Hash className="w-3 h-3" />Hashtags</Label>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(generatedContent.hashtags.map((h: string) => `#${h.replace('#', '')}`).join(' '), 'hashtags')}>
                        {copied === 'hashtags' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {generatedContent.hashtags.map((h: string, i: number) => (
                        <Badge key={i} variant="secondary" className="text-xs">#{h.replace('#', '')}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* CTA */}
                {generatedContent.cta_text && (
                  <div>
                    <Label className="text-xs font-semibold">Call to Action</Label>
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-2 text-sm">{generatedContent.cta_text}</div>
                  </div>
                )}

                {/* SEO Keywords */}
                {generatedContent.seo_keywords?.length > 0 && (
                  <div>
                    <Label className="text-xs font-semibold">SEO Keywords</Label>
                    <div className="flex flex-wrap gap-1">
                      {generatedContent.seo_keywords.map((k: string, i: number) => (
                        <Badge key={i} variant="outline" className="text-xs">{k}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Engagement Tips */}
                {generatedContent.engagement_tips?.length > 0 && (
                  <div>
                    <Label className="text-xs font-semibold flex items-center gap-1"><TrendingUp className="w-3 h-3" />Tips</Label>
                    <ul className="text-xs text-muted-foreground space-y-1 mt-1">
                      {generatedContent.engagement_tips.map((t: string, i: number) => (
                        <li key={i} className="flex items-start gap-1">• {t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Scores */}
                <div className="flex gap-3">
                  {generatedContent.reach_score && (
                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                      Reach Score: {generatedContent.reach_score}/10
                    </Badge>
                  )}
                  {generatedContent.best_posting_time && (
                    <Badge variant="outline" className="text-xs">
                      Best time: {generatedContent.best_posting_time}
                    </Badge>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" onClick={handleSaveAsDraft} disabled={createPost.isPending}>
                    <Save className="w-4 h-4 mr-1" />Save as Draft
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleOptimize} disabled={isOptimizing}>
                    {isOptimizing ? <RefreshCw className="w-4 h-4 mr-1 animate-spin" /> : <TrendingUp className="w-4 h-4 mr-1" />}
                    SEO Optimize
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleGenerate} disabled={isGenerating}>
                    <RefreshCw className="w-4 h-4 mr-1" />Regenerate
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* SEO Optimization Result */}
      {seoResult && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-500" />
              SEO Optimization Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-3xl font-bold text-primary">{seoResult.seo_score}/10</p>
                <p className="text-xs text-muted-foreground">SEO Score</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-3xl font-bold text-primary">{seoResult.readability_score}/10</p>
                <p className="text-xs text-muted-foreground">Readability</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <Badge className={seoResult.engagement_prediction === 'high' ? 'bg-green-500' : seoResult.engagement_prediction === 'medium' ? 'bg-yellow-500' : 'bg-red-500'}>
                  {seoResult.engagement_prediction} engagement
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">Prediction</p>
              </div>
            </div>
            {seoResult.improvements?.length > 0 && (
              <div className="mt-4">
                <Label className="text-xs font-semibold">Improvements</Label>
                <ul className="text-sm space-y-1 mt-1">
                  {seoResult.improvements.map((imp: string, i: number) => (
                    <li key={i} className="text-muted-foreground">✓ {imp}</li>
                  ))}
                </ul>
              </div>
            )}
            {seoResult.optimized_content && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-xs font-semibold">Optimized Content</Label>
                  <Button variant="ghost" size="sm" onClick={() => handleCopy(seoResult.optimized_content, 'optimized')}>
                    {copied === 'optimized' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </Button>
                </div>
                <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3 text-sm whitespace-pre-wrap">{seoResult.optimized_content}</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ContentCreator;
