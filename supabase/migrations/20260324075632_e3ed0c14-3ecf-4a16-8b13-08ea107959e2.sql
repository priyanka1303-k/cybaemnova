
ALTER TABLE public.tasks 
  ADD COLUMN IF NOT EXISTS work_order_id uuid REFERENCES public.work_orders(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_work_order_id ON public.tasks(work_order_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_linked_project_id ON public.work_orders(linked_project_id);
