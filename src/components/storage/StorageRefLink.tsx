import { ReactNode, useCallback, useState } from 'react';
import { resolveStorageRef } from '@/lib/storage/signedUrl';
import { useToast } from '@/hooks/use-toast';

interface StorageRefLinkProps {
  /** Absolute URL (legacy) or `bucket/path` reference. */
  storageRef: string | null | undefined;
  className?: string;
  children: ReactNode;
}

/**
 * Opens a private-bucket file by minting a short-lived signed URL on click.
 * Absolute URLs are opened directly.
 */
export const StorageRefLink = ({ storageRef, className, children }: StorageRefLinkProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleOpen = useCallback(async () => {
    if (!storageRef || loading) return;
    setLoading(true);
    try {
      const url = await resolveStorageRef(storageRef);
      if (!url) {
        toast({
          title: 'Unable to open file',
          description: 'You may not have permission to view this file.',
          variant: 'destructive',
        });
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    } finally {
      setLoading(false);
    }
  }, [storageRef, loading, toast]);

  return (
    <button type="button" onClick={handleOpen} disabled={loading} className={className}>
      {children}
    </button>
  );
};
