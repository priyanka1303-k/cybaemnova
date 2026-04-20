import React from "react";
import { LeadDiscoveryDashboard } from "@/components/lead-discovery/LeadDiscoveryDashboard";
import { LeadDiscoverySearchPanel } from "@/components/lead-discovery/LeadDiscoverySearchPanel";
import { LeadDiscoveryResults } from "@/components/lead-discovery/LeadDiscoveryResults";
import { Radar } from "lucide-react";

const LeadDiscovery: React.FC = () => {
  return (
    <div className="p-4 space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Radar className="h-5 w-5 text-primary" />
            Lead Discovery
          </h1>
          <p className="text-xs text-muted-foreground">Discover, score, and import prospects from AI, web, maps & CSV — directly into your Prospect Hub.</p>
        </div>
      </header>

      <LeadDiscoveryDashboard />

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4">
        <LeadDiscoverySearchPanel />
        <LeadDiscoveryResults />
      </div>
    </div>
  );
};

export default LeadDiscovery;
