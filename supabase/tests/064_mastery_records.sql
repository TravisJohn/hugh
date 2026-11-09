-- DESTRUCTIVE FIXTURE SETUP: run ONLY in an empty disposable PostgreSQL database
-- named hugh_064_mastery_records_test. Both tenants use synthetic UUIDs. No
-- production connection is needed or permitted.
\set ON_ERROR_STOP on
DO $$ BEGIN
  IF current_database() <> 'hugh_064_mastery_records_test' THEN
    RAISE EXCEPTION 'This fixture requires the disposable hugh_064_mastery_records_test database';
  END IF;
END $$;

-- Roles are shared by every database in the cluster; CI runs several fixtures.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role BYPASSRLS; END IF;
END $$;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
  $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
-- Supabase's default: every role gets every table. This is what 063 refuses.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

-- CI's Postgres has no pg_cron. 063 schedules its expiry job, so it needs a stand-in.
CREATE SCHEMA cron;
CREATE TABLE cron.job (jobname text PRIMARY KEY, schedule text NOT NULL, command text NOT NULL);
CREATE FUNCTION cron.schedule(job_name text, schedule text, command text) RETURNS bigint
  LANGUAGE sql AS $$
    INSERT INTO cron.job VALUES (job_name, schedule, command)
    ON CONFLICT (jobname) DO UPDATE SET schedule = EXCLUDED.schedule, command = EXCLUDED.command;
    SELECT 1::bigint;
  $$;

\ir ../migrations/005_tracker.sql
\ir ../migrations/011_milestone_review.sql

INSERT INTO auth.users VALUES
 ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222');
INSERT INTO tracks (id, user_id, title, topic_description)
 SELECT id, id, 'Synthetic track', 'Synthetic' FROM auth.users;
INSERT INTO milestones (id, track_id, title, summary)
 SELECT id, id, 'Synthetic card', 'Synthetic' FROM auth.users;

\ir ../migrations/063_mastery_sessions.sql
-- A session from before 064, which must still be valid after it.
INSERT INTO mastery_sessions (id, user_id, milestone_id, topic_refs) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111',
   '11111111-1111-4111-8111-111111111111', ARRAY['vif:1', 'vif:2']);

\ir ../migrations/064_mastery_records.sql
-- Re-running is harmless: every statement is IF NOT EXISTS or guarded.
\ir ../migrations/064_mastery_records.sql

CREATE FUNCTION pg_temp.assert_true(ok boolean, label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', label; END IF;
  RAISE NOTICE 'PASS: %', label;
END $$;

CREATE FUNCTION pg_temp.refused(statement text, label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: %', label;
    RETURN;
  END;
  RAISE EXCEPTION 'FAIL: %', label;
END $$;

SELECT pg_temp.assert_true(record_covered IS NULL AND card_topic_count IS NULL,
  'a session from before 064 is untouched and still valid')
  FROM mastery_sessions WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

-- Still closed to learners, new columns included.
SELECT pg_temp.assert_true(relrowsecurity, 'mastery_sessions still has RLS enabled')
  FROM pg_class WHERE oid = 'public.mastery_sessions'::regclass;
SELECT pg_temp.assert_true(
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'mastery_sessions'),
  'still no policy exposes a session to anyone');
SELECT pg_temp.assert_true(NOT has_column_privilege(r, 'public.mastery_sessions', c, p), r || ' has no ' || p || ' on ' || c)
  FROM unnest(ARRAY['authenticated', 'anon']) AS r,
       unnest(ARRAY['record_covered', 'card_topic_count']) AS c,
       unnest(ARRAY['SELECT', 'INSERT', 'UPDATE']) AS p;
SELECT pg_temp.assert_true(has_column_privilege('service_role', 'public.mastery_sessions', c, p), 'service_role keeps ' || p || ' on ' || c)
  FROM unnest(ARRAY['record_covered', 'card_topic_count']) AS c,
       unnest(ARRAY['SELECT', 'INSERT', 'UPDATE']) AS p;

-- The server holds a spot check: a draw from what the record showed.
SET ROLE service_role;
INSERT INTO mastery_sessions (id, user_id, milestone_id, topic_refs, record_covered, card_topic_count) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111',
   '11111111-1111-4111-8111-111111111111', ARRAY['vif:1', 'vif:3'], ARRAY['vif:1', 'vif:2', 'vif:3'], 4);
