import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import AutomationBuilder from '@/components/automation/AutomationBuilder';
import VisualWorkflowBuilder from '@/components/automation/VisualWorkflowBuilder';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Zap, GitBranch } from 'lucide-react';

const Automations: React.FC = () => {
  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Automation Engine</h1>
          <p className="text-muted-foreground">Create and manage automated workflows</p>
        </div>
        <Tabs defaultValue="rules">
          <TabsList>
            <TabsTrigger value="rules" className="gap-1.5">
              <Zap className="h-4 w-4" />Rules
            </TabsTrigger>
            <TabsTrigger value="visual" className="gap-1.5">
              <GitBranch className="h-4 w-4" />Visual Builder
            </TabsTrigger>
          </TabsList>
          <TabsContent value="rules">
            <AutomationBuilder />
          </TabsContent>
          <TabsContent value="visual">
            <VisualWorkflowBuilder />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Automations;
