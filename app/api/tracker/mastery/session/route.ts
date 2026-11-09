import { randomInt } from "node:crypto";
import { readTextRequest } from "@/lib/claude/textRequest";
import { createTextMessage, textBudgetResponse } from "@/lib/claude/textBudget";
import { type NextRequest, NextResponse } from "next/server";
import { claudeClient } from "@/lib/claude/client";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getAuthenticatedUserId } from "@/lib/supabase/auth-helper";
import { writeOutcome } from "@/lib/supabase/writeResult";
import { logUsage } from "@/lib/usage";
import { recordOperation } from "@/lib/observability/record";
import { stripEmphasis } from "@/lib/claude/prompts";
import type { SessionMessage } from "@/lib/claude/textInput";
import { correctionText, misconceptionCorrections } from "@/lib/packs/grounding";
import { masteryOutcome, type MasteryRecord, type MasteryWrite } from "@/lib/mastery/outcome";
import {
  cardMisconceptions, cardTopics, coverageFeedback, coverageScore, coverageSummary, topicsForBrowser,
  type CardTopics,
} from "@/lib/mastery/topics";
import { applyTurnCheck, parseTurnCheck, turnCheckPrompt } from "@/lib/mastery/turnCheck";
import {
  ALL_COVERED_LINE, SPOT_CHECK_DONE_LINE, focusAfterTurn, maxTurns, settleReply, type Focus,
} from "@/lib/mastery/interview";
import {
  SPOT_CHECK_MINUTES, SPOT_CHECK_SIZE, SPOT_CHECK_TIMED_OUT_MESSAGE, SPOT_CHECKS_PER_DAY, SPOT_CHECKS_USED_MESSAGE,
  confirmedLine, drawSpotCheck, parseRecordCheck, readRecord, recordCheckPrompt, recordVerdict, spotCheckExpired,
  spotCheckPassed, spotChecksLeftAfter, spotCheckTurns,
} from "@/lib/mastery/record";

const anthropic = claudeClient();

// One call per turn does the check and writes Hugh's line. The check decides a
// result, so it gets the model that does the scoring elsewhere.
const MODEL = "claude-sonnet-4-6";

interface CardRow {
  id:                string;
  title:             string;
  mastery_validated: boolean;
  concept_ids:       string[] | null;
  learning_points:   unknown;
  tracks:            { user_id: string } | null;
}

interface SessionRow {
  id:           string;
  milestone_id: string;
  topic_refs:   string[];
  covered:      string[];
  held:         string[];
  turns:        number;
  finished_at:  string | null;
  created_at:   string;
  /** Set on a spot check (migration 064): what the record it confirms showed. Null on Hugh's own interview. */
  record_covered:   string[] | null;
  card_topic_count: number | null;
}

/** A spot check's row: its draw is `topic_refs`, and these say what the record showed. */
type SpotCheckRow = SessionRow & { record_covered: string[]; card_topic_count: number };

function isSpotCheck(session: SessionRow): session is SpotCheckRow {
  return Array.isArray(session.record_covered) && typeof session.card_topic_count === "number";
}

type Loaded<T> = { ok: true; value: T } | { ok: false; response: NextResponse };
const refused = <T>(error: string, status: number): Loaded<T> => ({ ok: false, response: NextResponse.json({ error }, { status }) });

// RLS already hides other learners' rows from this read; the explicit check is
// the second lock, because a result is recorded with the service role, where
// RLS does not apply.
async function loadOwnedCard(milestoneId: string, userId: string): Promise<Loaded<CardRow>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("milestones")
    .select("id, title, mastery_validated, concept_ids, learning_points, tracks!track_id!inner(user_id)")
    .eq("id", milestoneId)
    .maybeSingle();
  if (error) {
    console.error("[mastery/session] milestone lookup error:", error.message);
    return refused("Couldn't load this card. Please try again.", 500);
  }
  const card = data as unknown as CardRow | null;
  if (!card || card.tracks?.user_id !== userId) return refused("Milestone not found", 404);
  return { ok: true, value: card };
}

