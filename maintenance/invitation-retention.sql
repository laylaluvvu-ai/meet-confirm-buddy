-- Run once to register/update the daily job (UTC). Re-running the named job is safe.
-- Only invitations are removed; events, accounts and stored image files are retained.
SELECT cron.schedule(
  'delete-invitations-30-days-after-event',
  '41 1 * * *',
  $job$
  DELETE FROM public.invitations AS invitation
  USING public.events AS event
  WHERE invitation.event_id = event.id
    AND event.event_date IS NOT NULL
    AND event.event_date <= now() - interval '30 days';
  $job$
);