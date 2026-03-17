import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Zap, TrendingUp, Mail, Globe, FileText, MousePointer, Video } from 'lucide-react';

const SCORING_RULES = [
  { action: 'Email Opened', points: 10, icon: Mail, category: 'Engagement' },
  { action: 'Website Visit', points: 20, icon: Globe, category: 'Engagement' },
  { action: 'Form Submitted', points: 30, icon: FileText, category: 'Engagement' },
  { action: 'CTA Clicked', points: 15, icon: MousePointer, category: 'Engagement' },
  { action: 'Demo Requested', points: 40, icon: Video, category: 'Intent' },
  { action: 'Pricing Page Visited', points: 25, icon: Globe, category: 'Intent' },
  { action: 'Content Downloaded', points: 20, icon: FileText, category: 'Engagement' },
];

const THRESHOLDS = [
  { label: 'SQL (Sales Qualified)', min: 70, color: 'text-green-600 bg-green-500/10' },
  { label: 'MQL (Marketing Qualified)', min: 40, color: 'text-amber-600 bg-amber-500/10' },
  { label: 'New / Engaged', min: 0, color: 'text-muted-foreground bg-muted' },
];

const MarketingLeadScoring: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Scoring Rules */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="w-4 h-4 text-primary" /> Scoring Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SCORING_RULES.map(rule => (
                  <TableRow key={rule.action}>
                    <TableCell className="flex items-center gap-2">
                      <rule.icon className="w-4 h-4 text-muted-foreground" />
                      {rule.action}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{rule.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary">+{rule.points}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Qualification Thresholds */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="w-4 h-4 text-primary" /> Qualification Thresholds
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {THRESHOLDS.map(t => (
              <div key={t.label} className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="font-medium text-sm">{t.label}</p>
                  <p className="text-xs text-muted-foreground">Score ≥ {t.min}</p>
                </div>
                <Badge className={t.color}>{t.min}+</Badge>
              </div>
            ))}
            <div className="p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
              <p className="font-medium text-foreground mb-1">Auto-Qualification Logic</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Score ≥ 70 → Auto-promoted to SQL, ready for Sales conversion</li>
                <li>Score ≥ 40 → Promoted to MQL, continue nurturing</li>
                <li>Score recalculated on every engagement event</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MarketingLeadScoring;
