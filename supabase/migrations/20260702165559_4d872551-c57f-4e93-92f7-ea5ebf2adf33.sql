ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS module_type text;
CREATE INDEX IF NOT EXISTS idx_tasks_module_type ON public.tasks(module_type);