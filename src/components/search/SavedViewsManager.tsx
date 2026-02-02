import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Bookmark, ChevronDown, Plus, Star, Trash2, Globe, User } from 'lucide-react';
import { useSavedViews, SavedView } from '@/hooks/useSavedViews';
import { useOwnershipAccess } from '@/hooks/useOwnershipAccess';

interface SavedViewsManagerProps {
  module: string;
  currentFilters: Record<string, any>;
  currentSort?: Record<string, any>;
  onApplyView: (filters: Record<string, any>, sort?: Record<string, any>) => void;
}

export const SavedViewsManager: React.FC<SavedViewsManagerProps> = ({
  module,
  currentFilters,
  currentSort,
  onApplyView,
}) => {
  const { savedViews, defaultView, createView, deleteView, setDefaultView, isCreating } = useSavedViews(module);
  const { canViewAllData } = useOwnershipAccess();
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [viewName, setViewName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [isGlobal, setIsGlobal] = useState(false);

  const handleSaveView = () => {
    if (!viewName.trim()) return;

    createView({
      viewName: viewName.trim(),
      filters: currentFilters,
      sortConfig: currentSort,
      isDefault,
      isGlobal: canViewAllData && isGlobal,
    });

    setSaveDialogOpen(false);
    setViewName('');
    setIsDefault(false);
    setIsGlobal(false);
  };

  const handleApplyView = (view: SavedView) => {
    onApplyView(view.filters, view.sort_config);
  };

  const handleDeleteView = (e: React.MouseEvent, viewId: string) => {
    e.stopPropagation();
    deleteView(viewId);
  };

  const handleToggleDefault = (e: React.MouseEvent, view: SavedView) => {
    e.stopPropagation();
    setDefaultView(view.is_default ? null : view.id);
  };

  const hasActiveFilters = Object.keys(currentFilters).length > 0;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Bookmark className="h-4 w-4" />
            Views
            {savedViews.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                {savedViews.length}
              </Badge>
            )}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {/* Save Current View */}
          {hasActiveFilters && (
            <>
              <DropdownMenuItem
                onClick={() => setSaveDialogOpen(true)}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Save Current View
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}

          {/* Saved Views List */}
          {savedViews.length > 0 ? (
            savedViews.map(view => (
              <DropdownMenuItem
                key={view.id}
                onClick={() => handleApplyView(view)}
                className="flex items-center justify-between group"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {view.is_global ? (
                    <Globe className="h-3 w-3 text-blue-500 flex-shrink-0" />
                  ) : (
                    <User className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  )}
                  <span className="truncate">{view.view_name}</span>
                </div>
                <div className="flex items-center gap-1 ml-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => handleToggleDefault(e, view)}
                  >
                    <Star
                      className={`h-3 w-3 ${
                        view.is_default ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
                      }`}
                    />
                  </Button>
                  {!view.is_global && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={(e) => handleDeleteView(e, view.id)}
                    >
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  )}
                </div>
              </DropdownMenuItem>
            ))
          ) : (
            <DropdownMenuItem disabled className="text-muted-foreground text-sm">
              No saved views
            </DropdownMenuItem>
          )}

          {/* Default View Indicator */}
          {defaultView && (
            <>
              <DropdownMenuSeparator />
              <div className="px-2 py-1.5 text-xs text-muted-foreground">
                <Star className="h-3 w-3 inline mr-1 fill-yellow-400 text-yellow-400" />
                Default: {defaultView.view_name}
              </div>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Save View Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save View</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="view-name">View Name</Label>
              <Input
                id="view-name"
                placeholder="e.g., Hot Leads This Week"
                value={viewName}
                onChange={(e) => setViewName(e.target.value)}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is-default"
                checked={isDefault}
                onCheckedChange={(checked) => setIsDefault(checked === true)}
              />
              <Label htmlFor="is-default" className="text-sm">
                Set as default view
              </Label>
            </div>

            {canViewAllData && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is-global"
                  checked={isGlobal}
                  onCheckedChange={(checked) => setIsGlobal(checked === true)}
                />
                <Label htmlFor="is-global" className="text-sm">
                  Share with all users (Global view)
                </Label>
              </div>
            )}

            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">
                This view will save your current filters:
              </p>
              <div className="flex flex-wrap gap-1 mt-2">
                {Object.entries(currentFilters).map(([key, value]) => (
                  <Badge key={key} variant="secondary" className="text-xs">
                    {key}: {String(value).substring(0, 20)}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveView} disabled={!viewName.trim() || isCreating}>
              Save View
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
