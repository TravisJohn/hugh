import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MASCOT_NAME } from "./edition";
import { SHIFTS, WAYS } from "./journey";

const PAGE = ["app/page.tsx", "components/landing/Journey.tsx"].map(f => readFileSync(join(process.cwd(), f), "utf8")).join("\n");
const WORDS = JSON.stringify([SHIFTS, WAYS]);

describe("the front page's one message", () => {
  it("stays short enough to take in at a glance", () => {
    expect(SHIFTS.length).toBeLessThanOrEqual(3);
    for (const { now, next } of SHIFTS) expect(Math.max(now.length, next.length)).toBeLessThanOrEqual(40);
  });

  it("says it is still being built, because the AI engineering lessons don't exist yet", () => {
    expect(PAGE).toContain("while we build it");
  });

  it("promises no job, salary, endorsement or result", () => {
    expect(PAGE + WORDS).not.toMatch(/get hired|salary|job guarantee|guaranteed|trusted by|certified|award/i);
  });

  it("leaves the mascot out while she is parked", () => {
    expect(PAGE + WORDS).not.toContain(MASCOT_NAME);
    expect(PAGE).not.toContain("Mascot");
  });
});
