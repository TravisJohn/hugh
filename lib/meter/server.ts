import "server-only";

// Reads for /home. Each one can fail, and says so rather than returning an
// empty value: "you haven't answered" and "we couldn't read your answers" are
// different sentences to the person reading them (CLAUDE.md Rule 5).

import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/service";
import { logSafeError } from "@/lib/observability/log";
import { parseAnswers, type Answers } from "./questions";
import { PICKS } from "./shelf";
import { shelfState, type ShelfCardRow, type ShelfState } from "./progress";

export type SavedAnswers =
  | { kind: "new" }
  | { kind: "skipped" }
  | { kind: "answered"; answers: Answers }
  | { kind: "unreadable" };

/** Learners hold no privilege on meter_answers (migration 065), so this uses the service role. */
export async function readAnswers(userId: string): Promise<SavedAnswers> {
  const { data, error } = await createServiceClient()
    .from("meter_answers")
    .select("records, repeat, checking, ahead, ai")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    logSafeError("meter answers read", error);
    return { kind: "unreadable" };
  }
  if (!data) return { kind: "new" };
  const answers = parseAnswers(data);
  return answers ? { kind: "answered", answers } : { kind: "skipped" };
}

/** `null` answers record a skip, so the questions aren't asked again. */
export async function saveAnswers(userId: string, answers: Answers | null): Promise<boolean> {
  const row = answers ?? { records: null, repeat: null, checking: null, ahead: null, ai: null };
  const { error } = await createServiceClient()
    .from("meter_answers")
    .upsert({ user_id: userId, ...row, updated_at: new Date().toISOString() });
  if (error) logSafeError("meter answers save", error);
  return !error;
}

const refsOf = (kind: "boa" | "case" | "drill") => PICKS.filter(p => p.kind === kind).map(p => p.ref);

/** What this person has tried, through their own session. Null if any part couldn't be read. */
export async function readShelfState(supabase: SupabaseClient, userId: string): Promise<ShelfState | null> {
  const [cards, cases, drills] = await Promise.all([
    supabase
      .from("milestones")
      .select("id, kanban_column, mastery_validated, concept_ids, tracks!track_id!inner(user_id)")
      .eq("tracks.user_id", userId)
      .overlaps("concept_ids", refsOf("boa"))
      .order("created_at", { ascending: false }),
    supabase.from("case_attempts").select("case_id").eq("user_id", userId).in("case_id", refsOf("case")),
    // One row per pack is enough, and a drill pack can hold hundreds.
    Promise.all(refsOf("drill").map(ref =>
      supabase.from("code_drill_attempts").select("pack_id").eq("user_id", userId).eq("pack_id", ref).limit(1))),
  ]);

  const failed = cards.error ?? cases.error ?? drills.find(d => d.error)?.error;
  if (failed) {
    logSafeError("shelf state read", failed);
    return null;
  }

  const rows = (cards.data ?? []) as unknown as ShelfCardRow[];
  const savedCardIds = new Set<string>();
  if (rows.length > 0) {
    const { data, error } = await supabase
      .from("milestone_entries")
      .select("milestone_id")
      .in("milestone_id", rows.map(r => r.id));
    if (error) {
      logSafeError("shelf entries read", error);
      return null;
    }
    for (const entry of data ?? []) savedCardIds.add(entry.milestone_id as string);
  }

  return shelfState({
    cards: rows,
    savedCardIds,
    caseIds:  new Set((cases.data ?? []).map(r => r.case_id as string)),
    drillIds: new Set(drills.flatMap(d => (d.data ?? []).map(r => r.pack_id as string))),
  });
}
