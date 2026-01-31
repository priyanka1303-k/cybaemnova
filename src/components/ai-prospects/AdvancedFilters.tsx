import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Filter, 
  Save, 
  Trash2, 
  ChevronDown, 
  Star,
  Cloud,
  Shield,
  Users,
  Clock,
  Flame,
  Building2,
  Share2,
} from 'lucide-react';
import { useAIProspectFilters, FilterConfig, SavedFilter } from '@/hooks/useAIProspectFilters';

interface AdvancedFiltersProps {
  onFiltersChange: (filters: FilterConfig) => void;
}

const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({ onFiltersChange }) => {
  const {
    currentFilters,
    setCurrentFilters,
    savedFilters,
    saveFilter,
    isSaving,
    deleteFilter,
    applyFilter,
    clearFilters,
    presetFilters,
  } = useAIProspectFilters();

  const [isExpanded, setIsExpanded] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [filterDescription, setFilterDescription] = useState('');
  const [isShared, setIsShared] = useState(false);

  const handleFilterChange = (key: keyof FilterConfig, value: unknown) => {
    const newFilters = { ...currentFilters, [key]: value === '' || value === 'all' ? undefined : value };
    setCurrentFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleClear = () => {
    clearFilters();
    onFiltersChange({});
  };

  const handleSave = () => {
    if (!filterName.trim()) return;
    saveFilter({
      name: filterName,
      description: filterDescription,
      config: currentFilters,
      isShared,
    });
    setShowSaveDialog(false);
    setFilterName('');
    setFilterDescription('');
  };

  const handleApplyPreset = (preset: { name: string; config: FilterConfig }) => {
    setCurrentFilters(preset.config);
    onFiltersChange(preset.config);
  };

  const handleApplySaved = (filter: SavedFilter) => {
    applyFilter(filter);
    onFiltersChange(filter.filter_config);
  };

  const activeFilterCount = Object.values(currentFilters).filter(v => v !== undefined && v !== '').length;

  return (
    <Card className="mb-4">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Advanced Filters
            {activeFilterCount > 0 && (
              <Badge variant="secondary">{activeFilterCount} active</Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <>
                <Button variant="outline" size="sm" onClick={handleClear}>
                  Clear All
                </Button>
                <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Save className="w-4 h-4 mr-1" />
                      Save Filter
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Save Current Filter</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div>
                        <Label>Filter Name</Label>
                        <Input 
                          value={filterName} 
                          onChange={(e) => setFilterName(e.target.value)}
                          placeholder="e.g., Hot SME Leads"
                        />
                      </div>
                      <div>
                        <Label>Description (optional)</Label>
                        <Input 
                          value={filterDescription} 
                          onChange={(e) => setFilterDescription(e.target.value)}
                          placeholder="Describe this filter..."
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch checked={isShared} onCheckedChange={setIsShared} />
                        <Label>Share with team</Label>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowSaveDialog(false)}>Cancel</Button>
                      <Button onClick={handleSave} disabled={isSaving || !filterName.trim()}>
                        {isSaving ? 'Saving...' : 'Save Filter'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}
            <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm">
                  <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
            </Collapsible>
          </div>
        </div>
      </CardHeader>

      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleContent>
          <CardContent className="pt-0 space-y-4">
            {/* Quick Preset Buttons */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-muted-foreground mr-2">Quick:</span>
              {Object.entries(presetFilters).map(([key, preset]) => (
                <Button 
                  key={key}
                  variant="outline" 
                  size="sm"
                  onClick={() => handleApplyPreset(preset)}
                  className="text-xs"
                >
                  {key === 'hotLeadsOnly' && <Flame className="w-3 h-3 mr-1 text-orange-500" />}
                  {key === 'cloudDevOpsNeeds' && <Cloud className="w-3 h-3 mr-1 text-blue-500" />}
                  {key === 'smeTarget' && <Building2 className="w-3 h-3 mr-1" />}
                  {key === 'activeRecently' && <Clock className="w-3 h-3 mr-1 text-green-500" />}
                  {key === 'securityConcerns' && <Shield className="w-3 h-3 mr-1 text-red-500" />}
                  {preset.name}
                </Button>
              ))}
            </div>

            <Separator />

            {/* Saved Filters */}
            {savedFilters && savedFilters.length > 0 && (
              <>
                <div>
                  <Label className="text-sm font-medium mb-2 block">Saved Filters</Label>
                  <div className="flex flex-wrap gap-2">
                    {savedFilters.slice(0, 5).map((filter) => (
                      <Button
                        key={filter.id}
                        variant="outline"
                        size="sm"
                        className="text-xs group"
                        onClick={() => handleApplySaved(filter)}
                      >
                        {filter.is_shared && <Share2 className="w-3 h-3 mr-1" />}
                        <Star className="w-3 h-3 mr-1 text-amber-500" />
                        {filter.filter_name}
                        <button
                          className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => { e.stopPropagation(); deleteFilter(filter.id); }}
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </button>
                      </Button>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Filter Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Lead Classification */}
              <div>
                <Label className="text-xs">Classification</Label>
                <Select
                  value={currentFilters.leadClassification || 'all'}
                  onValueChange={(v) => handleFilterChange('leadClassification', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="hot">🔥 Hot (80+)</SelectItem>
                    <SelectItem value="warm">🌡️ Warm (50-79)</SelectItem>
                    <SelectItem value="cold">❄️ Cold (&lt;50)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Intent Level */}
              <div>
                <Label className="text-xs">Intent Level</Label>
                <Select
                  value={currentFilters.intentLevel || 'all'}
                  onValueChange={(v) => handleFilterChange('intentLevel', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="high">High Intent</SelectItem>
                    <SelectItem value="medium">Medium Intent</SelectItem>
                    <SelectItem value="low">Low Intent</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Employee Size */}
              <div>
                <Label className="text-xs">Employee Size</Label>
                <div className="flex gap-1">
                  <Input
                    type="number"
                    placeholder="Min"
                    className="w-16 text-xs"
                    value={currentFilters.employeeSizeMin || ''}
                    onChange={(e) => handleFilterChange('employeeSizeMin', e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                  <span className="text-muted-foreground self-center">-</span>
                  <Input
                    type="number"
                    placeholder="Max"
                    className="w-16 text-xs"
                    value={currentFilters.employeeSizeMax || ''}
                    onChange={(e) => handleFilterChange('employeeSizeMax', e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </div>
              </div>

              {/* Company Type */}
              <div>
                <Label className="text-xs">Company Type</Label>
                <Select
                  value={currentFilters.companyType || 'all'}
                  onValueChange={(v) => handleFilterChange('companyType', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="startup">Startup</SelectItem>
                    <SelectItem value="sme">SME</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                    <SelectItem value="agency">Agency</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Cloud Platform */}
              <div>
                <Label className="text-xs">Cloud Platform</Label>
                <Select
                  value={currentFilters.detectedCloudPlatform || 'all'}
                  onValueChange={(v) => handleFilterChange('detectedCloudPlatform', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any</SelectItem>
                    <SelectItem value="AWS">AWS</SelectItem>
                    <SelectItem value="Azure">Azure</SelectItem>
                    <SelectItem value="GCP">Google Cloud</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Signal Category */}
              <div>
                <Label className="text-xs">IT Signal Type</Label>
                <Select
                  value={currentFilters.signalCategory || 'all'}
                  onValueChange={(v) => handleFilterChange('signalCategory', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Signals</SelectItem>
                    <SelectItem value="job_posting">Job Posting</SelectItem>
                    <SelectItem value="tech_adoption">Tech Adoption</SelectItem>
                    <SelectItem value="funding">Funding</SelectItem>
                    <SelectItem value="expansion">Expansion</SelectItem>
                    <SelectItem value="migration">Migration</SelectItem>
                    <SelectItem value="security">Security</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Activity Within */}
              <div>
                <Label className="text-xs">Activity Within</Label>
                <Select
                  value={currentFilters.activityWithinDays?.toString() || 'all'}
                  onValueChange={(v) => handleFilterChange('activityWithinDays', v === 'all' ? undefined : parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any time</SelectItem>
                    <SelectItem value="7">Last 7 days</SelectItem>
                    <SelectItem value="14">Last 14 days</SelectItem>
                    <SelectItem value="30">Last 30 days</SelectItem>
                    <SelectItem value="60">Last 60 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Location */}
              <div>
                <Label className="text-xs">Location</Label>
                <Input
                  placeholder="City or Country"
                  value={currentFilters.city || currentFilters.country || ''}
                  onChange={(e) => handleFilterChange('city', e.target.value)}
                />
              </div>
            </div>

            {/* Boolean Filters */}
            <div className="flex flex-wrap gap-4 pt-2">
              <div className="flex items-center gap-2">
                <Switch
                  checked={currentFilters.callImmediately || false}
                  onCheckedChange={(v) => handleFilterChange('callImmediately', v)}
                />
                <Label className="text-sm">🔥 Call Immediately</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={currentFilters.hasSecurityConcern || false}
                  onCheckedChange={(v) => handleFilterChange('hasSecurityConcern', v)}
                />
                <Label className="text-sm">🛡️ Security Concern</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={currentFilters.isOutsourcingFriendly || false}
                  onCheckedChange={(v) => handleFilterChange('isOutsourcingFriendly', v)}
                />
                <Label className="text-sm">🌍 Outsourcing Friendly</Label>
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

export default AdvancedFilters;
