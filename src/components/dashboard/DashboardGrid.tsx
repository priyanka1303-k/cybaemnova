import React, { useState, useCallback, useMemo } from 'react';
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
  LAYOUT_VERSION,
} from './widgets/widgetRegistry';
import { DashboardCustomizePanel } from './DashboardCustomizePanel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings2, RotateCcw, Zap, GripVertical, Minimize2, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'futura_it_dashboard_layout';
const VIEWS_KEY = 'futura_it_dashboard_views';
const DENSITY_KEY = 'futura_it_dashboard_density';
const VERSION_KEY = 'futura_it_dashboard_version';

type DensityMode = 'comfortable' | 'compact';

function loadLayout(userId: string): DashboardLayout | null {
  try {
    const version = localStorage.getItem(`${VERSION_KEY}_${userId}`);
    if (version !== String(LAYOUT_VERSION)) return null; // force reset on version change
    const raw = localStorage.getItem(`${STORAGE_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveLayout(userId: string, layout: DashboardLayout) {
  localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(layout));
  localStorage.setItem(`${VERSION_KEY}_${userId}`, String(LAYOUT_VERSION));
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

function loadDensity(userId: string): DensityMode {
  try {
    return (localStorage.getItem(`${DENSITY_KEY}_${userId}`) as DensityMode) || 'comfortable';
  } catch { return 'comfortable'; }
}

function saveDensity(userId: string, mode: DensityMode) {
  localStorage.setItem(`${DENSITY_KEY}_${userId}`, mode);
}

export const DashboardGrid: React.FC = () => {
  const { role, user } = useAuth();
  const userId = user?.id || 'anon';
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1200 });

  const availableWidgets = useMemo(() => getWidgetsForRole(role), [role]);
  const defaultLayout = useMemo(() => getDefaultLayout(role), [role]);

  const [density, setDensity] = useState<DensityMode>(() => loadDensity(userId));
  const [currentLayout, setCurrentLayout] = useState<DashboardLayout>(() => {
    const saved = loadLayout(userId);
    if (saved && saved.widgets && saved.widgets.length > 0) return saved;
    return defaultLayout;
  });
  const [savedViews, setSavedViews] = useState<DashboardLayout[]>(() => loadViews(userId));
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const isCompact = density === 'compact';

  React.useEffect(() => {
    if (currentLayout.widgets.length === 0 && defaultLayout.widgets.length > 0) {
      setCurrentLayout(defaultLayout);
      saveLayout(userId, defaultLayout);
    }
  }, [role, defaultLayout]);

  const toggleDensity = useCallback(() => {
    setDensity(prev => {
      const next = prev === 'comfortable' ? 'compact' : 'comfortable';
      saveDensity(userId, next);
      return next;
    });
  }, [userId]);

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

  const cols = width >= 1024 ? 12 : width >= 768 ? 8 : width >= 480 ? 6 : 4;
  const rowHeight = isCompact ? 40 : (width < 640 ? 45 : 50);
  const margin: [number, number] = isCompact ? [6, 6] : (width < 640 ? [8, 8] : [12, 12]);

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
    <div ref={containerRef} className={cn(isCompact && 'dashboard-compact')}>
      {/* Toolbar */}
      <div className={cn('flex items-center justify-between flex-wrap gap-1.5', isCompact ? 'mb-2' : 'mb-4')}>
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className={cn(isCompact ? 'text-[10px] h-5 px-1.5' : 'text-sm')}>
            <Zap className={cn(isCompact ? 'h-2.5 w-2.5 mr-0.5' : 'h-3 w-3 mr-1')} />
            {currentLayout.name}
          </Badge>
          {savedViews.length > 0 && (
            <div className="flex gap-0.5">
              {savedViews.map(v => (
                <Button key={v.id} variant="ghost" size="sm"
                  className={cn(isCompact ? 'text-[10px] h-5 px-1.5' : 'text-xs h-7')}
                  onClick={() => handleLoadView(v)}
                >{v.name}</Button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm"
            className={cn(isCompact ? 'h-6 text-[10px] px-2' : 'h-8')}
            onClick={toggleDensity}
            title={isCompact ? 'Switch to Comfortable' : 'Switch to Compact'}
          >
            {isCompact ? <Maximize2 className="h-3 w-3 mr-1" /> : <Minimize2 className="h-3 w-3 mr-1" />}
            {isCompact ? 'Comfortable' : 'Compact'}
          </Button>
          <Button
            variant={isEditing ? 'default' : 'outline'} size="sm"
            className={cn(isCompact ? 'h-6 text-[10px] px-2' : 'h-8')}
            onClick={() => setIsEditing(!isEditing)}
          >
            <GripVertical className="h-3 w-3 mr-0.5" />
            {isEditing ? 'Lock' : 'Edit'}
          </Button>
          <Button variant="outline" size="sm"
            className={cn(isCompact ? 'h-6 text-[10px] px-2' : 'h-8')}
            onClick={() => setCustomizeOpen(true)}
          >
            <Settings2 className="h-3 w-3 mr-0.5" />
            Customize
          </Button>
          <Button variant="ghost" size="sm"
            className={cn(isCompact ? 'h-6 text-[10px] px-2' : 'h-8')}
            onClick={handleReset}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Grid */}
      {width > 0 && (
        <GridLayout
          width={width}
          layout={gridLayout}
          gridConfig={{ cols, rowHeight, margin }}
          dragConfig={{ enabled: isEditing, handle: '.widget-drag-handle' }}
          resizeConfig={{ enabled: isEditing }}
          onLayoutChange={handleLayoutChange}
          autoSize
        >
          {activeWidgets.map(widget => {
            const WidgetComponent = widget.component;
            return (
              <div key={widget.id} className={cn('relative group', isEditing && 'ring-1 ring-primary/20 rounded-lg')}>
                {isEditing && (
                  <div className="widget-drag-handle absolute top-1 right-1 z-10 cursor-grab active:cursor-grabbing bg-background/80 backdrop-blur-sm rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <GripVertical className="h-3 w-3 text-muted-foreground" />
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
