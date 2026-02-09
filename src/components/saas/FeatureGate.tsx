import React from 'react';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface FeatureGateProps {
  addonKey: string;
  addonName?: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Wraps content that requires a specific add-on.
 * Shows upgrade prompt if addon is not active.
 */
const FeatureGate: React.FC<FeatureGateProps> = ({ addonKey, addonName, children, fallback }) => {
  const { hasAddon } = useFeatureAccess();
  const navigate = useNavigate();

  if (hasAddon(addonKey)) {
    return <>{children}</>;
  }

  if (fallback) return <>{fallback}</>;

  return (
    <Card className="border-dashed border-2 border-muted-foreground/20">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
          <Lock className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">
            {addonName || 'Premium Feature'}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            This feature requires the <strong>{addonName || addonKey}</strong> add-on.
          </p>
        </div>
        <Button onClick={() => navigate('/billing')} variant="outline">
          View Plans & Upgrade
        </Button>
      </CardContent>
    </Card>
  );
};

export default FeatureGate;
