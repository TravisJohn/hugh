import { describe, expect, it } from "vitest";
import { MAX_CHARS } from "./chatter";
import { HERE, THERE, WAYS } from "./journey";

describe("the front page's journey", () => {
  it("offers several ways for every place someone wants to get to, each with its own example", () => {
    for (const there of THERE) {
      const examples = WAYS.map(w => w.example[there.id]);
      expect(new Set(examples).size).toBe(WAYS.length);
    }
  });

  it("gives Boa a reply that fits her bubble, and never the glasses", () => {
    for (const place of [...HERE, ...THERE]) {
      expect(place.reply.length).toBeLessThanOrEqual(MAX_CHARS.say);
      expect(place.mood).not.toBe("watching");
    }
  });

  it("never makes how someone works today sound bad", () => {
    for (const { title, blurb, reply } of HERE) expect(`${title} ${blurb} ${reply}`).not.toMatch(/behind|outdated|old-fashioned|wrong|only/i);
  });
});
