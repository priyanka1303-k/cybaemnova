import { useMutation, useQueryClient, MutationFunction } from '@tanstack/react-query';
import { invalidateModuleCache } from '@/lib/queryCache';
import { useToast } from '@/hooks/use-toast';

interface TenantMutationOptions<TData, TVariables> {
  mutationFn: MutationFunction<TData, TVariables>;
  /** Module name from MODULE_DEPENDENCIES in queryCache.ts (e.g. 'leads', 'closures'). */
  module: string;
  /** Extra query keys to invalidate beyond the module map. */
  extraInvalidate?: readonly unknown[][];
  successMessage?: string;
  errorMessage?: string;
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (err: unknown, variables: TVariables) => void;
}

/**
 * Canonical write hook. Wraps React Query's useMutation and:
 *  - calls invalidateModuleCache on success (covers cross-entity dependencies)
 *  - surfaces a success / error toast
 *
 * For optimistic UI use `useOptimisticMutation` instead.
 */
export function useTenantMutation<TData = unknown, TVariables = void>(
  options: TenantMutationOptions<TData, TVariables>
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const {
    mutationFn,
    module,
    extraInvalidate = [],
    successMessage,
    errorMessage = 'Operation failed',
    onSuccess,
    onError,
  } = options;

  return useMutation<TData, unknown, TVariables>({
    mutationFn,
    onSuccess: (data, variables) => {
      invalidateModuleCache(queryClient, module);
      extraInvalidate.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      if (successMessage) toast({ title: successMessage });
      onSuccess?.(data, variables);
    },
    onError: (err, variables) => {
      const msg = err instanceof Error ? err.message : errorMessage;
      toast({ title: errorMessage, description: msg, variant: 'destructive' });
      onError?.(err, variables);
    },
  });
}
