import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { PRODUCT } from "@/lib/brand/edition";

// Learn teaches only from its catalog (narrow Learn, phase 2), so the app must
// stop promising open topics (PRD-narrow-learn.md, row 9). These are the
// promises it used to make, matched as whole phrases so an unrelated comment
// can't trip the guard.
const RETIRED_PROMISES: readonly RegExp[] = [
  /you can learn anything/i,
  /any data or analytics topic of your own/i,
  /paste a job description/i,
  // The mock-interview trainer and the paid plan it sold (PRD-bola.md). Neither exists.
  /AI interviewer/i,
  /free sessions/i,
  /upgrade to Bola Pro/i,
  // One audience was tried and dropped on 2026-12-31. That idea is a separate app.
  /\bfor accountants\b/i,
];

const ROOT = process.cwd();

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx|ts)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("the app no longer promises what it does not do", () => {
  it("leaves no retired promise anywhere a learner could read it", () => {
    const hits = ["app", "components"].flatMap(dir => sourceFiles(join(ROOT, dir)))
      .flatMap(file => {
        const text = readFileSync(file, "utf8");
        return RETIRED_PROMISES.filter(p => p.test(text)).map(p => `${relative(ROOT, file)}: ${p.source}`);
      });
    expect(hits).toEqual([]);
  });

  it("names the page by what Bola now is: a bunch of learning apps, for nobody in particular", () => {
    const layout = readFileSync(join(ROOT, "app", "layout.tsx"), "utf8");
    expect(layout).toContain("const TITLE = `${PRODUCT}: a bunch of learning apps`;");
    expect(PRODUCT).toBe("Bola");
  });
});