async function loadOwnSession(sessionId: string, userId: string): Promise<Loaded<SessionRow>> {
  const { data, error } = await createServiceClient()
    .from("mastery_sessions")
    .select("id, milestone_id, topic_refs, covered, held, turns, finished_at, created_at, record_covered, card_topic_count")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error("[mastery/session] session lookup error:", error.message);
    return refused("Couldn't load this session. Please try again.", 500);
  }
  if (!data) return refused("Session not found", 404);
  return { ok: true, value: data as unknown as SessionRow };
}

function topicsOrRefusal(found: CardTopics): Loaded<Extract<CardTopics, { kind: "ok" }>> {
  // A course card whose pack cannot be taught is refused in its own words, never scored ungrounded.
  if (found.kind === "refused") return refused(found.message, 503);
  if (found.kind === "missing") return refused("This card's topics aren't ready yet. Please try again.", 409);
  return { ok: true, value: found };
}

/** The learner's notes, which an older card is judged against. A course card has its syllabus instead. */
async function loadNotes(milestoneId: string): Promise<Loaded<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("milestone_entries")
    .select("title, body")
    .eq("milestone_id", milestoneId)
    .order("created_at", { ascending: true })
    .limit(65);
  if (error) {
    console.error("[mastery/session] notes lookup error:", error.message);
    return refused("Couldn't load your notes. Please try again.", 500);
  }
  if (!data || data.length === 0) return refused("No diary entries found", 422);
  if (data.length > 64) return refused("Too many notes for one assessment. Use a smaller milestone.", 413);
  return {
    ok: true,
    value: data.map((e, i) => `[Entry ${i + 1}]${e.title ? ` ${e.title}` : ""}\n${e.body ?? ""}`).join("\n\n"),
  };
}

/**
 * Write a scored result. Since migration 058 a learner's own session cannot
 * write mastery results, so the server records them with the service role.
 * A failed write is reported, never thrown: the score is still real, and the
 * page has to say it was not saved.
 */
async function recordMasteryResult(milestoneId: string, write: MasteryWrite): Promise<MasteryRecord> {
  const { error } = await createServiceClient()
    .from("milestones")
    .update(write)
    .eq("id", milestoneId);
  if (error) {
    console.error("[mastery/session] Failed to record result:", error.message);
    return "failed";
  }
  return "saved";
}

/** Mastery comes after study: a card with no diary entries has nothing to prove yet. */
async function requireNotes(milestoneId: string): Promise<Loaded<true>> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("milestone_entries")
    .select("id", { count: "exact", head: true })
    .eq("milestone_id", milestoneId);
  if (error) {
    console.error("[mastery/session] notes count error:", error.message);
    return refused("Couldn't load your notes. Please try again.", 500);
  }
  if (!count) return refused("No diary entries found", 422);
  return { ok: true, value: true };
}

/** Begin a session: no model call, just the card's list and a row to hold the ticks. */
async function startSession(userId: string, milestoneId: string): Promise<NextResponse> {
  const card = await loadOwnedCard(milestoneId, userId);
  if (!card.ok) return card.response;
  const found = topicsOrRefusal(cardTopics(card.value.concept_ids, card.value.learning_points));
  if (!found.ok) return found.response;
  const notes = await requireNotes(milestoneId);
  if (!notes.ok) return notes.response;

  const service = createServiceClient();
  // One live session per card: starting again abandons the last attempt, so
  // ticks never carry over. A pass is earned in one sitting. A live spot check
  // is left alone: deleting it would hand back the try it used, and a new draw.
  const { error: clearError } = await service
    .from("mastery_sessions")
    .delete()
    .eq("user_id", userId)
    .eq("milestone_id", milestoneId)
    .is("finished_at", null)
    .is("record_covered", null);
  if (clearError) {
    console.error("[mastery/session] Failed to clear the last attempt:", clearError.message);
    return NextResponse.json({ error: "Couldn't start the session. Please try again." }, { status: 500 });
  }

  const { data, error } = await service
    .from("mastery_sessions")
    .insert({ user_id: userId, milestone_id: milestoneId, topic_refs: found.value.topics.map(t => t.ref) })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[mastery/session] Failed to start a session:", error?.message);
    void recordOperation({ userId, operation: "mastery.session", outcome: "failed", detail: { phase: "start", stage: "store" } });
    return NextResponse.json({ error: "Couldn't start the session. Please try again." }, { status: 500 });
  }

  void recordOperation({ userId, operation: "mastery.session", outcome: "ok", detail: { phase: "start" } });
  return NextResponse.json({
    sessionId: (data as { id: string }).id,
    topics:    topicsForBrowser(found.value.topics),
    turnsLeft: maxTurns(found.value.topics.length),
  });
}

