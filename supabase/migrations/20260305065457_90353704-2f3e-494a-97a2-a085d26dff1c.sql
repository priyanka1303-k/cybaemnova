
-- Add new values to quotation_status enum
ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'pending_approval';
ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'in_review';
ALTER TYPE public.quotation_status ADD VALUE IF NOT EXISTS 'sent_to_client';

-- Add dependency_task_id to tasks table for task dependency tracking
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS dependency_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS dependency_status TEXT DEFAULT NULL;

COMMENT ON COLUMN public.tasks.dependency_task_id IS 'Reference to a task that must be completed before this task can proceed';
COMMENT ON COLUMN public.tasks.dependency_status IS 'Status condition required on the dependency task (e.g. done) before this task is unblocked';
