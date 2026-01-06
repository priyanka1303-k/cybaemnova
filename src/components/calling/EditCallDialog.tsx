import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Edit, AlertCircle } from 'lucide-react';
import { useDailyCallLogs, DailyCallLog, CALL_TYPE_LABELS, CALL_OUTCOME_LABELS, CallType, CallOutcome } from '@/hooks/useDailyCallLogs';
import { Alert, AlertDescription } from '@/components/ui/alert';

const editCallSchema = z.object({
  call_type: z.enum(['cold_call', 'follow_up', 'reference'] as const),
  call_outcome: z.enum(['not_reachable', 'busy', 'call_back', 'interested', 'not_interested', 'already_client'] as const),
  notes: z.string().optional(),
});

type EditCallFormData = z.infer<typeof editCallSchema>;

interface EditCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callLog: DailyCallLog;
}

export const EditCallDialog: React.FC<EditCallDialogProps> = ({
  open,
  onOpenChange,
  callLog,
}) => {
  const [permissionError, setPermissionError] = React.useState<string | null>(null);
  const [isChecking, setIsChecking] = React.useState(true);
  
  const { updateCallLog, checkEditPermission } = useDailyCallLogs();

  const form = useForm<EditCallFormData>({
    resolver: zodResolver(editCallSchema),
    defaultValues: {
      call_type: callLog.call_type,
      call_outcome: callLog.call_outcome,
      notes: callLog.notes || '',
    },
  });

  // Check permission when dialog opens
  React.useEffect(() => {
    const checkPermission = async () => {
      if (!open) return;
      
      setIsChecking(true);
      setPermissionError(null);
      
      try {
        const result = await checkEditPermission(callLog.id);
        if (!result.allowed) {
          setPermissionError(result.reason);
        }
      } finally {
        setIsChecking(false);
      }
    };

    checkPermission();
  }, [open, callLog.id, checkEditPermission]);

  // Reset form when callLog changes
  React.useEffect(() => {
    form.reset({
      call_type: callLog.call_type,
      call_outcome: callLog.call_outcome,
      notes: callLog.notes || '',
    });
  }, [callLog, form]);

  const onSubmit = async (data: EditCallFormData) => {
    try {
      await updateCallLog.mutateAsync({
        id: callLog.id,
        ...data,
      });
      onOpenChange(false);
    } catch {
      // Error handled in hook
    }
  };

  const isConverted = callLog.conversion_status !== 'pending';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5" />
            Edit Call Log
          </DialogTitle>
        </DialogHeader>

        {isChecking && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking permissions...
          </div>
        )}

        {permissionError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{permissionError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2 p-3 bg-muted rounded-lg">
          <p className="text-sm font-medium">{callLog.business_name}</p>
          <p className="text-sm text-muted-foreground">{callLog.mobile}</p>
        </div>

        {!permissionError && !isChecking && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="call_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Call Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(Object.entries(CALL_TYPE_LABELS) as [CallType, string][]).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="call_outcome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outcome</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                      disabled={isConverted}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(Object.entries(CALL_OUTCOME_LABELS) as [CallOutcome, string][]).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {isConverted && (
                      <p className="text-xs text-muted-foreground">
                        Outcome cannot be changed after conversion
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Call notes..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1" 
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1" 
                  disabled={updateCallLog.isPending}
                >
                  {updateCallLog.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </form>
          </Form>
        )}

        {permissionError && (
          <Button 
            variant="outline" 
            className="w-full" 
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
};