interface TurnInput {
  said:   string;
  recent: SessionMessage[];
  /** What the browser says Hugh last asked about. It only steers his next question, never a tick. */
  focus:  Focus;
}

/** Check one turn against the topics still open, hold what it earned, and choose Hugh's next question. */
async function takeTurn(userId: string, sessionId: string, { said, recent, focus }: TurnInput): Promise<NextResponse> {
  const loaded = await loadOwnSession(sessionId, userId);
  if (!loaded.ok) return loaded.response;
  const session = loaded.value;
  if (session.finished_at) return NextResponse.json({ error: "This session has already finished." }, { status: 409 });
  const spotCheck = isSpotCheck(session);
  // A spot check left open while its topics are looked up is not a spot check.
  if (spotCheck && spotCheckExpired(session.created_at, Date.now())) {
    return NextResponse.json({ error: SPOT_CHECK_TIMED_OUT_MESSAGE }, { status: 409 });
  }
  // Counted from the list the session began with, which is what its turns were sized by.
  const limit = spotCheck ? spotCheckTurns(session.topic_refs.length) : maxTurns(session.topic_refs.length);
  if (session.turns >= limit) return NextResponse.json({ error: "This session has used all its turns. Press Finish." }, { status: 409 });

  const card = await loadOwnedCard(session.milestone_id, userId);
  if (!card.ok) return card.response;
  const found = topicsOrRefusal(cardTopics(card.value.concept_ids, card.value.learning_points));
  if (!found.ok) return found.response;

  // The list as it stood when the session began, so the share cannot shift under it.
  const inSession = new Set(session.topic_refs);
  const topics    = found.value.topics.filter(t => inSession.has(t.ref));
  const ticked    = new Set(session.covered);
  const open      = topics.filter(t => !ticked.has(t.ref));
  const beliefs   = cardMisconceptions(found.value.ground).map(m => ({ ref: m.ref, claim: m.claim }));
  const turnsLeft = limit - session.turns;

  // Nothing left to judge, so nothing to spend.
  if (open.length === 0 && session.held.length === 0) {
    const reply = spotCheck ? SPOT_CHECK_DONE_LINE : ALL_COVERED_LINE;
    return NextResponse.json({ reply, covered: session.covered, heldCount: 0, turnsLeft, focus: null, followUp: false });
  }

  let notes: string | null = null;
  if (!found.value.ground) {
    const loadedNotes = await loadNotes(session.milestone_id);
    if (!loadedNotes.ok) return loadedNotes.response;
    notes = loadedNotes.value;
  }

  const startedAt = Date.now();
  try {
    const completion = await createTextMessage(anthropic, userId, "mastery/session", {
      model:      MODEL,
      max_tokens: 1024,
      messages:   [{ role: "user", content: turnCheckPrompt({
        cardTitle: card.value.title, topics, covered: session.covered, focus, beliefs, held: session.held, notes, recent, said,
        mode: spotCheck ? "spot-check" : "interview",
      }) }],
    });
    void logUsage({ userId, model: MODEL, feature: "mastery/session", tokensIn: completion.usage.input_tokens, tokensOut: completion.usage.output_tokens });

    const first = completion.content[0];
    const check = parseTurnCheck(first?.type === "text" ? first.text : "");
    if (!check) {
      console.error("[mastery/session] Failed to parse a turn check");
      void recordOperation({
        userId, operation: "mastery.session", outcome: "failed",
        durationMs: Date.now() - startedAt, detail: { phase: "turn", stage: "parse" },
      });
      return NextResponse.json({ error: "Hugh couldn't check that." }, { status: 502 });
    }

    // The spot check has no notes beside it, so the course's sentence read out earns nothing.
    const applied = applyTurnCheck(
      { covered: session.covered, held: session.held }, check, said, topics, beliefs, { refuseReadBack: spotCheck },
    );

    // Conditional on the turn count, so a double-send cannot count one turn twice.
    const stored = writeOutcome(
      await createServiceClient()
        .from("mastery_sessions")
        .update({ covered: applied.covered, held: applied.held, turns: session.turns + 1 })
        .eq("id", session.id)
        .eq("turns", session.turns)
        .select("id")
        .maybeSingle(),
    );
    if (!stored.ok) {
      console.error("[mastery/session] Failed to hold a turn:", stored.message);
      void recordOperation({
        userId, operation: "mastery.session", outcome: "failed",
        durationMs: Date.now() - startedAt, detail: { phase: "turn", stage: "store", reason: stored.reason },
      });
      return stored.reason === "no-row"
        ? NextResponse.json({ error: "Hugh was already checking that." }, { status: 409 })
        : NextResponse.json({ error: "Hugh checked that but couldn't save it." }, { status: 500 });
    }

    // Where Hugh goes next is decided from the ticks the server kept, not the
    // model's view of them, so a quote thrown out can't skip a topic.
    const next = focusAfterTurn({
      order: topics.map(t => t.ref), covered: applied.covered, focus,
      newlyHeld: applied.held.some(ref => !session.held.includes(ref)),
      wrap: !spotCheck,
    });
    const settled = settleReply({
      asking: check.asking, reply: stripEmphasis(check.reply), expected: next, topics, heldCount: applied.held.length, spotCheck,
    });

    // Counts only. A rising `rejected` means the check is drifting, a rising
    // `offScript` that the model is losing the order, and the learner's words stay out of it.
    void recordOperation({
      userId, operation: "mastery.session", outcome: "ok",
      durationMs: Date.now() - startedAt,
      detail: spotCheck
        ? { phase: "turn", spotCheck: true, rejected: applied.rejected, readBack: applied.readBack, offScript: settled.offScript }
        : { phase: "turn", rejected: applied.rejected, offScript: settled.offScript },
    });
    return NextResponse.json({
      reply:     settled.reply,
      covered:   applied.covered,
      heldCount: applied.held.length,
      turnsLeft: turnsLeft - 1,
      focus:     next.ref,
      followUp:  next.followUp,
    });
  } catch (err) {
    const refusal = textBudgetResponse(err);
    if (refusal) {
      void recordOperation({ userId, operation: "mastery.session", outcome: "refused", detail: { reason: "text-admission" } });
      return refusal;
    }
    console.error("[mastery/session] Anthropic error:", err);
    void recordOperation({
      userId, operation: "mastery.session", outcome: "failed",
      durationMs: Date.now() - startedAt, error: err, detail: { phase: "turn" },
    });
    return NextResponse.json({ error: "Hugh couldn't check that." }, { status: 502 });
  }
}

