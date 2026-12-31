-- DESTRUCTIVE FIXTURE SETUP: run ONLY in an empty disposable PostgreSQL database
-- named hugh_065_meter_answers_test. Every id is a synthetic UUID. No
-- production connection is needed or permitted.
\set ON_ERROR_STOP on
DO $$ BEGIN
  IF current_database() <> 'hugh_065_meter_answers_test' THEN
    RAISE EXCEPTION 'This fixture requires the disposable hugh_065_meter_answers_test database';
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
-- Supabase's default: every role gets every table. 065 must take that back.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

\ir ../migrations/065_meter_answers.sql
-- Applying it twice must be harmless: migrations are re-run by hand.
\ir ../migrations/065_meter_answers.sql

INSERT INTO auth.users VALUES
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222');

CREATE FUNCTION pg_temp.assert_true(ok boolean, label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', label; END IF;
  RAISE NOTICE 'PASS: %', label;
END $$;

-- ── Server-only: learners and anonymous callers hold nothing ────────────────
SELECT pg_temp.assert_true(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.meter_answers'::regclass),
  'row level security is on');
SELECT pg_temp.assert_true(
  (SELECT count(*) = 0 FROM pg_policies WHERE tablename = 'meter_answers'),
  'there is no learner policy to widen by mistake');
SELECT pg_temp.assert_true(
  NOT has_table_privilege('authenticated', 'public.meter_answers', 'SELECT, INSERT, UPDATE, DELETE'),
  'learners hold no privilege on meter answers');
SELECT pg_temp.assert_true(
  NOT has_table_privilege('anon', 'public.meter_answers', 'SELECT, INSERT, UPDATE, DELETE'),
  'anonymous callers hold no privilege on meter answers');

-- ── The server saves answers, a skip, and a change of mind ──────────────────
SET ROLE service_role;
INSERT INTO meter_answers (user_id, records, repeat, checking, ahead, ai)
  VALUES ('11111111-1111-4111-8111-111111111111', 0, 1, 2, 0, 1);
INSERT INTO meter_answers (user_id) VALUES ('22222222-2222-4222-8222-222222222222');
INSERT INTO meter_answers (user_id, records, repeat, checking, ahead, ai)
  VALUES ('11111111-1111-4111-8111-111111111111', 2, 2, 2, 2, 2)
  ON CONFLICT (user_id) DO UPDATE SET records = 2, repeat = 2, checking = 2, ahead = 2, ai = 2;
RESET ROLE;
SELECT pg_temp.assert_true(
  (SELECT count(*) = 1 AND min(records) = 2 FROM meter_answers WHERE user_id = '11111111-1111-4111-8111-111111111111'),
  'answering again replaces the answers and keeps no history');
SELECT pg_temp.assert_true(
  (SELECT num_nulls(records, repeat, checking, ahead, ai) = 5 FROM meter_answers WHERE user_id = '22222222-2222-4222-8222-222222222222'),
  'a skip is saved as a row with no answers');

-- ── The table holds the shape, not only the route ───────────────────────────
SET ROLE service_role;
DO $$ BEGIN
  BEGIN
    UPDATE meter_answers SET ai = NULL WHERE user_id = '11111111-1111-4111-8111-111111111111';
    RAISE EXCEPTION 'FAIL: four answers were saved';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS: a partial set of answers is refused'; END;
  BEGIN
    UPDATE meter_answers SET ai = 3 WHERE user_id = '11111111-1111-4111-8111-111111111111';
    RAISE EXCEPTION 'FAIL: a level past modern was saved';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS: a level above 2 is refused'; END;
  BEGIN
    UPDATE meter_answers SET records = -1 WHERE user_id = '11111111-1111-4111-8111-111111111111';
    RAISE EXCEPTION 'FAIL: a level below traditional was saved';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS: a level below 0 is refused'; END;
  BEGIN
    INSERT INTO meter_answers (user_id) VALUES ('33333333-3333-4333-8333-333333333333');
    RAISE EXCEPTION 'FAIL: answers were saved for an account that does not exist';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS: every row belongs to a real account'; END;
END $$;
RESET ROLE;

-- ── Nobody else can read or change them ─────────────────────────────────────
SET ROLE authenticated;
SET request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
DO $$ BEGIN
  BEGIN
    PERFORM 1 FROM meter_answers;
    RAISE EXCEPTION 'FAIL: a learner session read meter answers';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: a learner session cannot read the table'; END;
  BEGIN
    UPDATE meter_answers SET ai = 0;
    RAISE EXCEPTION 'FAIL: a learner session changed meter answers';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: a learner session cannot change the table'; END;
END $$;
RESET ROLE;
RESET request.jwt.claim.sub;
SET ROLE anon;
DO $$ BEGIN
  BEGIN
    PERFORM 1 FROM meter_answers;
    RAISE EXCEPTION 'FAIL: anonymous caller read meter answers';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: anonymous callers get nothing'; END;
END $$;
RESET ROLE;

-- ── Deleting an account deletes its answers, and only its answers ───────────
DELETE FROM auth.users WHERE id = '11111111-1111-4111-8111-111111111111';
SELECT pg_temp.assert_true(
  (SELECT count(*) = 1 AND bool_and(user_id = '22222222-2222-4222-8222-222222222222') FROM meter_answers),
  'deleting an account removes its answers and nobody else''s');
