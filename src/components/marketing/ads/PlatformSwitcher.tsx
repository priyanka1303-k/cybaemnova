import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PLATFORMS, AdPlatform } from './types';
import { cn } from '@/lib/utils';

interface Props {
  active: AdPlatform;
  basePath?: string;
}

const PlatformSwitcher: React.FC<Props> = ({ active, basePath = '/marketing/ads' }) => {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin border-b border-border/60">
      {PLATFORMS.map((p) => {
        const isActive = p.id === active;
        return (
          <button
            key={p.id}
            onClick={() => p.available && navigate(`${basePath}/${p.id}`)}
            disabled={!p.available}
            className={cn(
              'relative px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
              isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              !p.available && 'opacity-50 cursor-not-allowed',
            )}
          >
            <span className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              {p.short}
              {!p.available && (
                <span className="text-[10px] font-normal text-muted-foreground/70 border border-border rounded px-1 ml-1">
                  Soon
                </span>
              )}
            </span>
            {isActive && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-t" />
            )}
          </button>
        );
      })}
    </div>
  );
};

export default PlatformSwitcher;
