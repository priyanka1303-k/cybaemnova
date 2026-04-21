import React from "react";
import MainLayout from "@/components/layout/MainLayout";
import { LeadDiscoveryDashboard } from "@/components/lead-discovery/LeadDiscoveryDashboard";
import { LeadDiscoverySearchPanel } from "@/components/lead-discovery/LeadDiscoverySearchPanel";
import { LeadDiscoveryResults } from "@/components/lead-discovery/LeadDiscoveryResults";
import { LeadDiscoverySettings } from "@/components/lead-discovery/LeadDiscoverySettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Radar, LayoutGrid, Settings } from "lucide-react";

const LeadDiscovery: React.FC = () => {
  return (
    <MainLayout>
      <div className="space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2">
              <Radar className="h-5 w-5 text-primary" />
              Lead Discovery
            </h1>
            <p className="text-xs text-muted-foreground">Discover, score, and import prospects from AI, web, maps & CSV — directly into your Prospect Hub.</p>
          </div>
        </header>

        <Tabs defaultValue="hunter" className="space-y-4">
          <TabsList>
            <TabsTrigger value="hunter" className="gap-2"><LayoutGrid className="h-4 w-4" />Hunter</TabsTrigger>
            <TabsTrigger value="settings" className="gap-2"><Settings className="h-4 w-4" />Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="hunter" className="space-y-4">
            <LeadDiscoveryDashboard />
            <div className="grid grid-cols-1 md:grid-cols-[minmax(280px,320px)_minmax(0,1fr)] gap-4 items-start">
              <div className="md:sticky md:top-4 self-start">
                <LeadDiscoverySearchPanel />
              </div>
              <div className="min-w-0">
                <LeadDiscoveryResults />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="settings">
            <LeadDiscoverySettings />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default LeadDiscovery;
