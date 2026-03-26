import { useState, useCallback, useRef } from 'react';
import { useMutation, useQueryClient, MutationFunction } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed';

interface OptimisticMutationOptions<TData, TVariables> {
  mutationFn: MutationFunction<TData, TVariables>;
  queryKey: string[];
  /** Build optimistic data to set in cache before API call */
  optimisticUpdate?: (variables: TVariables, oldData: any) => any;
  /** Number of retry attempts on failure (default: 3) */
  retryCount?: number;
  /** Delay between retries in ms (default: 1000, doubles each attempt) */
  retryDelay?: number;
  successMessage?: string;
  errorMessage?: string;
  /** Additional query keys to invalidate on success */
  invalidateKeys?: string[][];
  onSuccess?: (data: TData) => void;
}

export const useOptimisticMutation = <TData = any, TVariables = any>(
  options: OptimisticMutationOptions<TData, TVariables>
) => {
  const {
    mutationFn,
    queryKey,
    optimisticUpdate,
    retryCount = 3,
    retryDelay = 1000,
    successMessage,
    errorMessage = 'Operation failed',
    invalidateKeys = [],
    onSuccess: onSuccessCallback,
  } = options;

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const savedTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const lastVariablesRef = useRef<TVariables | null>(null);

  const mutation = useMutation({
    mutationFn: async (variables: TVariables) => {
      let lastError: Error | null = null;
      for (let attempt = 0; attempt <= retryCount; attempt++) {
        try {
          return await mutationFn(variables);
        } catch (err: any) {
          lastError = err;
          if (attempt < retryCount) {
            await new Promise(r => setTimeout(r, retryDelay * Math.pow(2, attempt)));
          }
        }
      }
      throw lastError;
    },
    onMutate: async (variables) => {
      setSaveStatus('saving');
      lastVariablesRef.current = variables;

      if (optimisticUpdate) {
        await queryClient.cancelQueries({ queryKey });
        const previousData = queryClient.getQueryData(queryKey);
        queryClient.setQueryData(queryKey, (old: any) => optimisticUpdate(variables, old));
        return { previousData };
      }
      return {};
    },
    onSuccess: (data) => {
      setSaveStatus('saved');
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaveStatus('idle'), 2500);

      queryClient.invalidateQueries({ queryKey });
      invalidateKeys.forEach(key => queryClient.invalidateQueries({ queryKey: key }));

      if (successMessage) {
        toast({ title: successMessage });
      }
      onSuccessCallback?.(data);
    },
    onError: (error: Error, _variables, context: any) => {
      setSaveStatus('failed');
      if (context?.previousData) {
        queryClient.setQueryData(queryKey, context.previousData);
      }
      toast({
        title: errorMessage,
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const retry = useCallback(() => {
    if (lastVariablesRef.current && saveStatus === 'failed') {
      mutation.mutate(lastVariablesRef.current);
    }
  }, [mutation, saveStatus]);

  return {
    mutate: mutation.mutate,
    mutateAsync: mutation.mutateAsync,
    saveStatus,
    isLoading: mutation.isPending,
    retry,
    reset: () => setSaveStatus('idle'),
  };
};
