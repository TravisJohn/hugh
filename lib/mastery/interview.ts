// ── Mastery: Hugh's interview order ─────────────────────────────────────────
// Hugh asks about one topic at a time, in the card's order: one question, one
// follow-up if the answer missed it or stated a wrong belief, then the next
// open topic. A topic passed over comes round again after the rest.
//
// This steers which question Hugh asks, and nothing else. Which topics are
// ticked, and so the score, is decided by the check (turnCheck.ts) and held on
// the server, so a browser that sent the wrong topic would only get a question
// about a different topic.
//
// Pure: no I/O, no `server-only`. The page uses it to open the session and for
// Skip; the route uses it after every turn, so the two cannot disagree.

import type { TopicName } from "./topics";

/** One question per topic, and a few spare for follow-ups. The cap is what bounds a session's spend. */
export const SPARE_TURNS = 4;

export function maxTurns(topicCount: number): number {
  return Math.max(0, topicCount) + SPARE_TURNS;
}

/** The topic Hugh's last question was about, and whether that question was already the follow-up. */
export interface Focus {
  /** Null once no topic is open. */
  ref:      string | null;
  followUp: boolean;
}

/**
 * The first topic still open after `from`, in the card's order, going round to
 * any passed over before it. `from` itself comes last, so a topic is only asked
 * again once nothing else is open. Null when nothing is open.
 *
 * The spot check never goes round (`wrap: false`): each drawn topic gets its
 * question and one follow-up, and a topic passed over stays passed over.
 */
export function nextOpen(
  order: readonly string[], covered: readonly string[], from: string | null, wrap = true,
): string | null {
  const done  = new Set(covered);
  const start = from === null ? -1 : order.indexOf(from);
  const steps = wrap ? order.length : order.length - 1 - start;
  for (let step = 1; step <= steps; step++) {
    const ref = order[(start + step + order.length) % order.length];
    if (!done.has(ref)) return ref;
  }
  return null;
}

/** Where a session starts: the first topic. */
export function firstFocus(order: readonly string[]): Focus {
  return { ref: nextOpen(order, [], null), followUp: false };
}

/**
 * Where Hugh goes after a turn. He stays for one follow-up when the answer
 * didn't cover the topic or stated a wrong belief, then moves on. A focus that
 * isn't on this card is treated as no focus, and he starts from the top.
 */
export function focusAfterTurn(params: {
  order:     readonly string[];
  /** Ticks after this turn. */
  covered:   readonly string[];
  focus:     Focus;
  /** This turn stated a wrong belief that wasn't held before it. */
  newlyHeld: boolean;
  /** False in the spot check, which never goes back to a topic. */
  wrap?:     boolean;
}): Focus {
  const { order, covered, newlyHeld, wrap = true } = params;
  const ref      = params.focus.ref !== null && order.includes(params.focus.ref) ? params.focus.ref : null;
  const followUp = ref !== null && params.focus.followUp;
  if (ref !== null && !followUp && (!covered.includes(ref) || newlyHeld)) return { ref, followUp: true };
  return { ref: nextOpen(order, covered, ref, wrap), followUp: false };
}

/** Skip: the next open topic other than this one, or null when there is no other. */
export function skipTarget(order: readonly string[], covered: readonly string[], from: string | null): string | null {
  const next = nextOpen(order, covered, from);
  return next === from ? null : next;
}

// ── Hugh's fixed lines ──────────────────────────────────────────────────────
// Free and instant: no model call. Used to open the session, for Skip, and when
// the model's own question is about a different topic from the one this module
// chose. A label is a name, never a claim, so it is safe to say.

export const ALL_COVERED_LINE     = "That's every topic. Press Finish when you're ready.";
export const HELD_LINE            = "That's every topic, but something you said needs another look before you finish. Is there anything you'd take back?";
export const SPOT_CHECK_DONE_LINE = "Thanks, that's the spot check done.";

export function openingLine(label: string): string {
  return `First topic: ${label}. What can you tell me about it?`;
}

export function moveOnLine(label: string): string {
  return `Next topic: ${label}. What can you tell me about it?`;
}

export function followUpLine(label: string): string {
  return `One more go at this topic: ${label}. What else can you tell me about it?`;
}

/** Hugh's line for a focus, when the model's own can't be used. */
export function fixedLine(focus: Focus, topics: readonly TopicName[], heldCount: number, spotCheck = false): string {
  const label = focus.ref === null ? undefined : topics.find(t => t.ref === focus.ref)?.label;
  // A spot check has nothing to go back to: once its topics are asked, it is over.
  if (label === undefined) return spotCheck ? SPOT_CHECK_DONE_LINE : heldCount > 0 ? HELD_LINE : ALL_COVERED_LINE;
  return focus.followUp ? followUpLine(label) : moveOnLine(label);
}

/**
 * The model writes its line from its own view of what was covered. A quote the
 * server threw out can leave that view wrong, so its line is used only when it
 * asks about the topic this module chose; otherwise Hugh says a fixed line.
 */
export function settleReply(params: {
  asking:    string | null;
  reply:     string;
  expected:  Focus;
  topics:    readonly TopicName[];
  heldCount: number;
  spotCheck?: boolean;
}): { reply: string; offScript: boolean } {
  const { asking, reply, expected, topics, heldCount, spotCheck = false } = params;
  if (asking === expected.ref) return { reply, offScript: false };
  return { reply: fixedLine(expected, topics, heldCount, spotCheck), offScript: true };
}
