// ── Opening one card on its own ─────────────────────────────────────────────
// The shelf opens a single card, not a course (PRD-meter.md). A card still
// lives on a board, because Ask, the diary and proving it all hang off one, so
// the board is built quietly the first time. This decides what opening means
// for what the learner already has. It never builds: `/open` asks the one
// track-build machine to (CLAUDE.md Rule 3).
//
// Pure: no I/O, no `server-only`.

import type { TrackStatus } from "@/types";
import { buildState } from "@/lib/tracker/buildState";

export interface OpenGoal {
  id:               string;
  track_status:     TrackStatus;
  track_started_at: string | null;
  created_at:       string;
}

export type OpenStep =
  | { kind: "ask" }
  | { kind: "watch";   goalId: string }
  | { kind: "rebuild"; goalId: string }
  | { kind: "start" };

/** `goal` is the learner's newest board for this pack, if they have one. */
export function openStep(cardExists: boolean, goal: OpenGoal | null, now: number): OpenStep {
  if (cardExists) return { kind: "ask" };
  if (!goal)      return { kind: "start" };
  switch (buildState(goal.track_status, goal.track_started_at ?? goal.created_at, now)) {
    case "building": return { kind: "watch", goalId: goal.id };
    case "failed":
    case "stalled":  return { kind: "rebuild", goalId: goal.id };
    // A finished board without this card was built from an older version of
    // the pack. It may hold a diary, so it is left alone and a new one starts.
    default:         return { kind: "start" };
  }
}

/** Where a card opens. `from=shelf` sends the learner back to the shelf after. */
export function askHref(goalId: string, milestoneId: string, title: string): string {
  const params = new URLSearchParams({ milestoneId, milestone: title, from: "shelf" });
  return `/study/${goalId}/ask?${params}`;
}