/** Add it up. No model call: the same ticks always give the same result. */
async function finishSession(userId: string, sessionId: string): Promise<NextResponse> {
  const loaded = await loadOwnSession(sessionId, userId);
  if (!loaded.ok) return loaded.response;
  const session = loaded.value;
  if (session.finished_at) return NextResponse.json({ error: "This session has already finished." }, { status: 409 });
  // Otherwise opening a practice run and leaving would replace a real score with
  // the lowest one. A spot check finished early writes nothing, so it may.
  if (session.turns === 0 && !isSpotCheck(session)) {
    return NextResponse.json({ error: "Say something first, so Hugh has something to check." }, { status: 409 });
  }

  const card = await loadOwnedCard(session.milestone_id, userId);
  if (!card.ok) return card.response;
  const found = topicsOrRefusal(cardTopics(card.value.concept_ids, card.value.learning_points));
  if (!found.ok) return found.response;
  if (isSpotCheck(session)) return finishSpotCheck(userId, session, card.value, found.value);

  const inSession = new Set(session.topic_refs);
  const topics    = found.value.topics.filter(t => inSession.has(t.ref));
  const score     = coverageScore(session.covered.length, session.topic_refs.length);
  // A held wrong belief gets the course's own correction and source, written
  // from the pack rather than by a model.
  const corrections = found.value.ground ? misconceptionCorrections(found.value.ground, session.held) : [];
  const feedback    = coverageFeedback(topics, session.covered, corrections.map(correctionText));
  const outcome     = masteryOutcome({ score, feedback, misconceptionsHeld: session.held }, card.value.mastery_validated);
  const record: MasteryRecord = outcome.write ? await recordMasteryResult(session.milestone_id, outcome.write) : "skipped";

  // Left open when the result did not save, so pressing again can save it
  // without a word of the session being repeated.
  if (record !== "failed") await closeSession(session.id);

  void recordOperation({
    userId, operation: "mastery.session", outcome: record === "failed" ? "failed" : "ok",
    detail: record === "failed" ? { phase: "finish", record, stage: "record" } : { phase: "finish", record },
  });
  // In parts, because the screen shows them differently from what the card keeps.
  return NextResponse.json({
    score, ...coverageSummary(topics, session.covered), corrections, covered: session.covered,
    passed: outcome.passed, record,
  });
}

