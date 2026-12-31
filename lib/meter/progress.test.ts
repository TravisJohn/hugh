import { describe, expect, it } from "vitest";
import { NOTHING_TRIED, shelfState, type ShelfCardRow, type ShelfRecords } from "./progress";

const REF  = "outlier-detection:dont_delete_blindly"; // the "delete-nothing" pick
const card = (over: Partial<ShelfCardRow> = {}): ShelfCardRow =>
  ({ id: "m1", kanban_column: "backlog", mastery_validated: false, concept_ids: [REF, "outlier-detection:three_tasks"], ...over });
const records = (over: Partial<ShelfRecords> = {}): ShelfRecords =>
  ({ cards: [], savedCardIds: new Set(), caseIds: new Set(), drillIds: new Set(), ...over });

describe("what the shelf remembers", () => {
  it("remembers nothing for someone new", () => {
    expect(shelfState(records())).toEqual(NOTHING_TRIED);
  });

  it("does not call a card tried just because its board was built", () => {
    expect(shelfState(records({ cards: [card()] })).progress).toEqual({});
  });

  it("calls an opened card tried, but offers proving only once something is saved", () => {
    const opened = shelfState(records({ cards: [card({ kanban_column: "learn" })] }));
    expect(opened).toEqual({ progress: { "delete-nothing": "tried" }, provable: {} });
    const saved = shelfState(records({ cards: [card({ kanban_column: "learn" })], savedCardIds: new Set(["m1"]) }));
    expect(saved.provable).toEqual({ "delete-nothing": "m1" });
  });

  it("keeps a proved card proved, even beside an unproved copy on another board", () => {
    const state = shelfState(records({
      cards: [card({ id: "new", kanban_column: "learn" }), card({ mastery_validated: true, kanban_column: "done" })],
      savedCardIds: new Set(["new", "m1"]),
    }));
    expect(state).toEqual({ progress: { "delete-nothing": "proved" }, provable: {} });
  });

  it("reads cases and drills from their own records", () => {
    const state = shelfState(records({ caseIds: new Set(["accuracy-paradox", "not-on-the-shelf"]), drillIds: new Set(["automation"]) }));
    expect(state.progress).toEqual({ "99-model": "done", automation: "tried" });
  });
});
