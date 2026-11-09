import { describe, expect, it } from "vitest";
import {
  ALL_COVERED_LINE, HELD_LINE, SPARE_TURNS, firstFocus, fixedLine, focusAfterTurn, followUpLine,
  maxTurns, moveOnLine, nextOpen, openingLine, settleReply, skipTarget, SPOT_CHECK_DONE_LINE,
} from "./interview";

const ORDER  = ["a", "b", "c", "d"];
const TOPICS = ORDER.map(ref => ({ ref, label: `Topic ${ref.toUpperCase()}` }));

describe("the turn cap", () => {
  it("gives one question per topic and a few spare, so a long card can be asked about in full", () => {
    expect(maxTurns(14)).toBe(14 + SPARE_TURNS);
    expect(maxTurns(3)).toBe(3 + SPARE_TURNS);
  });

  it("never goes below the spare turns, whatever count it is given", () => {
    expect(maxTurns(0)).toBe(SPARE_TURNS);
    expect(maxTurns(-2)).toBe(SPARE_TURNS);
  });
});

describe("which open topic comes next", () => {
  it("starts at the top of the card", () => {
    expect(firstFocus(ORDER)).toEqual({ ref: "a", followUp: false });
    expect(nextOpen(ORDER, ["a"], null)).toBe("b");
  });

  it("takes the next one in the card's order, past any already covered", () => {
    expect(nextOpen(ORDER, ["b", "c"], "a")).toBe("d");
  });

  it("goes back round to a topic passed over, once it reaches the end", () => {
    expect(nextOpen(ORDER, ["c"], "d")).toBe("a");
  });

  it("only asks about the same topic again when nothing else is open", () => {
    expect(nextOpen(ORDER, ["a", "c", "d"], "b")).toBe("b");
  });

  it("is null once every topic is covered", () => {
    expect(nextOpen(ORDER, ORDER, "b")).toBeNull();
    expect(firstFocus([])).toEqual({ ref: null, followUp: false });
  });
});

describe("where Hugh goes after a turn", () => {
  const after = (focus: { ref: string | null; followUp: boolean }, covered: string[], newlyHeld = false) =>
    focusAfterTurn({ order: ORDER, covered, focus, newlyHeld });

  it("moves on once the answer covered the topic", () => {
    expect(after({ ref: "a", followUp: false }, ["a"])).toEqual({ ref: "b", followUp: false });
  });

  it("stays for one follow-up when the answer missed the topic", () => {
    expect(after({ ref: "a", followUp: false }, [])).toEqual({ ref: "a", followUp: true });
  });

  it("moves on after the follow-up, even if that missed too, so one topic can't eat the session", () => {
    expect(after({ ref: "a", followUp: true }, [])).toEqual({ ref: "b", followUp: false });
  });

  it("stays for a follow-up when the answer stated a wrong belief, even if it also covered the topic", () => {
    expect(after({ ref: "a", followUp: false }, ["a"], true)).toEqual({ ref: "a", followUp: true });
  });

  it("skips past topics this turn covered along the way", () => {
    expect(after({ ref: "a", followUp: false }, ["a", "b"])).toEqual({ ref: "c", followUp: false });
  });

  it("starts from the top when the browser sent a topic that isn't on this card", () => {
    expect(after({ ref: "zz", followUp: true }, ["a"])).toEqual({ ref: "b", followUp: false });
    expect(after({ ref: null, followUp: true }, [])).toEqual({ ref: "a", followUp: false });
  });

  it("has no topic to ask about once all are covered", () => {
    expect(after({ ref: "d", followUp: false }, ORDER)).toEqual({ ref: null, followUp: false });
  });
});

describe("Skip", () => {
  it("goes to the next open topic", () => {
    expect(skipTarget(ORDER, ["b"], "a")).toBe("c");
  });

  it("has nowhere to go when this is the only topic left open", () => {
    expect(skipTarget(ORDER, ["a", "c", "d"], "b")).toBeNull();
    expect(skipTarget(ORDER, ORDER, null)).toBeNull();
  });
});

describe("Hugh's fixed lines", () => {
  it("name the topic and never anything more, so they give nothing away", () => {
    for (const line of [openingLine("Topic A"), moveOnLine("Topic A"), followUpLine("Topic A")]) {
      expect(line).toContain("Topic A");
    }
  });

  it("follow up on the same topic, or move on to the next, as the focus says", () => {
    expect(fixedLine({ ref: "b", followUp: true }, TOPICS, 0)).toBe(followUpLine("Topic B"));
    expect(fixedLine({ ref: "b", followUp: false }, TOPICS, 0)).toBe(moveOnLine("Topic B"));
  });

  it("send the learner to Finish once nothing is open, unless a wrong belief still needs another look", () => {
    expect(fixedLine({ ref: null, followUp: false }, TOPICS, 0)).toBe(ALL_COVERED_LINE);
    expect(fixedLine({ ref: null, followUp: false }, TOPICS, 1)).toBe(HELD_LINE);
  });
});

describe("whose line Hugh says after a turn", () => {
  const expected = { ref: "b", followUp: false };

  it("uses the model's own line when it asks about the topic chosen here", () => {
    expect(settleReply({ asking: "b", reply: "Good. What is B for?", expected, topics: TOPICS, heldCount: 0 }))
      .toEqual({ reply: "Good. What is B for?", offScript: false });
  });

  it("says a fixed line when the model asked about a different topic, so the order holds", () => {
    // The model thought A was covered and moved on; the server threw out its quote, so Hugh follows up on A.
    const followUp = { ref: "a", followUp: true };
    expect(settleReply({ asking: "b", reply: "Great. Now B?", expected: followUp, topics: TOPICS, heldCount: 0 }))
      .toEqual({ reply: followUpLine("Topic A"), offScript: true });
  });

  it("uses the model's line at the end, when neither has a topic left to ask about", () => {
    const done = { ref: null, followUp: false };
    expect(settleReply({ asking: null, reply: "All done. Press Finish.", expected: done, topics: TOPICS, heldCount: 0 }).reply)
      .toBe("All done. Press Finish.");
  });
});

describe("the spot check walks its topics once, and never goes back", () => {
  it("moves on to the next open topic without going round to an earlier one", () => {
    expect(nextOpen(ORDER, ["c"], "b", false)).toBe("d");
    expect(nextOpen(ORDER, [], "d", false)).toBeNull();
    expect(nextOpen(ORDER, ["d"], "c", false)).toBeNull();
  });

  it("starts from the first topic when it has asked nothing yet", () => {
    expect(nextOpen(ORDER, [], null, false)).toBe("a");
  });

  it("gives a missed topic its one follow-up, then leaves it behind for good", () => {
    const missed = focusAfterTurn({ order: ORDER, covered: [], focus: { ref: "d", followUp: false }, newlyHeld: false, wrap: false });
    expect(missed).toEqual({ ref: "d", followUp: true });
    const after = focusAfterTurn({ order: ORDER, covered: [], focus: missed, newlyHeld: false, wrap: false });
    expect(after).toEqual({ ref: null, followUp: false });
  });

  it("ends with its own line, not an invitation to go back over anything", () => {
    const done = { ref: null, followUp: false };
    expect(fixedLine(done, TOPICS, 1, true)).toBe(SPOT_CHECK_DONE_LINE);
    expect(settleReply({ asking: "a", reply: "Back to A?", expected: done, topics: TOPICS, heldCount: 0, spotCheck: true }))
      .toEqual({ reply: SPOT_CHECK_DONE_LINE, offScript: true });
  });
});