/** Close a session so it takes no more turns. The row only stops turns, and it expires anyway. */
async function closeSession(sessionId: string): Promise<void> {
  const { error } = await createServiceClient()
    .from("mastery_sessions")
    .update({ finished_at: new Date().toISOString() })
    .eq("id", sessionId);
  if (error) console.error("[mastery/session] Failed to close a session:", error.message);
}

/**
 * The end of a spot check. Confirmed, the record's score is written as if Hugh
 * had run the whole interview; not confirmed, nothing is written, practice or
 * not. Either way the learner sees which drawn topics did not hold up.
 */
async function finishSpotCheck(
  userId: string, session: SpotCheckRow, card: CardRow, found: Extract<CardTopics, { kind: "ok" }>,
): Promise<NextResponse> {
  const drawn       = found.topics.filter(t => session.topic_refs.includes(t.ref));
  const confirmed   = spotCheckPassed(session.topic_refs, session.covered, session.held);
  const corrections = found.ground ? misconceptionCorrections(found.ground, session.held) : [];
  // The record's score, from the list as it stood when the record was read.
  const score = coverageScore(session.record_covered.length, session.card_topic_count);

  let passed = false;
  let record: MasteryRecord = "skipped";
  if (confirmed) {
    const feedback = coverageFeedback(found.topics, session.record_covered, [confirmedLine(drawn)]);
    const outcome  = masteryOutcome({ score, feedback, misconceptionsHeld: [] }, card.mastery_validated);
    passed = outcome.passed;
    record = outcome.write ? await recordMasteryResult(session.milestone_id, outcome.write) : "skipped";
  }
  // Left open when the result did not save, so pressing again can save it.
  if (record !== "failed") await closeSession(session.id);

  void recordOperation({
    userId, operation: "mastery.session", outcome: record === "failed" ? "failed" : "ok",
    detail: { phase: "finish", spotCheck: confirmed ? "confirmed" : "not-confirmed", record },
  });
  const done = new Set(session.covered);
  return NextResponse.json({
    score, ...coverageSummary(found.topics, session.record_covered), corrections, covered: session.record_covered,
    passed, record,
    spotCheck: { confirmed, asked: drawn.map(t => t.label), missed: drawn.filter(t => !done.has(t.ref)).map(t => t.label) },
  });
}

