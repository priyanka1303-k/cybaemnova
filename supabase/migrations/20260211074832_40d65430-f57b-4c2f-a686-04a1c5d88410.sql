
-- Add FK from tasks.owner_id to profiles for PostgREST joins
ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_owner_id_fkey
  FOREIGN KEY (owner_id) REFERENCES public.profiles(id);

-- Add FK from subtasks.assigned_to to profiles
ALTER TABLE public.subtasks
  ADD CONSTRAINT subtasks_assigned_to_profiles_fkey
  FOREIGN KEY (assigned_to) REFERENCES public.profiles(id);

-- Add FK from task_assignments.user_id to profiles
ALTER TABLE public.task_assignments
  ADD CONSTRAINT task_assignments_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id);

-- Add FK from task_activity.user_id to profiles
ALTER TABLE public.task_activity
  ADD CONSTRAINT task_activity_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id);
