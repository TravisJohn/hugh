// ── What someone has done with the shelf ────────────────────────────────────
// Reads the records each surface already keeps (cards, saved sessions, case
// and drill attempts) and says which picks were tried or proved. Nothing new
// is stored for this.
//
// Pure: no I/O, no `server-only`.

import type { KanbanColumn } from "@/types";
import { PICKS, type PickStatus } from "./shelf";

export interface ShelfCardRow {
  id:                string;
  kanban_column:     KanbanColumn;
  mastery_validated: boolean;
  concept_ids:       string[] | null;
}

export interface ShelfRecords {
  /** The learner's cards that teach a pick's concept, newest first. */
  cards:        readonly ShelfCardRow[];
  /** Ids of those cards with at least one saved session. */
  savedCardIds: ReadonlySet<string>;
  /** Cases taken to the end, by case id. */
  caseIds:      ReadonlySet<string>;
  /** Drill packs with at least one attempt. */
  drillIds:     ReadonlySet<string>;
}

export interface ShelfState {
  progress: Record<string, PickStatus>;
  /** The card to prove, by pick id. Proving needs a saved session, so only those are here. */
  provable: Record<string, string>;
}

export const NOTHING_TRIED: ShelfState = { progress: {}, provable: {} };

export function shelfState(records: ShelfRecords): ShelfState {
  const progress: Record<string, PickStatus> = {};
  const provable: Record<string, string> = {};

  for (const pick of PICKS) {
    if (pick.kind === "case") {
      if (records.caseIds.has(pick.ref)) progress[pick.id] = "done";
      continue;
    }
    if (pick.kind === "drill") {
      if (records.drillIds.has(pick.ref)) progress[pick.id] = "tried";
      continue;
    }
    const cards = records.cards.filter(c => c.concept_ids?.includes(pick.ref));
    if (cards.some(c => c.mastery_validated)) {
      progress[pick.id] = "proved";
      continue;
    }
    const saved = cards.find(c => records.savedCardIds.has(c.id));
    if (saved) provable[pick.id] = saved.id;
    // Opening a card from the shelf moves it out of Backlog.
    if (saved || cards.some(c => c.kanban_column !== "backlog")) progress[pick.id] = "tried";
  }
  return { progress, provable };
}
