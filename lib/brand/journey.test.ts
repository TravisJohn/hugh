import { describe, expect, it } from "vitest";
import { BEFORE_YOU_SIGN_UP, GREETING, HERE, MAX_SPEECH, THERE, WAYS } from "./journey";

const EVERY_WORD = JSON.stringify([GREETING, HERE, THERE, WAYS, BEFORE_YOU_SIGN_UP]);

describe("the front page's journey", () => {
  it("offers several ways for every place someone wants to get to, each with its own example", () => {
    for (const there of THERE) {
      const examples = WAYS.map(w => w.example[there.id]);
      expect(new Set(examples).size).toBe(WAYS.length);
    }
  });

  it("keeps what Boa says short enough for its space, so the page never jumps", () => {
    for (const text of [GREETING, ...[...HERE, ...THERE].map(p => p.reply)]) expect(text.length).toBeLessThanOrEqual(MAX_SPEECH);
  });

  it("never makes how someone works today sound bad", () => {
    for (const { title, blurb, reply } of HERE) expect(`${title} ${blurb} ${reply}`).not.toMatch(/behind the|outdated|old-fashioned|wrong|only/i);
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
