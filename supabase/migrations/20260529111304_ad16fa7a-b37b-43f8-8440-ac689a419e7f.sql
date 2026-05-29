ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_linked_entity_type_check;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_linked_entity_type_check
  CHECK (linked_entity_type IS NULL OR linked_entity_type = ANY (ARRAY['client','lead','closure','delivery','prospect','contact','call_log','deal','project','work_order','meeting','visit']));