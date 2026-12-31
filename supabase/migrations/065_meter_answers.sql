-- 065: meter answers (Bola for Accountants, PRD-meter.md).
--
-- /home asks five short questions about how someone works today and suggests
-- things to try from the answers. This keeps each person's latest answers.
--
--   meter_answers   One row per person: five answers, each 0 (traditional),
--                   1 (in between) or 2 (modern), and when they last answered.
--                   All five are NULL for someone who skipped the questions,
--                   which is how they are not asked again on every visit.
--
-- Answering again replaces the row, so no history of anyone's answers builds
-- up. It is levels only: no words the person typed, because they type none.
--
-- Server-written only, like 061. RLS is on, there is no learner policy, and
-- anon and authenticated hold no privilege. The page and the route read and
-- write it with the service role, always for the signed-in user's own id.
--
-- Retention: kept until the account is deleted (lib/retention.ts). The
-- auth.users cascade removes the row, so lib/account/deleteAccount.ts needs no
-- change.
--
-- 063 and 064 belong to branches that are not merged yet, so this skips them.
-- Nothing here depends on either, in any order.
--
-- DEPLOY ORDER: apply this BEFORE the code that reads it deploys. It changes
-- nothing for the code that is live now. Without it /home says the answers
-- could not be read; it does not break.

BEGIN;

CREATE TABLE IF NOT EXISTS public.meter_answers (
  user_id    UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  records    SMALLINT,
  repeat     SMALLINT,
  checking   SMALLINT,
  ahead      SMALLINT,
  ai         SMALLINT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- All five or none: a partial set can't be placed on the meter.
ALTER TABLE public.meter_answers DROP CONSTRAINT IF EXISTS meter_answers_all_or_none;
ALTER TABLE public.meter_answers
  ADD CONSTRAINT meter_answers_all_or_none
  CHECK (num_nulls(records, repeat, checking, ahead, ai) IN (0, 5));

-- A NULL passes these, which is what a skip needs; the check above stops a
-- NULL standing beside real answers.
ALTER TABLE public.meter_answers DROP CONSTRAINT IF EXISTS meter_answers_levels;
ALTER TABLE public.meter_answers
  ADD CONSTRAINT meter_answers_levels
  CHECK (records  BETWEEN 0 AND 2 AND repeat BETWEEN 0 AND 2 AND checking BETWEEN 0 AND 2
         AND ahead BETWEEN 0 AND 2 AND ai BETWEEN 0 AND 2);

ALTER TABLE public.meter_answers ENABLE ROW LEVEL SECURITY;

-- Supabase grants every new table to anon and authenticated by default.
-- Take that back: only the service role may touch this table.
REVOKE ALL ON public.meter_answers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meter_answers TO service_role;

COMMIT;
