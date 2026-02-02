import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import { useProfileCompletion } from '@/hooks/useProfileCompletion';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';

interface ProfileCompletionCardProps {
  variant?: 'full' | 'compact';
  showActions?: boolean;
}

const ProfileCompletionCard: React.FC<ProfileCompletionCardProps> = ({ 
  variant = 'full',
  showActions = true 
}) => {
  const { score, fields, missingFields, isLoading, isComplete } = useProfileCompletion();

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-2 w-full" />
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 50) return 'text-warning';
    return 'text-destructive';
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return 'bg-success';
    if (score >= 50) return 'bg-warning';
    return 'bg-destructive';
  };

  if (variant === 'compact') {
    return (
      <Card className={score < 80 ? 'border-warning/50' : ''}>
        <CardContent className="pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Profile Completion</span>
            <span className={`text-lg font-bold ${getScoreColor(score)}`}>
              {score}%
            </span>
          </div>
          <Progress 
            value={score} 
            className="h-2"
          />
          {score < 80 && showActions && (
            <div className="mt-3">
              <Link to="/profile">
                <Button variant="outline" size="sm" className="w-full text-xs">
                  Complete Profile
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={score < 80 && !isComplete ? 'border-warning/50' : ''}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Profile Completion
              {isComplete && (
                <Badge className="bg-success text-success-foreground">Complete</Badge>
              )}
            </CardTitle>
            <CardDescription>
              {isComplete 
                ? 'Your profile is fully complete!' 
                : `Complete your profile to unlock the full experience`}
            </CardDescription>
          </div>
          <div className={`text-3xl font-bold ${getScoreColor(score)}`}>
            {score}%
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress 
          value={score} 
          className="h-3"
        />

        {score < 80 && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 text-warning-foreground">
            <AlertCircle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
            <p className="text-sm">
              Complete your profile to unlock the full experience. Profiles with 80%+ completion 
              get better visibility in the team directory.
            </p>
          </div>
        )}

        <div className="grid gap-2">
          <p className="text-sm font-medium text-muted-foreground">Completion Checklist</p>
          <div className="grid gap-1">
            {fields.map((field) => (
              <div 
                key={field.key} 
                className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  {field.isComplete ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className={`text-sm ${field.isComplete ? 'text-muted-foreground' : ''}`}>
                    {field.label}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">{field.weight}%</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileCompletionCard;
