import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ReportCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
  accentColor?: string;
}

const ReportCard: React.FC<ReportCardProps> = ({ title, subtitle, badge, children, className, accentColor }) => (
  <Card className={`overflow-hidden border border-border/60 hover:border-border hover:shadow-md transition-all duration-200 ${className ?? ''}`}>
    <div className="h-0.5 bg-gradient-to-r from-primary/60 via-primary/30 to-transparent" />
    <CardHeader className="pb-3 pt-3.5 px-4">
      <div className="flex items-center justify-between">
        <div>
          <CardTitle className="text-sm font-semibold tracking-tight">{title}</CardTitle>
          {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {badge && (
          <Badge variant="secondary" className="text-[10px] h-5 px-2 font-medium bg-primary/8 text-primary border-primary/15">
            {badge}
          </Badge>
        )}
      </div>
    </CardHeader>
    <CardContent className="px-4 pb-4">
      {children}
    </CardContent>
  </Card>
);

export default ReportCard;