/**
 * Read a record pasted from the learner's own AI. One model call checks it with
 * the interview's rules. A record that would not pass is told what is missing,
 * and nothing is written; one that would pass starts a spot check, drawn here
 * and held on the server, and is written only if the spot check confirms it.
 */
async function checkRecord(userId: string, milestoneId: string, raw: string): Promise<NextResponse> {
  const card = await loadOwnedCard(milestoneId, userId);
  if (!card.ok) return card.response;
  const found = topicsOrRefusal(cardTopics(card.value.concept_ids, card.value.learning_points));
  if (!found.ok) return found.response;

  // Read before anything is spent: a wrong card or a cut-off paste costs nothing.
  const read = readRecord(raw, milestoneId);
  if (!read.ok) {
    void recordOperation({ userId, operation: "mastery.session", outcome: "refused", detail: { phase: "record", reason: read.problem } });
    return NextResponse.json({ error: read.message, problem: read.problem }, { status: 422 });
  }

  let notes: string | null = null;
  if (found.value.ground) {
    const has = await requireNotes(milestoneId);
    if (!has.ok) return has.response;
  } else {
    const loadedNotes = await loadNotes(milestoneId);
    if (!loadedNotes.ok) return loadedNotes.response;
    notes = loadedNotes.value;
  }

  const service = createServiceClient();
  // Counted before the check is paid for: a record that would pass with no
  // spot check left to confirm it would be money spent on nothing.
  const { count: startedToday, error: countError } = await service
    .from("mastery_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("milestone_id", milestoneId)
    .not("record_covered", "is", null)
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60_000).toISOString());
  if (countError) {
    console.error("[mastery/session] spot check count error:", countError.message);
    return NextResponse.json({ error: "Couldn't check your record. Please try again." }, { status: 500 });
  }
  if ((startedToday ?? 0) >= SPOT_CHECKS_PER_DAY) {
    void recordOperation({ userId, operation: "mastery.session", outcome: "refused", detail: { phase: "record", reason: "spot-checks-used" } });
    return NextResponse.json({ error: SPOT_CHECKS_USED_MESSAGE }, { status: 429 });
  }

  const topics  = found.value.topics;
  const order   = topics.map(t => t.ref);
  const beliefs = cardMisconceptions(found.value.ground).map(m => ({ ref: m.ref, claim: m.claim }));

  const startedAt = Date.now();
  try {
    const completion = await createTextMessage(anthropic, userId, "mastery/session", {
      model:      MODEL,
      max_tokens: 2048,
      messages:   [{ role: "user", content: recordCheckPrompt({
        cardTitle: card.value.title, topics, beliefs, notes, sections: read.sections,
      }) }],
    });
    void logUsage({ userId, model: MODEL, feature: "mastery/session", tokensIn: completion.usage.input_tokens, tokensOut: completion.usage.output_tokens });

    const first    = completion.content[0];
    const findings = parseRecordCheck(first?.type === "text" ? first.text : "");
    if (!findings) {
      console.error("[mastery/session] Failed to parse a record check");
      void recordOperation({
        userId, operation: "mastery.session", outcome: "failed",
        durationMs: Date.now() - startedAt, detail: { phase: "record", stage: "parse" },
      });
      return NextResponse.json({ error: "Hugh couldn't read that record." }, { status: 502 });
    }

    // The same rules as a spoken turn: every tick quotes the learner, and the
    // quote must be among their words in the record, never a heading.
    const applied = applyTurnCheck({ covered: [], held: [] }, findings, read.said, topics, beliefs);
    const covered = order.filter(ref => applied.covered.includes(ref));
    const verdict = recordVerdict(covered.length, topics.length, applied.held);

    if (!verdict.passes) {
      const corrections = found.value.ground ? misconceptionCorrections(found.value.ground, applied.held) : [];
      void recordOperation({
        userId, operation: "mastery.session", outcome: "ok",
        durationMs: Date.now() - startedAt, detail: { phase: "record", verdict: "not-yet", rejected: applied.rejected },
      });
      return NextResponse.json({
        verdict: "not-yet", score: verdict.score, ...coverageSummary(topics, covered), corrections, covered,
      });
    }

    const drawn = drawSpotCheck(order, covered, SPOT_CHECK_SIZE, n => randomInt(n));
    // A live spot check on this card ends here, and the try it used stays used.
    const { error: closeError } = await service
      .from("mastery_sessions")
      .update({ finished_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("milestone_id", milestoneId)
      .not("record_covered", "is", null)
      .is("finished_at", null);
    if (closeError) {
      console.error("[mastery/session] Failed to close the last spot check:", closeError.message);
      return NextResponse.json({ error: "Hugh checked your record but couldn't start the spot check. Please try again." }, { status: 500 });
    }

    const { data, error } = await service
      .from("mastery_sessions")
      .insert({
        user_id: userId, milestone_id: milestoneId, topic_refs: drawn,
        record_covered: covered, card_topic_count: topics.length,
      })
      .select("id")
      .single();
    if (error || !data) {
      console.error("[mastery/session] Failed to start a spot check:", error?.message);
      void recordOperation({
        userId, operation: "mastery.session", outcome: "failed",
        durationMs: Date.now() - startedAt, detail: { phase: "record", stage: "store" },
      });
      // 23505: another record for this card started its spot check at the same moment (migration 064).
      return error?.code === "23505"
        ? NextResponse.json({ error: "A spot check for this card has just started somewhere else." }, { status: 409 })
        : NextResponse.json({ error: "Hugh checked your record but couldn't start the spot check. Please try again." }, { status: 500 });
    }

    void recordOperation({
      userId, operation: "mastery.session", outcome: "ok",
      durationMs: Date.now() - startedAt, detail: { phase: "record", verdict: "spot-check", rejected: applied.rejected },
    });
    const drawnSet = new Set(drawn);
    return NextResponse.json({
      verdict:    "spot-check",
      score:      verdict.score,
      sessionId:  (data as { id: string }).id,
      // Names only: the spot check is asked without the course's sentences.
      topics:     topics.filter(t => drawnSet.has(t.ref)).map(t => ({ ref: t.ref, label: t.label, summary: null })),
      turnsLeft:  spotCheckTurns(drawn.length),
      checksLeft: spotChecksLeftAfter(startedToday ?? 0),
      minutes:    SPOT_CHECK_MINUTES,
    });
  } catch (err) {
    const refusal = textBudgetResponse(err);
    if (refusal) {
      void recordOperation({ userId, operation: "mastery.session", outcome: "refused", detail: { reason: "text-admission" } });
      return refusal;
    }
    console.error("[mastery/session] Anthropic error:", err);
    void recordOperation({
      userId, operation: "mastery.session", outcome: "failed",
      durationMs: Date.now() - startedAt, error: err, detail: { phase: "record" },
    });
    return NextResponse.json({ error: "Hugh couldn't read that record." }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const input = await readTextRequest(request, "session");
  if (input.response) return input.response;
  const body = input.body;

  switch (body.phase) {
    case "start":  return startSession(userId, body.milestoneId);
    case "turn":   return takeTurn(userId, body.sessionId, {
      said: body.said, recent: body.recent, focus: { ref: body.focus, followUp: body.followUp },
    });
    case "finish": return finishSession(userId, body.sessionId);
    case "record": return checkRecord(userId, body.milestoneId, body.record);
    default:       return NextResponse.json({ error: "Invalid phase" }, { status: 400 });
  }
}
