import React from "react";
import { Card } from "@/components/ui/card";
import { useDiscoveryStats } from "@/hooks/useLeadDiscovery";
import { Sparkles, Flame, CheckCircle2, Clock, XCircle } from "lucide-react";

export const LeadDiscoveryDashboard: React.FC = () => {
  const { data: stats } = useDiscoveryStats();

  const cards = [
    { label: "Today", value: stats?.today ?? 0, icon: Sparkles, color: "text-primary" },
    { label: "High Potential", value: stats?.highPotential ?? 0, icon: Flame, color: "text-orange-500" },
    { label: "Pending", value: stats?.pending ?? 0, icon: Clock, color: "text-amber-500" },
    { label: "Imported", value: stats?.imported ?? 0, icon: CheckCircle2, color: "text-emerald-500" },
    { label: "Rejected", value: stats?.rejected ?? 0, icon: XCircle, color: "text-muted-foreground" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      {cards.map(c => (
        <Card key={c.label} className="p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{c.label}</span>
            <c.icon className={`h-4 w-4 ${c.color}`} />
          </div>
          <div className="text-2xl font-semibold mt-1">{c.value}</div>
        </Card>
      ))}
    </div>
  );
};
