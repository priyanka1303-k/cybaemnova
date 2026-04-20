import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDiscoverySettings, useSaveDiscoverySettings, useTenantTeam } from "@/hooks/useDiscoverySettings";
import { Loader2, Save, Settings } from "lucide-react";

export const LeadDiscoverySettings: React.FC = () => {
  const { data: settings, isLoading } = useDiscoverySettings();
  const { data: team = [] } = useTenantTeam();
  const save = useSaveDiscoverySettings();

  const [autoImport, setAutoImport] = useState(false);
  const [assignee, setAssignee] = useState<string>("none");
  const [threshold, setThreshold] = useState(80);
  const [tagsInput, setTagsInput] = useState("Lead Discovery");

  useEffect(() => {
    if (!settings) return;
    setAutoImport(settings.auto_import);
    setAssignee(settings.default_assignee || "none");
    setThreshold(settings.min_score_threshold);
    setTagsInput((settings.default_tags || []).join(", "));
  }, [settings]);

  const onSave = () => {
    save.mutate({
      auto_import: autoImport,
      default_assignee: assignee === "none" ? null : assignee,
      min_score_threshold: Math.max(0, Math.min(100, threshold)),
      default_tags: tagsInput.split(",").map(t => t.trim()).filter(Boolean),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Settings className="h-4 w-4 text-primary" />
          Discovery Settings
        </CardTitle>
        <CardDescription>
          Control how high-quality discovered leads flow into your Prospect Hub.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="text-sm">Auto-import on search</Label>
                <p className="text-xs text-muted-foreground">When on, unique leads scoring above the threshold are pushed straight into Prospect Hub.</p>
              </div>
              <Switch checked={autoImport} onCheckedChange={setAutoImport} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Minimum score threshold ({threshold})</Label>
                <Input
                  type="range" min={0} max={100} step={5}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  disabled={!autoImport}
                />
                <p className="text-[11px] text-muted-foreground">Only leads scoring ≥ {threshold} will auto-import.</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Default assignee</Label>
                <Select value={assignee} onValueChange={setAssignee} disabled={!autoImport}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {team.map(u => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.full_name || u.email || u.id.slice(0, 8)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <Label className="text-xs">Default tags (comma-separated)</Label>
                <Input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="Lead Discovery, Auto-Imported" />
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={onSave} disabled={save.isPending}>
                {save.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save settings
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