SELECT pg_temp.assert_true(EXISTS (SELECT 1 FROM mastery_sessions WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'a spot check drawn from its record is stored');
SELECT pg_temp.refused(
  $q$ INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, record_covered, card_topic_count)
      VALUES ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
              ARRAY['vif:4'], ARRAY['vif:1', 'vif:2'], 4) $q$,
  'a spot check cannot ask about a topic the record did not show');
SELECT pg_temp.refused(
  $q$ INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, record_covered)
      VALUES ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
              ARRAY['vif:1'], ARRAY['vif:1']) $q$,
  'a record with no card size cannot be stored, so its score could not be worked out');
SELECT pg_temp.refused(
  $q$ INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, card_topic_count)
      VALUES ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
              ARRAY['vif:1'], 4) $q$,
  'a card size with no record cannot be stored');
SELECT pg_temp.refused(
  $q$ INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, record_covered, card_topic_count)
      VALUES ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
              ARRAY['vif:1'], ARRAY['vif:1', 'vif:2', 'vif:3'], 2) $q$,
  'a record cannot show more topics than its card has');
SELECT pg_temp.refused(
  $q$ UPDATE mastery_sessions SET topic_refs = ARRAY['vif:4']
      WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' $q$,
  'a stored spot check cannot be redrawn outside its record');

-- One live draw per card: a second, while the first is open, is refused.
DO $$ BEGIN
  BEGIN
    INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, record_covered, card_topic_count)
      VALUES ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
              ARRAY['vif:2'], ARRAY['vif:1', 'vif:2', 'vif:3'], 4);
    RAISE EXCEPTION 'FAIL: a second live spot check was stored beside the first';
  EXCEPTION WHEN unique_violation THEN RAISE NOTICE 'PASS: a second live spot check on the same card is refused'; END;
END $$;
INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, record_covered, card_topic_count) VALUES
  ('22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', ARRAY['vif:1'], ARRAY['vif:1'], 1);
SELECT pg_temp.assert_true(
  (SELECT count(*) FROM mastery_sessions WHERE finished_at IS NULL AND record_covered IS NOT NULL) = 2,
  'another learner''s live spot check does not count against this one');
INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs) VALUES
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', ARRAY['vif:1']);
SELECT pg_temp.assert_true(
  (SELECT count(*) FROM mastery_sessions WHERE user_id = '11111111-1111-4111-8111-111111111111' AND finished_at IS NULL) = 3,
  'Hugh''s own sessions are not limited by a live spot check');
-- Closing the live one is what lets the next record draw again.
UPDATE mastery_sessions SET finished_at = now() WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
INSERT INTO mastery_sessions (id, user_id, milestone_id, topic_refs, record_covered, card_topic_count) VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111',
   '11111111-1111-4111-8111-111111111111', ARRAY['vif:2'], ARRAY['vif:1', 'vif:2', 'vif:3'], 4);
SELECT pg_temp.assert_true(EXISTS (SELECT 1 FROM mastery_sessions WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'once the live spot check is closed, a new one can be drawn');
RESET ROLE;

-- The learner whose spot check it is can neither read the draw nor change what their record showed.
SET ROLE authenticated;
SET request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
DO $$ BEGIN
  BEGIN
    PERFORM topic_refs FROM mastery_sessions WHERE user_id = auth.uid();
    RAISE EXCEPTION 'FAIL: learner read their spot check draw';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: a learner cannot read their spot check draw'; END;
  BEGIN
    UPDATE mastery_sessions SET record_covered = ARRAY['vif:1', 'vif:2', 'vif:3', 'vif:4'];
    RAISE EXCEPTION 'FAIL: learner widened their record';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: a learner cannot widen what their record showed'; END;
  BEGIN
    INSERT INTO mastery_sessions (user_id, milestone_id, topic_refs, covered, record_covered, card_topic_count)
      VALUES (auth.uid(), auth.uid(), ARRAY['vif:1'], ARRAY['vif:1'], ARRAY['vif:1'], 1);
    RAISE EXCEPTION 'FAIL: learner planted a confirmed spot check';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: a learner cannot plant a spot check'; END;
END $$;
RESET ROLE;

-- 063's expiry still takes spot checks with everything else.
UPDATE mastery_sessions SET created_at = now() - interval '8 days' WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
DO $$ DECLARE job text; BEGIN
  SELECT command INTO job FROM cron.job WHERE jobname = 'retention-mastery-sessions';
  EXECUTE job;
END $$;
SELECT pg_temp.assert_true(NOT EXISTS (SELECT 1 FROM mastery_sessions WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'an old spot check expires like any session');
