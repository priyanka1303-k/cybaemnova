import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles } from 'lucide-react';

interface Props {
  title: string;
  description?: string;
}

const ComingSoonPanel: React.FC<Props> = ({ title, description }) => (
  <Card className="rounded-xl shadow-sm">
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-[22px] font-semibold">
        <Sparkles className="h-5 w-5 text-primary" />
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-muted-foreground">
        {description ?? `The ${title} workspace is being wired up. Configuration and reports will appear here once connected.`}
      </p>
    </CardContent>
  </Card>
);

export default ComingSoonPanel;
