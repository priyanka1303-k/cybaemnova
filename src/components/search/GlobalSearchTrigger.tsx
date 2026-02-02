import React from 'react';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';
import { useGlobalSearchContext } from '@/contexts/GlobalSearchContext';

export const GlobalSearchTrigger: React.FC = () => {
  const { open } = useGlobalSearchContext();

  return (
    <Button
      variant="outline"
      className="relative h-9 w-9 sm:w-64 sm:justify-start sm:px-3 sm:py-2"
      onClick={open}
    >
      <Search className="h-4 w-4 sm:mr-2" />
      <span className="hidden sm:inline-flex text-muted-foreground">
        Search...
      </span>
      <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
        <span className="text-xs">⌘</span>K
      </kbd>
    </Button>
  );
};
