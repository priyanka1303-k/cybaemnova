import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useDashboardFilter, type DatePreset } from '@/contexts/DashboardFilterContext';

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'current_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'custom', label: 'Custom' },
];

const DashboardDateFilter: React.FC = () => {
  const { preset, dateRange, setPreset, setCustomRange } = useDashboardFilter();
  const [calOpen, setCalOpen] = useState(false);
  const [tempFrom, setTempFrom] = useState<Date | undefined>(dateRange.from);
  const [tempTo, setTempTo] = useState<Date | undefined>(dateRange.to);

  const handlePresetClick = (p: DatePreset) => {
    if (p === 'custom') {
      setTempFrom(dateRange.from);
      setTempTo(dateRange.to);
      setCalOpen(true);
    } else {
      setPreset(p);
    }
  };

  const applyCustom = () => {
    if (tempFrom && tempTo) {
      setCustomRange(tempFrom, tempTo);
      setCalOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {PRESETS.map(p => (
        <Button
          key={p.value}
          variant={preset === p.value ? 'default' : 'outline'}
          size="sm"
          className="h-7 text-xs px-3"
          onClick={() => handlePresetClick(p.value)}
        >
          {p.label}
        </Button>
      ))}

      <Badge variant="outline" className="text-[10px] h-6 px-2 ml-1">
        <CalendarIcon className="h-3 w-3 mr-1" />
        {format(dateRange.from, 'dd MMM')} — {format(dateRange.to, 'dd MMM yyyy')}
      </Badge>

      <Popover open={calOpen} onOpenChange={setCalOpen}>
        <PopoverTrigger asChild>
          <span />
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-3 space-y-3">
            <p className="text-xs font-medium text-muted-foreground">Select date range</p>
            <div className="flex gap-2">
              <div>
                <p className="text-[10px] text-muted-foreground mb-1">From</p>
                <Calendar
                  mode="single"
                  selected={tempFrom}
                  onSelect={(d) => d && setTempFrom(d)}
                  className={cn("p-2 pointer-events-auto")}
                />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground mb-1">To</p>
                <Calendar
                  mode="single"
                  selected={tempTo}
                  onSelect={(d) => d && setTempTo(d)}
                  disabled={(d) => tempFrom ? d < tempFrom : false}
                  className={cn("p-2 pointer-events-auto")}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCalOpen(false)}>Cancel</Button>
              <Button size="sm" onClick={applyCustom} disabled={!tempFrom || !tempTo}>Apply</Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default DashboardDateFilter;
