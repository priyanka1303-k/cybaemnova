import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Construction } from 'lucide-react';

interface Props {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const ItsmPageShell: React.FC<Props> = ({ title, description, icon, children }) => (
  <MainLayout>
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children ?? (
        <Card className="p-10 flex flex-col items-center justify-center text-center gap-3 border-dashed">
          <Construction className="h-10 w-10 text-muted-foreground" />
          <div>
            <h3 className="font-semibold text-base">Coming in next stage</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              This module is part of the ITSM redesign and will be activated in an upcoming stage.
            </p>
          </div>
        </Card>
      )}
    </div>
  </MainLayout>
);

export default ItsmPageShell;
