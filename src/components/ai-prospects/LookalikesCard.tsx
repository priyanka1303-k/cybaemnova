import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Users, 
  Building, 
  MapPin, 
  TrendingUp,
  ExternalLink,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useLookalikes, LookalikeProspect } from '@/hooks/useLookalikes';
import { cn } from '@/lib/utils';

interface LookalikesCardProps {
  sourceProspectId?: string;
  sourceClientId?: string;
  onViewProspect?: (prospectId: string) => void;
  onAddToList?: (prospect: LookalikeProspect) => void;
  className?: string;
}

const LookalikesCard: React.FC<LookalikesCardProps> = ({
  sourceProspectId,
  sourceClientId,
  onViewProspect,
  onAddToList,
  className,
}) => {
  const { lookalikes, isLoading, refetch } = useLookalikes(sourceProspectId, sourceClientId);

  if (!sourceProspectId && !sourceClientId) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="w-4 h-4" />
            Similar Companies
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn('border-primary/20', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="w-4 h-4 text-primary" />
            Similar Companies
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            Refresh
          </Button>
        </div>
        <CardDescription>
          AI-discovered companies with similar profiles
        </CardDescription>
      </CardHeader>
      <CardContent>
        {lookalikes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No similar companies found yet
          </p>
        ) : (
          <div className="space-y-3">
            {lookalikes.slice(0, 5).map((prospect) => (
              <div
                key={prospect.id}
                className="flex items-start justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{prospect.company_name}</p>
                    <Badge 
                      variant="secondary" 
                      className={cn(
                        'text-xs',
                        prospect.similarity_score >= 80 && 'bg-green-100 text-green-700',
                        prospect.similarity_score >= 60 && prospect.similarity_score < 80 && 'bg-amber-100 text-amber-700',
                      )}
                    >
                      {prospect.similarity_score}% match
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                    {prospect.industry && (
                      <span className="flex items-center gap-1">
                        <Building className="w-3 h-3" />
                        {prospect.industry}
                      </span>
                    )}
                    {prospect.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {prospect.city}
                      </span>
                    )}
                  </div>

                  {/* Similarity reasons */}
                  {prospect.similarity_reasons?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {prospect.similarity_reasons.slice(0, 3).map((reason, i) => (
                        <Badge key={i} variant="outline" className="text-xs font-normal">
                          {reason?.factor}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-1 ml-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewProspect?.(prospect.id)}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  {onAddToList && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onAddToList(prospect)}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            
            {lookalikes.length > 5 && (
              <Button variant="link" className="w-full text-sm">
                View all {lookalikes.length} similar companies
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LookalikesCard;
