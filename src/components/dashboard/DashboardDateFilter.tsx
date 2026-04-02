import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useDashboardFilter, type DatePreset } from '@/contexts/DashboardFilterContext';

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'current_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
];

const DashboardDateFilter: React.FC = () => {
  const { preset, dateRange, setPreset, setCustomRange } = useDashboardFilter();
  const [calOpen, setCalOpen] = useState(false);
  const [tempFrom, setTempFrom] = useState<Date | undefined>(dateRange.from);
  const [tempTo, setTempTo] = useState<Date | undefined>(dateRange.to);

  const handlePresetClick = (p: DatePreset) => {
    setPreset(p);
  };

  const openCustom = () => {
    setTempFrom(dateRange.from);
    setTempTo(dateRange.to);
    setCalOpen(true);
  };

  const applyCustom = () => {
    if (tempFrom && tempTo) {
      setCustomRange(tempFrom, tempTo);
      setCalOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-card p-1 w-fit">
      {PRESETS.map(p => (
        <Button
          key={p.value}
          variant={preset === p.value ? 'default' : 'ghost'}
          size="sm"
          className={cn(
            'h-7 text-xs px-3 rounded-md transition-all',
            preset === p.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
          onClick={() => handlePresetClick(p.value)}
        >
          {p.label}
        </Button>
      ))}

      {/* Separator */}
      <div className="w-px h-5 bg-border mx-0.5" />

      {/* Custom date picker */}
      <Popover open={calOpen} onOpenChange={setCalOpen}>
        <PopoverTrigger asChild>
          <Button
            variant={preset === 'custom' ? 'default' : 'ghost'}
            size="sm"
            className={cn(
              'h-7 text-xs px-2.5 rounded-md gap-1.5 transition-all',
              preset === 'custom'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
            onClick={openCustom}
          >
            <CalendarIcon className="h-3 w-3" />
            {preset === 'custom'
              ? `${format(dateRange.from, 'dd MMM')} – ${format(dateRange.to, 'dd MMM')}`
              : 'Custom'}
            <ChevronDown className="h-3 w-3 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 border-border/60" align="end" sideOffset={8}>
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Select date range</p>
              <p className="text-[10px] text-muted-foreground">
                {tempFrom && tempTo && `${format(tempFrom, 'dd MMM yyyy')} – ${format(tempTo, 'dd MMM yyyy')}`}
              </p>
            </div>
            <div className="flex gap-3">
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">Start date</p>
                <Calendar
                  mode="single"
                  selected={tempFrom}
                  onSelect={(d) => d && setTempFrom(d)}
                  className={cn("p-2 pointer-events-auto rounded-md border border-border/40")}
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">End date</p>
                <Calendar
                  mode="single"
                  selected={tempTo}
                  onSelect={(d) => d && setTempTo(d)}
                  disabled={(d) => tempFrom ? d < tempFrom : false}
                  className={cn("p-2 pointer-events-auto rounded-md border border-border/40")}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1 border-t border-border/40">
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setCalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs" onClick={applyCustom} disabled={!tempFrom || !tempTo}>
                Apply Range
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Active date display */}
      {preset !== 'custom' && (
        <>
          <div className="w-px h-5 bg-border mx-0.5" />
          <span className="text-[10px] text-muted-foreground px-1.5 whitespace-nowrap">
            {format(dateRange.from, 'dd MMM')} – {format(dateRange.to, 'dd MMM yyyy')}
          </span>
        </>
      )}
    </div>
  );
};

export default DashboardDateFilter;
