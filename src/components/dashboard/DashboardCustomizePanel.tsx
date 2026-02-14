import React, { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Trash2, Plus, Save } from 'lucide-react';
import { WidgetConfig, DashboardLayout } from './widgets/widgetRegistry';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableWidgets: WidgetConfig[];
  activeWidgets: string[];
  onToggleWidget: (id: string, enabled: boolean) => void;
  savedViews: DashboardLayout[];
  onSaveView: (name: string) => void;
  onDeleteView: (id: string) => void;
  onReset: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  sales: 'Sales',
  delivery: 'Delivery',
  finance: 'Finance',
  productivity: 'Productivity',
  ai: 'AI & Insights',
};

export const DashboardCustomizePanel: React.FC<Props> = ({
  open,
  onOpenChange,
  availableWidgets,
  activeWidgets,
  onToggleWidget,
  savedViews,
  onSaveView,
  onDeleteView,
  onReset,
}) => {
  const [newViewName, setNewViewName] = useState('');

  const grouped = availableWidgets.reduce((acc, w) => {
    if (!acc[w.category]) acc[w.category] = [];
    acc[w.category].push(w);
    return acc;
  }, {} as Record<string, WidgetConfig[]>);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[400px] sm:w-[440px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Customize Dashboard</SheetTitle>
          <SheetDescription>
            Toggle widgets on/off and save custom views.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Widget toggles */}
          {Object.entries(grouped).map(([category, widgets]) => (
            <div key={category}>
              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-3 tracking-wider">
                {CATEGORY_LABELS[category] || category}
              </h4>
              <div className="space-y-2">
                {widgets.map(widget => {
                  const Icon = widget.icon;
                  const isActive = activeWidgets.includes(widget.id);
                  return (
                    <div
                      key={widget.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{widget.title}</span>
                      </div>
                      <Switch
                        checked={isActive}
                        onCheckedChange={(checked) => onToggleWidget(widget.id, checked)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <Separator />

          {/* Saved Views */}
          <div>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-3 tracking-wider">
              Saved Views
            </h4>
            {savedViews.length > 0 ? (
              <div className="space-y-2 mb-4">
                {savedViews.map(view => (
                  <div
                    key={view.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border"
                  >
                    <span className="text-sm">{view.name}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => onDeleteView(view.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mb-4">No saved views yet.</p>
            )}

            <div className="flex gap-2">
              <Input
                placeholder="View name..."
                value={newViewName}
                onChange={(e) => setNewViewName(e.target.value)}
                className="h-9"
              />
              <Button
                size="sm"
                onClick={() => {
                  if (newViewName.trim()) {
                    onSaveView(newViewName.trim());
                    setNewViewName('');
                  }
                }}
                disabled={!newViewName.trim()}
              >
                <Save className="h-4 w-4 mr-1" />
                Save
              </Button>
            </div>
          </div>

          <Separator />

          <Button variant="outline" className="w-full" onClick={onReset}>
            Reset to Default Layout
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
