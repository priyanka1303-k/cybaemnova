import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { UserCircle, ChevronRight } from 'lucide-react';
import { useProfileCompletion } from '@/hooks/useProfileCompletion';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';

const ProfileCompletionWidget: React.FC = () => {
  const { score, isLoading, isComplete } = useProfileCompletion();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-2 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Don't show if profile is complete
  if (isComplete) {
    return null;
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 50) return 'text-warning';
    return 'text-destructive';
  };

  return (
    <Card className={score < 80 ? 'border-warning/30 bg-warning/5' : ''}>
      <CardContent className="pt-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-warning/10 flex items-center justify-center">
            <UserCircle className="h-6 w-6 text-warning" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">Complete Your Profile</span>
              <span className={`text-sm font-bold ${getScoreColor(score)}`}>
                {score}%
              </span>
            </div>
            <Progress value={score} className="h-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {score < 50 
                ? 'Add your photo, bio, and LinkedIn to get started'
                : 'Almost there! Complete a few more fields'}
            </p>
          </div>
          <Link to="/profile">
            <Button variant="ghost" size="icon">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileCompletionWidget;
