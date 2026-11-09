-- 064: Mastery's outside conversation, and the spot check that confirms it.
--
-- A learner can talk a card through with their own AI, using a brief Hugh
-- gives them, and paste back the record that AI prints. Hugh checks the record
-- against the card. A record that would pass is written only after a spot
-- check in Hugh: topics the record showed, drawn at random by the server and
-- asked by mic. The draw is held here, so reloading the page cannot re-roll it.
--
-- The spot check is an ordinary mastery_sessions row (063): topic_refs is the
-- draw, and covered and held are its ticks. Two columns say what the record
-- showed, so its score can be written once the spot check confirms it:
--   record_covered    the topics the record showed: refs, never words
--   card_topic_count  how many topics the card had when the record was read
-- Both are null on a session Hugh runs himself, and both are set on a spot check.
--
-- Purely additive. No grant: 063 revoked the whole table from learners, and a
-- new column is covered by that, so they still hold no privilege on any of it.
-- Expiry is 063's job, unchanged.

BEGIN;

ALTER TABLE public.mastery_sessions
  ADD COLUMN IF NOT EXISTS record_covered   TEXT[],
  ADD COLUMN IF NOT EXISTS card_topic_count SMALLINT;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'mastery_sessions_record_shape') THEN
    ALTER TABLE public.mastery_sessions ADD CONSTRAINT mastery_sessions_record_shape CHECK (
      (record_covered IS NULL AND card_topic_count IS NULL)
      OR (
        record_covered IS NOT NULL AND card_topic_count IS NOT NULL
        AND cardinality(record_covered) BETWEEN 1 AND card_topic_count
        -- The spot check asks only about topics the record showed.
        AND topic_refs <@ record_covered
      )
    );
  END IF;
END $$;

-- One live spot check per learner per card. Without it, several records sent
-- at once would leave several draws open, and the learner could take the
-- easiest. A new record closes the live one first, and that counts as a try.
CREATE UNIQUE INDEX IF NOT EXISTS mastery_sessions_one_live_spot_check
  ON public.mastery_sessions (user_id, milestone_id)
  WHERE finished_at IS NULL AND record_covered IS NOT NULL;

COMMIT;
