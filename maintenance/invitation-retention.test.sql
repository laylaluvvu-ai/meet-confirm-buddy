-- Read-only boundary tests for the predicate used by invitation-retention.sql.
-- Every row must pass. A missing event date must never qualify for deletion.
WITH cases(name, event_date, expected) AS (
  VALUES
    ('older event is deleted', now() - interval '31 days', true),
    ('exactly 30 days is deleted', now() - interval '30 days', true),
    ('less than 30 days is retained', now() - interval '30 days' + interval '1 second', false),
    ('future event is retained', now() + interval '1 day', false),
    ('undated event is retained', NULL::timestamptz, false)
)
SELECT name,
  ((event_date IS NOT NULL AND event_date <= now() - interval '30 days') IS NOT DISTINCT FROM expected) AS passed
FROM cases;