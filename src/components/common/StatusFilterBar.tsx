import React from 'react';
import { cn } from '@/lib/utils';

interface StatusFilterOption {
  value: string;
  label: string;
  count?: number;
}

interface StatusFilterBarProps {
  options: StatusFilterOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const StatusFilterBar: React.FC<StatusFilterBarProps> = ({
  options,
  value,
  onChange,
  className,
}) => {
  return (
    <div className={cn(
      "flex flex-wrap items-center gap-2 p-3 rounded-xl bg-card border",
      className
    )}>
      <div className="flex flex-wrap gap-1.5 flex-1">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap",
              value === option.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className={cn(
                "ml-1.5 text-[10px]",
                value === option.value ? "opacity-80" : "opacity-60"
              )}>
                ({option.count})
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
