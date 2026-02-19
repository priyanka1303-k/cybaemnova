import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ReportCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}

const ReportCard: React.FC<ReportCardProps> = ({ title, subtitle, badge, children, className }) => (
  <Card className={className}>
    <CardHeader className="pb-3 pt-4 px-4">
      <div className="flex items-center justify-between">
        <div>
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {badge && <Badge variant="secondary" className="text-[10px] h-5">{badge}</Badge>}
      </div>
    </CardHeader>
    <CardContent className="px-4 pb-4">
      {children}
    </CardContent>
  </Card>
);

export default ReportCard;
