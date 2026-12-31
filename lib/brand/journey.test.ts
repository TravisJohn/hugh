import { describe, expect, it } from "vitest";
import { MASCOT_NAME } from "./edition";
import { BEFORE_YOU_SIGN_UP, HERE, MAX_NOTE, THERE, WAYS } from "./journey";

const EVERY_WORD = JSON.stringify([HERE, THERE, WAYS, BEFORE_YOU_SIGN_UP]);

describe("the front page's journey", () => {
  it("offers several ways for every place someone wants to get to, each with its own example", () => {
    for (const there of THERE) {
      const examples = WAYS.map(w => w.example[there.id]);
      expect(new Set(examples).size).toBe(WAYS.length);
    }
  });

  it("keeps every note short enough for its space, so the page never jumps", () => {
    for (const text of [...HERE, ...THERE].map(p => p.note)) expect(text.length).toBeLessThanOrEqual(MAX_NOTE);
  });

  it("never makes how someone works today sound bad", () => {
    for (const { title, blurb, note } of HERE) expect(`${title} ${blurb} ${note}`).not.toMatch(/behind the|outdated|old-fashioned|wrong|only/i);
  });

  it("leaves the mascot out while she is parked", () => {
    expect(EVERY_WORD).not.toContain(MASCOT_NAME);
  });

  it("keeps a composed tone, for readers deciding whether to trust it", () => {
    expect(EVERY_WORD).not.toMatch(/!|psst|ooh|hehe/i);
  });
});

describe("what a careful reader is told before signing up", () => {
  it("says to keep client work out, and that it isn't professional advice", () => {
    const answers = BEFORE_YOU_SIGN_UP.map(q => q.answer).join(" ");
    expect(answers).toMatch(/client names, figures and documents out/);
    expect(answers).toMatch(/doesn't advise on accounting, tax or audit/);
  });

  it("never claims an endorsement, a customer or a result that doesn't exist", () => {
    expect(EVERY_WORD).not.toMatch(/trusted by|guarantee|certified|award|proven|CPD/i);
  });
});
