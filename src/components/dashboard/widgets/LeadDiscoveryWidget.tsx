import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDiscoveryStats } from "@/hooks/useLeadDiscovery";
import { Radar, Sparkles, Flame, CheckCircle2, ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const LeadDiscoveryDashboardWidget: React.FC = () => {
  const { data: stats } = useDiscoveryStats();
  const navigate = useNavigate();

  const items = [
    { label: "Discovered Today", value: stats?.today ?? 0, icon: Sparkles, tone: "text-primary bg-primary/10" },
    { label: "High Potential", value: stats?.highPotential ?? 0, icon: Flame, tone: "text-warning bg-warning/10" },
    { label: "Imported", value: stats?.imported ?? 0, icon: CheckCircle2, tone: "text-success bg-success/10" },
  ];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-primary/10 text-primary">
            <Radar className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Lead Discovery</h3>
            <p className="text-[11px] text-muted-foreground">AI-powered prospect hunter</p>
          </div>
        </div>
        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => navigate("/lead-discovery")}>
          Open <ArrowUpRight className="h-3 w-3 ml-1" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {items.map(it => (
          <div key={it.label} className="rounded-lg border p-2.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{it.label}</span>
              <div className={`p-1 rounded ${it.tone}`}>
                <it.icon className="h-3 w-3" />
              </div>
            </div>
            <div className="text-xl font-semibold">{it.value}</div>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default LeadDiscoveryDashboardWidget;
