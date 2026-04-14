import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAnalyzeTrends } from '@/hooks/useDigitalMarketing';
import { TrendingUp, Hash, Search, Lightbulb, RefreshCw, Target, Globe } from 'lucide-react';

const TrendAnalyzer: React.FC = () => {
  const { analyzeTrends, isAnalyzing } = useAnalyzeTrends();
  const [industry, setIndustry] = useState('IT Services & Technology');
  const [trends, setTrends] = useState<any>(null);

  const handleAnalyze = async () => {
    try {
      const result = await analyzeTrends(industry);
      setTrends(result);
    } catch {}
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                value={industry}
                onChange={e => setIndustry(e.target.value)}
                placeholder="Enter industry to analyze..."
              />
            </div>
            <Button onClick={handleAnalyze} disabled={isAnalyzing}>
              {isAnalyzing ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Analyzing...</> : <><Search className="w-4 h-4 mr-2" />Analyze Trends</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {trends && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Trending Topics */}
          {trends.trending_topics?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />Trending Topics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {trends.trending_topics.map((topic: any, i: number) => (
                  <div key={i} className="p-3 border rounded-lg hover:bg-accent/30 transition-colors">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{topic.topic}</p>
                      <Badge variant="outline" className="text-xs">{topic.relevance_score}/10</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{topic.description}</p>
                    <div className="flex gap-1 mt-1">
                      {topic.platforms?.map((p: string) => (
                        <Badge key={p} variant="secondary" className="text-[10px]">{p}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Hashtag Recommendations */}
          {trends.recommended_hashtags && Object.keys(trends.recommended_hashtags).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Hash className="w-4 h-4 text-primary" />Recommended Hashtags
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(trends.recommended_hashtags).map(([platform, hashtags]: [string, any]) => (
                  <div key={platform}>
                    <Label className="text-xs font-semibold capitalize">{platform}</Label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(hashtags as string[]).map((h: string, i: number) => (
                        <Badge key={i} variant="secondary" className="text-xs cursor-pointer hover:bg-primary/10">
                          #{h.replace('#', '')}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* SEO Keywords */}
          {trends.seo_keywords?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />SEO Keywords
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {trends.seo_keywords.map((kw: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-2 border rounded">
                      <div>
                        <p className="text-sm font-medium">{kw.keyword}</p>
                        <p className="text-[10px] text-muted-foreground">{kw.recommendation}</p>
                      </div>
                      <div className="flex gap-1">
                        <Badge variant={kw.search_volume === 'high' ? 'default' : 'outline'} className="text-[10px]">
                          Vol: {kw.search_volume}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          Comp: {kw.competition}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Content Ideas */}
          {trends.content_ideas?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-yellow-500" />Content Ideas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {trends.content_ideas.map((idea: any, i: number) => (
                  <div key={i} className="p-3 border rounded-lg">
                    <p className="text-sm font-medium">{idea.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{idea.description}</p>
                    <div className="flex gap-1 mt-1">
                      <Badge variant="outline" className="text-[10px]">{idea.platform}</Badge>
                      <Badge variant="secondary" className="text-[10px]">{idea.content_type}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Competitor Insights */}
          {trends.competitor_insights && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" />Industry Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{trends.competitor_insights}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {!trends && !isAnalyzing && (
        <div className="text-center py-16 text-muted-foreground">
          <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">Enter your industry and click Analyze to discover trending topics, hashtags, and content ideas</p>
        </div>
      )}
    </div>
  );
};

export default TrendAnalyzer;
