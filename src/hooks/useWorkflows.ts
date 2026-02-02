import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type WorkflowTriggerType = 
  | 'lead_becomes_hot'
  | 'new_intent_signal'
  | 'job_change_detected'
  | 'website_visit_threshold'
  | 'form_abandoned'
  | 'prospect_created'
  | 'lead_status_changed'
  | 'manual';

export type WorkflowActionType =
  | 'assign_lead'
  | 'send_email'
  | 'send_whatsapp'
  | 'create_task'
  | 'notify_manager'
  | 'start_sequence'
  | 'trigger_research'
  | 'update_score'
  | 'add_tag';

export interface WorkflowNode {
  id: string;
  type: 'trigger' | 'condition' | 'action';
  data: {
    label: string;
    triggerType?: WorkflowTriggerType;
    actionType?: WorkflowActionType;
    config?: Record<string, unknown>;
  };
  position: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface Workflow {
  id: string;
  workflow_name: string;
  description: string | null;
  status: 'draft' | 'active' | 'paused' | 'archived';
  trigger_type: string;
  trigger_config: Record<string, unknown>;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  last_triggered_at: string | null;
  trigger_count: number;
  created_by: string | null;
  assigned_roles: string[];
  is_system_default: boolean;
  created_at: string;
  updated_at: string;
}

export const TRIGGER_TYPES: Record<WorkflowTriggerType, { label: string; description: string }> = {
  lead_becomes_hot: { label: 'Lead Becomes HOT', description: 'When a prospect score reaches 80+' },
  new_intent_signal: { label: 'New Intent Signal', description: 'When a new buying signal is detected' },
  job_change_detected: { label: 'Job Change Detected', description: 'When a decision maker changes role' },
  website_visit_threshold: { label: 'Website Visit Threshold', description: 'When visits exceed threshold' },
  form_abandoned: { label: 'Form Abandoned', description: 'When a form is started but not submitted' },
  prospect_created: { label: 'Prospect Created', description: 'When a new prospect is added' },
  lead_status_changed: { label: 'Lead Status Changed', description: 'When lead status is updated' },
  manual: { label: 'Manual Trigger', description: 'Triggered manually by user' },
};

export const ACTION_TYPES: Record<WorkflowActionType, { label: string; description: string }> = {
  assign_lead: { label: 'Assign Lead', description: 'Assign to sales executive' },
  send_email: { label: 'Send Email', description: 'Send automated email' },
  send_whatsapp: { label: 'Send WhatsApp', description: 'Send WhatsApp message' },
  create_task: { label: 'Create Task', description: 'Create follow-up task' },
  notify_manager: { label: 'Notify Manager', description: 'Send notification to manager' },
  start_sequence: { label: 'Start Sequence', description: 'Enroll in outreach sequence' },
  trigger_research: { label: 'Trigger AI Research', description: 'Start AI company research' },
  update_score: { label: 'Update Score', description: 'Modify lead score' },
  add_tag: { label: 'Add Tag', description: 'Add tag to prospect' },
};

export const useWorkflows = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all workflows
  const { data: workflows, isLoading } = useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_workflows')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(wf => ({
        ...wf,
        status: wf.status as 'draft' | 'active' | 'paused' | 'archived',
        nodes: (wf.nodes || []) as unknown as WorkflowNode[],
        edges: (wf.edges || []) as unknown as WorkflowEdge[],
        trigger_config: wf.trigger_config as Record<string, unknown>,
      })) as Workflow[];
    },
  });

  // Create workflow
  const createWorkflow = useMutation({
    mutationFn: async (workflow: Partial<Workflow>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Cast to any to bypass strict Json typing for JSONB fields
      const { data, error } = await (supabase
        .from('ai_workflows') as any)
        .insert([{
          workflow_name: workflow.workflow_name || 'Untitled Workflow',
          description: workflow.description,
          status: workflow.status || 'draft',
          trigger_type: workflow.trigger_type || 'manual',
          trigger_config: workflow.trigger_config || {},
          nodes: workflow.nodes || [],
          edges: workflow.edges || [],
          assigned_roles: workflow.assigned_roles || [],
          created_by: user.id,
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast({ title: 'Workflow created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create workflow', description: error.message, variant: 'destructive' });
    },
  });

  // Update workflow
  const updateWorkflow = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Workflow> & { id: string }) => {
      const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (updates.workflow_name) updateData.workflow_name = updates.workflow_name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.status) updateData.status = updates.status;
      if (updates.trigger_type) updateData.trigger_type = updates.trigger_type;
      if (updates.trigger_config) updateData.trigger_config = updates.trigger_config;
      if (updates.nodes) updateData.nodes = updates.nodes as unknown as Record<string, unknown>[];
      if (updates.edges) updateData.edges = updates.edges as unknown as Record<string, unknown>[];
      if (updates.assigned_roles) updateData.assigned_roles = updates.assigned_roles;
      
      const { data, error } = await supabase
        .from('ai_workflows')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast({ title: 'Workflow updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update workflow', description: error.message, variant: 'destructive' });
    },
  });

  // Delete workflow
  const deleteWorkflow = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ai_workflows')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast({ title: 'Workflow deleted' });
    },
  });

  // Toggle workflow status
  const toggleWorkflow = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'paused' }) => {
      const { data, error } = await supabase
        .from('ai_workflows')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast({ title: `Workflow ${data.status === 'active' ? 'activated' : 'paused'}` });
    },
  });

  return {
    workflows: workflows || [],
    isLoading,
    createWorkflow: createWorkflow.mutate,
    updateWorkflow: updateWorkflow.mutate,
    deleteWorkflow: deleteWorkflow.mutate,
    toggleWorkflow: toggleWorkflow.mutate,
    isCreating: createWorkflow.isPending,
    isUpdating: updateWorkflow.isPending,
  };
};

// Workflow execution hook
export const useWorkflowExecutions = (workflowId?: string) => {
  const { data: executions, isLoading } = useQuery({
    queryKey: ['workflow-executions', workflowId],
    queryFn: async () => {
      let query = supabase
        .from('ai_workflow_executions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (workflowId) {
        query = query.eq('workflow_id', workflowId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  return {
    executions: executions || [],
    isLoading,
  };
};
