import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
  Star, ThumbsUp, ThumbsDown, MessageSquare, TrendingUp, TrendingDown,
  Smile, Meh, Frown, Award, AlertTriangle, Sparkles, Quote,
} from 'lucide-react';
import { useFieldService, type FieldServiceVisit } from '@/hooks/useFieldService';
import { subDays, isAfter } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  onOpenVisit?: (v: FieldServiceVisit) => void;
}

// Heuristic sentiment scoring from feedback text
const POSITIVE = ['excellent', 'great', 'good', 'satisfied', 'helpful', 'professional', 'quick', 'thank', 'perfect', 'amazing', 'fast', 'resolved', 'happy', 'pleased'];
const NEGATIVE = ['bad', 'poor', 'slow', 'rude', 'unresolved', 'delayed', 'unhappy', 'disappointed', 'late', 'unprofessional', 'incomplete', 'never', 'frustrated', 'worst'];

function scoreFeedback(text: string): { sentiment: 'positive' | 'neutral' | 'negative'; rating: number } {
  const lower = text.toLowerCase();
  const pos = POSITIVE.filter(w => lower.includes(w)).length;
  const neg = NEGATIVE.filter(w => lower.includes(w)).length;
  // Synthetic 1-5 rating
  if (neg > pos) return { sentiment: 'negative', rating: neg >= 2 ? 1 : 2 };
  if (pos > neg) return { sentiment: 'positive', rating: pos >= 2 ? 5 : 4 };
  if (pos === 0 && neg === 0) return { sentiment: 'neutral', rating: 3 };
  return { sentiment: 'neutral', rating: 3 };
}

type WindowFilter = 7 | 30 | 90;
type SentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';

