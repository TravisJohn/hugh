import { describe, expect, it } from "vitest";
import { briefFileName, masteryBrief } from "./brief";
import { RECORD_END, readRecord, recordHeading, recordStartLine } from "./record";
import type { MasteryTopic } from "./topics";

const CARD = "0b7f3c1e-5d2a-4c8b-9e1f-2a3b4c5d6e7f";
const topics: MasteryTopic[] = [
  { ref: "vif:1", label: "Measuring collinearity with VIF", summary: "VIF measures how much a coefficient's variance is inflated by correlation with other predictors." },
  { ref: "notes-1", label: "Drop or combine correlated predictors", summary: null },
];
const brief = masteryBrief({ cardTitle: "Multicollinearity", milestoneId: CARD, topics });

describe("the brief for the learner's own AI", () => {
  it("lists every topic in the card's order, with the course's sentence where there is one", () => {
    const first  = brief.indexOf("1. Measuring collinearity with VIF");
    const second = brief.indexOf("2. Drop or combine correlated predictors");
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    expect(brief).toContain("What a good answer shows: VIF measures how much a coefficient's variance is inflated");
  });

  it("uses an older card's own wording when it has no course sentence", () => {
    expect(brief).toContain("What a good answer shows: Drop or combine correlated predictors");
  });

  it("asks for a record in exactly the format Hugh reads back", () => {
    expect(brief).toContain(recordStartLine(CARD));
    for (const t of topics) expect(brief).toContain(recordHeading(t));
    expect(brief).toContain(RECORD_END);
  });

  it("produces a record Hugh can read once the learner's words are filled in", () => {
    const filled = brief.replace(/<the learner's own words on this topic>/g, "my own words on it");
    const read = readRecord(filled, CARD);
    expect(read.ok && read.sections.map(s => s.ref)).toEqual(["vif:1", "notes-1"]);
  });

  it("tells the AI not to teach, not to answer, and not to improve the learner's words", () => {
    expect(brief).toContain("You are not teaching them.");
    expect(brief).toContain("never give an answer");
    expect(brief).toContain("not corrected or improved");
  });

  it("states the pass mark and the spot check, so nobody is surprised by either", () => {
    expect(brief).toContain("7 is a pass");
    expect(brief).toContain("Hugh then asks the learner about 3 of the topics the record shows");
  });

  it("is the same file for the same topics", () => {
    expect(masteryBrief({ cardTitle: "Multicollinearity", milestoneId: CARD, topics })).toBe(brief);
  });

  it("names the download after the card", () => {
    expect(briefFileName("Multicollinearity & VIF: when to worry")).toBe("hugh-brief-multicollinearity-vif-when-to-worry.md");
    expect(briefFileName("???")).toBe("hugh-brief-card.md");
  });
});
