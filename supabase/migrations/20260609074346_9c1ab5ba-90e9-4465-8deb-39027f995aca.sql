
DO $$
DECLARE
  existing_id bigint;
BEGIN
  SELECT jobid INTO existing_id FROM cron.job WHERE jobname = 'itsm-scheduled-jobs';
  IF existing_id IS NOT NULL THEN
    PERFORM cron.unschedule(existing_id);
  END IF;
END $$;

SELECT cron.schedule(
  'itsm-scheduled-jobs',
  '*/15 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://pkwlgywowvyztnbsvjff.supabase.co/functions/v1/itsm-scheduled-jobs',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