const VisitCSATCenter: React.FC<Props> = ({ onOpenVisit }) => {
  const { visits } = useFieldService();
  const [windowDays, setWindowDays] = useState<WindowFilter>(30);
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>('all');

  const cutoff = useMemo(() => subDays(new Date(), windowDays), [windowDays]);
  const prevCutoff = useMemo(() => subDays(new Date(), windowDays * 2), [windowDays]);

  const scored = useMemo(() => {
    return visits
      .filter(v => v.client_feedback && v.client_feedback.trim().length > 0)
      .map(v => {
        const { sentiment, rating } = scoreFeedback(v.client_feedback || '');
        return { visit: v, sentiment, rating, date: new Date(v.check_out_time || v.created_at) };
      });
  }, [visits]);

  const current = useMemo(() => scored.filter(s => isAfter(s.date, cutoff)), [scored, cutoff]);
  const previous = useMemo(
    () => scored.filter(s => isAfter(s.date, prevCutoff) && !isAfter(s.date, cutoff)),
    [scored, cutoff, prevCutoff],
  );

  const stats = useMemo(() => {
    const total = current.length;
    const pos = current.filter(s => s.sentiment === 'positive').length;
    const neg = current.filter(s => s.sentiment === 'negative').length;
    const neu = current.filter(s => s.sentiment === 'neutral').length;
    const avg = total ? current.reduce((s, x) => s + x.rating, 0) / total : 0;
    const csat = total ? (pos / total) * 100 : 0;
    // NPS: promoters (5) − detractors (1,2) / total
    const promoters = current.filter(s => s.rating === 5).length;
    const detractors = current.filter(s => s.rating <= 2).length;
    const nps = total ? ((promoters - detractors) / total) * 100 : 0;

    const prevAvg = previous.length
      ? previous.reduce((s, x) => s + x.rating, 0) / previous.length : 0;
    const trend = avg - prevAvg;

    // Response rate vs all completed visits in window
    const completed = visits.filter(v =>
      v.status === 'completed' &&
      isAfter(new Date(v.check_out_time || v.created_at), cutoff)
    ).length;
    const responseRate = completed ? (total / completed) * 100 : 0;

    return { total, pos, neg, neu, avg, csat, nps, trend, completed, responseRate };
  }, [current, previous, visits, cutoff]);

  // Rating distribution
  const distribution = useMemo(() => {
    const dist = [0, 0, 0, 0, 0]; // index 0 = 1 star
    current.forEach(s => { dist[s.rating - 1]++; });
    return dist;
  }, [current]);

  // Top performers
  const byEngineer = useMemo(() => {
    const map = new Map<string, { name: string; ratings: number[]; positive: number; negative: number }>();
    current.forEach(s => {
      const id = s.visit.assigned_user_id || 'unknown';
      const name = s.visit.engineer_name || 'Unknown';
      const cur = map.get(id) || { name, ratings: [], positive: 0, negative: 0 };
      cur.ratings.push(s.rating);
      if (s.sentiment === 'positive') cur.positive++;
      if (s.sentiment === 'negative') cur.negative++;
      map.set(id, cur);
    });
    return Array.from(map.values())
      .filter(e => e.ratings.length >= 2)
      .map(e => ({
        ...e,
        avg: e.ratings.reduce((a, b) => a + b, 0) / e.ratings.length,
        count: e.ratings.length,
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [current]);

  // Filtered feedback list
  const feedbackList = useMemo(() => {
    let list = current;
    if (sentimentFilter !== 'all') list = list.filter(s => s.sentiment === sentimentFilter);
    return list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [current, sentimentFilter]);

  const sentimentMeta = {
    positive: { color: 'text-emerald-600', bg: 'bg-emerald-500/10', icon: Smile, label: 'Positive' },
    neutral: { color: 'text-amber-600', bg: 'bg-amber-500/10', icon: Meh, label: 'Neutral' },
    negative: { color: 'text-destructive', bg: 'bg-destructive/10', icon: Frown, label: 'Negative' },
  } as const;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {([7, 30, 90] as WindowFilter[]).map(d => (
            <Button
              key={d}
              size="sm"
              variant={windowDays === d ? 'default' : 'outline'}
              onClick={() => setWindowDays(d)}
              className="h-7 text-xs"
            >
              {d}d
            </Button>
          ))}
        </div>
        <Badge variant="outline" className="gap-1 text-[10px]">
          <Sparkles className="h-3 w-3" /> AI sentiment scoring
        </Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="bg-gradient-to-br from-emerald-500/5 to-transparent border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
              <Badge variant="outline" className="text-[10px]">CSAT</Badge>
            </div>
            <div className="mt-2 text-2xl font-bold">{stats.csat.toFixed(0)}%</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {stats.pos}/{stats.total} positive
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Award className="h-4 w-4 text-primary" />
              <Badge variant="outline" className="text-[10px]">NPS</Badge>
            </div>
            <div className={cn(
              "mt-2 text-2xl font-bold",
              stats.nps >= 50 ? "text-emerald-700" : stats.nps >= 0 ? "text-amber-700" : "text-destructive"
            )}>
              {stats.nps > 0 ? '+' : ''}{stats.nps.toFixed(0)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {stats.nps >= 50 ? 'Excellent' : stats.nps >= 0 ? 'Good' : 'Needs work'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex">
                {[1, 2, 3, 4, 5].map(i => (
                  <Star key={i} className={cn(
                    "h-3 w-3",
                    i <= Math.round(stats.avg) ? "text-amber-500 fill-amber-500" : "text-muted"
                  )} />
                ))}
              </div>
              {stats.trend !== 0 && (
                stats.trend > 0
                  ? <TrendingUp className="h-3 w-3 text-emerald-600" />
                  : <TrendingDown className="h-3 w-3 text-destructive" />
              )}
            </div>
            <div className="mt-2 text-2xl font-bold">{stats.avg.toFixed(2)}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Avg rating
              {stats.trend !== 0 && (
                <span className={cn("ml-1", stats.trend > 0 ? "text-emerald-600" : "text-destructive")}>
                  ({stats.trend > 0 ? '+' : ''}{stats.trend.toFixed(2)})
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <MessageSquare className="h-4 w-4 text-violet-600" />
            <div className="mt-2 text-2xl font-bold">{stats.total}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Responses · {stats.responseRate.toFixed(0)}% rate
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          stats.neg > 0 && "border-destructive/30 bg-destructive/5"
        )}>
          <CardContent className="p-4">
            <ThumbsDown className={cn("h-4 w-4", stats.neg > 0 ? "text-destructive" : "text-muted-foreground")} />
            <div className={cn(
              "mt-2 text-2xl font-bold",
              stats.neg > 0 && "text-destructive"
            )}>
              {stats.neg}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Detractors to recover
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Distribution + feedback list */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" /> Rating Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[5, 4, 3, 2, 1].map(rating => {
                const count = distribution[rating - 1];
                const pct = stats.total ? (count / stats.total) * 100 : 0;
                return (
                  <div key={rating} className="flex items-center gap-3">
                    <div className="flex items-center gap-1 w-16">
                      <span className="text-xs font-medium">{rating}</span>
                      <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                    </div>
                    <Progress
                      value={pct}
                      className={cn(
                        "h-2 flex-1",
                        rating >= 4 && "[&>div]:bg-emerald-500",
                        rating === 3 && "[&>div]:bg-amber-500",
                        rating <= 2 && "[&>div]:bg-destructive",
                      )}
                    />
                    <span className="text-xs text-muted-foreground w-16 text-right">
                      {count} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'positive', 'neutral', 'negative'] as SentimentFilter[]).map(s => (
              <Button
                key={s}
                size="sm"
                variant={sentimentFilter === s ? 'default' : 'outline'}
                onClick={() => setSentimentFilter(s)}
                className="h-7 text-xs capitalize"
              >
                {s}
                {s !== 'all' && (
                  <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[9px]">
                    {s === 'positive' ? stats.pos : s === 'neutral' ? stats.neu : stats.neg}
                  </Badge>
                )}
              </Button>
            ))}
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Quote className="h-4 w-4 text-primary" /> Customer Voices
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[440px]">
                <div className="divide-y divide-border/60">
                  {feedbackList.length === 0 && (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                      No feedback in this filter.
                    </div>
                  )}
                  {feedbackList.slice(0, 50).map(s => {
                    const meta = sentimentMeta[s.sentiment];
                    const Icon = meta.icon;
                    return (
                      <button
                        key={s.visit.id}
                        onClick={() => onOpenVisit?.(s.visit)}
                        className="w-full text-left p-3 hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
                            meta.bg,
                          )}>
                            <Icon className={cn("h-4 w-4", meta.color)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-medium truncate">
                                {s.visit.client_name || s.visit.visit_title || 'Customer'}
                              </span>
                              <div className="flex shrink-0">
                                {[1, 2, 3, 4, 5].map(i => (
                                  <Star key={i} className={cn(
                                    "h-2.5 w-2.5",
                                    i <= s.rating ? "text-amber-500 fill-amber-500" : "text-muted"
                                  )} />
                                ))}
                              </div>
                              <span className="text-[10px] text-muted-foreground ml-auto shrink-0">
                                {s.visit.engineer_name || 'Unknown'}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground italic line-clamp-2">
                              "{s.visit.client_feedback}"
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right: Leaderboard + recovery */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" /> Top Rated Engineers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {byEngineer.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  Need at least 2 ratings per engineer.
                </div>
              )}
              {byEngineer.slice(0, 8).map((e, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className={cn(
                    "h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0",
                    idx === 0 && "bg-amber-500/20 text-amber-700",
                    idx === 1 && "bg-slate-400/20 text-slate-700",
                    idx === 2 && "bg-orange-500/20 text-orange-700",
                    idx > 2 && "bg-muted text-muted-foreground"
                  )}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">{e.name}</div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star key={i} className={cn(
                            "h-2.5 w-2.5",
                            i <= Math.round(e.avg) ? "text-amber-500 fill-amber-500" : "text-muted"
                          )} />
                        ))}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {e.avg.toFixed(2)} · {e.count}
                      </span>
                    </div>
                  </div>
                  {e.negative > 0 && (
                    <Badge variant="destructive" className="text-[9px] h-4 px-1.5">
                      {e.negative} neg
                    </Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-destructive/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" /> Recovery Queue
                <Badge variant="destructive" className="ml-auto text-[10px]">
                  {stats.neg}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[260px]">
                <div className="divide-y divide-border/60">
                  {current
                    .filter(s => s.sentiment === 'negative')
                    .slice(0, 20)
                    .map(s => (
                      <button
                        key={s.visit.id}
                        onClick={() => onOpenVisit?.(s.visit)}
                        className="w-full text-left p-2.5 hover:bg-muted/40"
                      >
                        <div className="flex items-center gap-2">
                          <ThumbsDown className="h-3 w-3 text-destructive shrink-0" />
                          <span className="text-xs font-medium truncate flex-1">
                            {s.visit.client_name || 'Customer'}
                          </span>
                          <Badge variant="outline" className="text-[9px]">
                            {s.rating}★
                          </Badge>
                        </div>
                        <p className="text-[10px] text-muted-foreground italic mt-1 line-clamp-2">
                          "{s.visit.client_feedback}"
                        </p>
                      </button>
                    ))}
                  {stats.neg === 0 && (
                    <div className="p-6 text-center text-xs text-muted-foreground">
                      <ThumbsUp className="h-5 w-5 mx-auto mb-2 text-emerald-600" />
                      No detractors. Keep it up!
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VisitCSATCenter;
