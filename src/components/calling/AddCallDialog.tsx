import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { Phone, Loader2, Play, Square, Timer } from 'lucide-react';
import { useDailyCallLogs, CALL_TYPE_LABELS, CALL_OUTCOME_LABELS, CallType, CallOutcome } from '@/hooks/useDailyCallLogs';
import { cn } from '@/lib/utils';
import { GlobalClientSelector } from '@/components/clients/GlobalClientSelector';

const callSchema = z.object({
  client_id: z.string().optional(),
  business_name: z.string().min(1, 'Business name is required'),
  contact_person: z.string().optional(),
  mobile: z.string().min(10, 'Valid mobile number required'),
  city: z.string().optional(),
  call_type: z.enum(['cold_call', 'follow_up', 'reference'] as const),
  call_outcome: z.enum(['not_reachable', 'busy', 'call_back', 'interested', 'not_interested', 'already_client'] as const),
  notes: z.string().optional(),
});

type CallFormData = z.infer<typeof callSchema>;

export interface CallPrefillData {
  entityType: 'prospect' | 'lead' | 'closure';
  entityId: string;
  businessName: string;
  mobile?: string;
  contactPerson?: string;
  city?: string;
}

interface AddCallDialogProps {
  trigger?: React.ReactNode;
  prefillData?: CallPrefillData;
  onCallAdded?: (callLog: { id: string; call_outcome: CallOutcome; business_name: string; mobile: string; city?: string; client_id?: string }) => void;
}

export const AddCallDialog: React.FC<AddCallDialogProps> = ({ trigger, prefillData, onCallAdded }) => {
  const [open, setOpen] = React.useState(false);
  const [isTimerRunning, setIsTimerRunning] = React.useState(false);
  const [callStartTime, setCallStartTime] = React.useState<Date | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  
  const { createCallLog } = useDailyCallLogs();

  const form = useForm<CallFormData>({
    resolver: zodResolver(callSchema),
    defaultValues: {
      client_id: '',
      business_name: prefillData?.businessName || '',
      contact_person: prefillData?.contactPerson || '',
      mobile: prefillData?.mobile || '',
      city: prefillData?.city || '',
      call_type: 'cold_call',
      call_outcome: 'not_reachable',
      notes: '',
    },
  });

  // Timer effect
  React.useEffect(() => {
    if (isTimerRunning && callStartTime) {
      const interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - callStartTime.getTime()) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isTimerRunning, callStartTime]);

  // Reset timer when dialog closes
  React.useEffect(() => {
    if (!open) {
      setIsTimerRunning(false);
      setCallStartTime(null);
      setElapsed(0);
    }
  }, [open]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartCall = () => {
    setCallStartTime(new Date());
    setIsTimerRunning(true);
    setElapsed(0);
  };

  const handleStopCall = () => {
    setIsTimerRunning(false);
  };

  const handleClientSelect = (clientId: string | null, clientData?: any) => {
    form.setValue('client_id', clientId || '');
    if (clientData) {
      form.setValue('business_name', clientData.business_name || '');
      form.setValue('contact_person', clientData.contact_person || '');
      form.setValue('mobile', clientData.mobile || '');
      form.setValue('city', clientData.city || '');
    }
  };

  const onSubmit = async (data: CallFormData) => {
    try {
      const endTime = new Date();
      const durationSeconds = callStartTime 
        ? Math.floor((endTime.getTime() - callStartTime.getTime()) / 1000)
        : 0;
      const durationMinutes = Math.ceil(durationSeconds / 60);

      const result = await createCallLog.mutateAsync({
        business_name: data.business_name,
        mobile: data.mobile,
        call_type: data.call_type,
        call_outcome: data.call_outcome,
        contact_person: data.contact_person,
        city: data.city,
        call_duration_seconds: durationSeconds > 0 ? durationSeconds : undefined,
        call_duration_minutes: durationMinutes > 0 ? durationMinutes : undefined,
        call_start_time: callStartTime?.toISOString(),
        call_end_time: callStartTime ? endTime.toISOString() : undefined,
        call_status: callStartTime ? 'completed' : 'idle',
        notes: data.notes,
        // Link to entity if coming from Prospect/Lead/Deal context
        prospect_id: prefillData?.entityType === 'prospect' ? prefillData.entityId : undefined,
        lead_id: prefillData?.entityType === 'lead' ? prefillData.entityId : undefined,
        closure_id: prefillData?.entityType === 'closure' ? prefillData.entityId : undefined,
      });
      
      form.reset();
      setIsTimerRunning(false);
      setCallStartTime(null);
      setElapsed(0);
      setOpen(false);
      
      // If interested, trigger conversion flow
      if (data.call_outcome === 'interested' && onCallAdded) {
        onCallAdded({
          id: result.id,
          call_outcome: result.call_outcome,
          business_name: result.business_name,
          mobile: result.mobile,
          city: result.city || undefined,
          client_id: data.client_id || undefined,
        });
      }
    } catch (error) {
      // Error handled in hook
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="lg" className="gap-2">
            <Phone className="w-5 h-5" />
            Add Call
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Log New Call
          </DialogTitle>
          <DialogDescription>Select an existing client or enter new details.</DialogDescription>
        </DialogHeader>

        {/* Timer Section */}
        <div className="flex items-center justify-center gap-4 p-4 bg-muted rounded-lg">
          {!isTimerRunning && !callStartTime && (
            <Button
              type="button"
              size="lg"
              onClick={handleStartCall}
              className="gap-2 bg-green-600 hover:bg-green-700"
            >
              <Play className="w-5 h-5" />
              Start Call
            </Button>
          )}
          
          {isTimerRunning && (
            <>
              <div className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-2xl",
                "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 animate-pulse"
              )}>
                <Timer className="w-5 h-5" />
                {formatDuration(elapsed)}
              </div>
              <Button
                type="button"
                size="lg"
                variant="destructive"
                onClick={handleStopCall}
                className="gap-2"
              >
                <Square className="w-5 h-5" />
                Stop
              </Button>
            </>
          )}

          {!isTimerRunning && callStartTime && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Timer className="w-5 h-5" />
              <span className="font-mono text-xl">{formatDuration(elapsed)}</span>
              <span className="text-sm">completed</span>
            </div>
          )}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Client Selector */}
            <FormField
              control={form.control}
              name="client_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Client (Business)</FormLabel>
                  <FormControl>
                    <GlobalClientSelector
                      value={field.value}
                      onSelect={handleClientSelect}
                      placeholder="Search or add client..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="business_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client / Business Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter business name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="contact_person"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Person</FormLabel>
                    <FormControl>
                      <Input placeholder="Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mobile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mobile *</FormLabel>
                    <FormControl>
                      <Input placeholder="Mobile number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="City" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="call_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Call Type *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                    <FormLabel>Outcome *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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

            <Button 
              type="submit" 
              className="w-full" 
              size="lg" 
              disabled={createCallLog.isPending || isTimerRunning}
            >
              {createCallLog.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isTimerRunning ? 'Stop call before saving' : 'Save Call'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
