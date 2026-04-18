-- Re-grant table privileges to authenticated role for notes module.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes_folders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.note_comments TO authenticated;
GRANT SELECT, INSERT ON public.note_versions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.note_mentions TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.folder_shares TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.note_shares TO authenticated;

-- Ensure default privileges so future tables also get granted
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;