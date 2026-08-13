import * as React from "react";
import { X, Check, ChevronsUpDown, Search, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  className?: string;
  onAddNew?: () => void;
  addNewLabel?: string;
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "Select items...",
  className,
  onAddNew,
  addNewLabel,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    } else {
      setSearch("");
    }
  }, [open]);

  const handleSelect = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((item) => item !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const handleRemove = (value: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selected.filter((item) => item !== value));
  };

  const handleSelectAll = () => {
    if (selected.length === options.length) {
      onChange([]);
    } else {
      onChange(options.map((o) => o.value));
    }
  };

  const filteredOptions = React.useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase().trim();
    const startsWith = options.filter((opt) => opt.label.toLowerCase().startsWith(q));
    const includes = options.filter((opt) => !opt.label.toLowerCase().startsWith(q) && opt.label.toLowerCase().includes(q));
    return [...startsWith, ...includes];
  }, [options, search]);

  const selectedLabels = selected
    .map((value) => options.find((opt) => opt.value === value)?.label)
    .filter(Boolean);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between h-auto min-h-10 text-left font-normal px-3 py-2",
            className
          )}
        >
          <div className="flex flex-wrap gap-1 items-center max-w-[90%]">
            {selected.length === 0 && (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            {selectedLabels.map((label, index) => (
              <Badge
                key={selected[index]}
                variant="secondary"
                className="mr-1 py-0.5 px-2 text-xs flex items-center gap-1"
              >
                <span className="truncate max-w-[150px]">{label}</span>
                <button
                  type="button"
                  className="ml-0.5 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 hover:bg-muted-foreground/20 p-0.5"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => handleRemove(selected[index], e)}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50 ml-2" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-0 shadow-lg z-[100]"
        align="start"
        onWheel={(e) => e.stopPropagation()}
      >
        <div className="p-2 border-b flex items-center gap-1.5 bg-muted/30">
          <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <Input
            ref={inputRef}
            className="h-7 text-xs bg-background border-none focus-visible:ring-0 focus-visible:ring-offset-0 px-1"
            placeholder="Type to filter..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
        {onAddNew && (
          <div
            onClick={() => {
              setOpen(false);
              onAddNew();
            }}
            className="px-2 py-1.5 border-b flex items-center gap-1.5 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{addNewLabel || "+ Add New"}</span>
          </div>
        )}
        {options.length > 2 && (
          <div className="px-2 py-1 border-b flex justify-between items-center text-[11px] text-muted-foreground bg-muted/10">
            <span>{selected.length} of {options.length} selected</span>
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-primary hover:underline font-medium"
            >
              {selected.length === options.length ? "Deselect All" : "Select All"}
            </button>
          </div>
        )}
        <div
          className="max-h-64 overflow-y-auto overscroll-contain p-1 touch-auto"
          onWheel={(e) => e.stopPropagation()}
        >
          {filteredOptions.length === 0 ? (
            <div className="py-3 text-center text-xs text-muted-foreground">
              No results found
            </div>
          ) : (
            filteredOptions.map((option) => {
              const isSelected = selected.includes(option.value);
              return (
                <div
                  key={option.value}
                  onClick={() => handleSelect(option.value)}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground",
                    isSelected && "bg-accent/60 font-medium"
                  )}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4 shrink-0 text-primary",
                      isSelected ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="truncate">{option.label}</span>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
