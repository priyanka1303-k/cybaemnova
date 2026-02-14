import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { GridLayout, useContainerWidth, type LayoutItem, type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { useAuth } from '@/contexts/AuthContext';
import {
  WIDGET_REGISTRY,
  WidgetSuspense,
  getWidgetsForRole,
  getDefaultLayout,
  DashboardLayout,
} from './widgets/widgetRegistry';
import { DashboardCustomizePanel } from './DashboardCustomizePanel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings2, RotateCcw, Zap, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'cybaem_dashboard_layout';
const VIEWS_KEY = 'cybaem_dashboard_views';

function loadLayout(userId: string): DashboardLayout | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveLayout(userId: string, layout: DashboardLayout) {
  localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(layout));
}

function loadViews(userId: string): DashboardLayout[] {
  try {
    const raw = localStorage.getItem(`${VIEWS_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveViews(userId: string, views: DashboardLayout[]) {
  localStorage.setItem(`${VIEWS_KEY}_${userId}`, JSON.stringify(views));
}

export const DashboardGrid: React.FC = () => {
  const { role, user } = useAuth();
  const userId = user?.id || 'anon';
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1200 });

  const availableWidgets = useMemo(() => getWidgetsForRole(role), [role]);
  const defaultLayout = useMemo(() => getDefaultLayout(role), [role]);

  const [currentLayout, setCurrentLayout] = useState<DashboardLayout>(() => {
    const saved = loadLayout(userId);
    // If saved layout has widgets, use it; otherwise fall back to default
    if (saved && saved.widgets && saved.widgets.length > 0) return saved;
    return defaultLayout;
  });
  const [savedViews, setSavedViews] = useState<DashboardLayout[]>(
    () => loadViews(userId)
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // When role changes (e.g., from null to 'admin'), re-derive layout if current is empty
  React.useEffect(() => {
    if (currentLayout.widgets.length === 0 && defaultLayout.widgets.length > 0) {
      setCurrentLayout(defaultLayout);
      saveLayout(userId, defaultLayout);
    }
  }, [role, defaultLayout]);

  const activeWidgets = useMemo(() => {
    return currentLayout.widgets
      .map(id => WIDGET_REGISTRY.find(w => w.id === id))
      .filter(Boolean) as typeof WIDGET_REGISTRY;
  }, [currentLayout.widgets]);

  const gridLayout: LayoutItem[] = useMemo(() => {
    return activeWidgets.map(w => {
      const pos = currentLayout.positions[w.id];
      return {
        i: w.id,
        x: pos?.x ?? 0,
        y: pos?.y ?? 0,
        w: pos?.w ?? w.defaultSize.w,
        h: pos?.h ?? w.defaultSize.h,
        minW: w.minSize.w,
        minH: w.minSize.h,
      };
    });
  }, [activeWidgets, currentLayout.positions]);

  const cols = width >= 1200 ? 12 : width >= 996 ? 8 : width >= 768 ? 6 : 4;

  

  const handleLayoutChange = useCallback((layout: Layout) => {
    setCurrentLayout(prev => {
      const positions: Record<string, { x: number; y: number; w: number; h: number }> = {};
      layout.forEach(item => {
        positions[item.i] = { x: item.x, y: item.y, w: item.w, h: item.h };
      });
      const updated = { ...prev, positions };
      saveLayout(userId, updated);
      return updated;
    });
  }, [userId]);

  const handleToggleWidget = useCallback((widgetId: string, enabled: boolean) => {
    setCurrentLayout(prev => {
      const widgets = enabled
        ? [...prev.widgets, widgetId]
        : prev.widgets.filter(id => id !== widgetId);
      
      const positions = { ...prev.positions };
      if (enabled) {
        const config = WIDGET_REGISTRY.find(w => w.id === widgetId);
        if (config) {
          positions[widgetId] = { x: 0, y: Infinity, w: config.defaultSize.w, h: config.defaultSize.h };
        }
      }
      
      const updated = { ...prev, widgets, positions };
      saveLayout(userId, updated);
      return updated;
    });
  }, [userId]);

  const handleReset = useCallback(() => {
    setCurrentLayout(defaultLayout);
    saveLayout(userId, defaultLayout);
  }, [defaultLayout, userId]);

  const handleSaveView = useCallback((name: string) => {
    const view: DashboardLayout = { ...currentLayout, id: crypto.randomUUID(), name };
    const views = [...savedViews, view];
    setSavedViews(views);
    saveViews(userId, views);
  }, [currentLayout, savedViews, userId]);

  const handleLoadView = useCallback((view: DashboardLayout) => {
    setCurrentLayout(view);
    saveLayout(userId, view);
  }, [userId]);

  const handleDeleteView = useCallback((viewId: string) => {
    const views = savedViews.filter(v => v.id !== viewId);
    setSavedViews(views);
    saveViews(userId, views);
  }, [savedViews, userId]);

  return (
    <div ref={containerRef}>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            <Zap className="h-3 w-3 mr-1" />
            {currentLayout.name} View
          </Badge>
          {savedViews.length > 0 && (
            <div className="flex gap-1">
              {savedViews.map(v => (
                <Button
                  key={v.id}
                  variant="ghost"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => handleLoadView(v)}
                >
                  {v.name}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={isEditing ? 'default' : 'outline'}
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            <GripVertical className="h-4 w-4 mr-1" />
            {isEditing ? 'Lock Layout' : 'Edit Layout'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCustomizeOpen(true)}>
            <Settings2 className="h-4 w-4 mr-1" />
            Customize
          </Button>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      {/* Grid */}
      {width > 0 && (
        <GridLayout
          width={width}
          layout={gridLayout}
          gridConfig={{
            cols,
            rowHeight: 80,
            margin: [16, 16] as [number, number],
          }}
          dragConfig={{
            enabled: isEditing,
            handle: '.widget-drag-handle',
          }}
          resizeConfig={{
            enabled: isEditing,
          }}
          onLayoutChange={handleLayoutChange}
          autoSize
        >
          {activeWidgets.map(widget => {
            const WidgetComponent = widget.component;
            return (
              <div key={widget.id} className={cn('relative group', isEditing && 'ring-1 ring-primary/20 rounded-xl')}>
                {isEditing && (
                  <div className="widget-drag-handle absolute top-2 right-2 z-10 cursor-grab active:cursor-grabbing bg-background/80 backdrop-blur-sm rounded-md p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
                <div className="h-full overflow-auto">
                  <WidgetSuspense>
                    <WidgetComponent />
                  </WidgetSuspense>
                </div>
              </div>
            );
          })}
        </GridLayout>
      )}

      {/* Customize Panel */}
      <DashboardCustomizePanel
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        availableWidgets={availableWidgets}
        activeWidgets={currentLayout.widgets}
        onToggleWidget={handleToggleWidget}
        savedViews={savedViews}
        onSaveView={handleSaveView}
        onDeleteView={handleDeleteView}
        onReset={handleReset}
      />
    </div>
  );
};
