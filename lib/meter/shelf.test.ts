import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS, type Answers, type Level } from "./questions";
import { COMING, PICKS, SHELF_SIZE, comingFor, pickHref, suggest } from "./shelf";

const all = (level: Level): Answers => ({ records: level, repeat: level, checking: level, ahead: level, ai: level });
const read = (...path: string[]) => readFileSync(join(process.cwd(), ...path), "utf8");

interface PackFile { cards: { conceptIds: string[] }[] }
interface CaseManifest { cases: { id: string; title: string; difficulty: string }[] }

describe("every suggestion opens something that exists", () => {
  const cases = (JSON.parse(read("public", "case-data", "manifest.json")) as CaseManifest).cases;

  it.each(PICKS.filter(p => p.kind === "boa").map(p => [p.title, p.ref]))("Boa: %s", (_title, ref) => {
    const [packId, conceptId] = ref.split(":");
    const pack = JSON.parse(read("content", "packs", `${packId}.json`)) as PackFile;
    // Card 0 starts in Learn, so it would look tried before it was opened.
    expect(pack.cards.findIndex(c => c.conceptIds.includes(conceptId))).toBeGreaterThan(0);
  });

  it.each(PICKS.filter(p => p.kind === "case").map(p => [p.title, p.ref, p.from] as const))("case: %s", (title, ref, from) => {
    expect(existsSync(join(process.cwd(), "public", "case-data", `${ref}.json`))).toBe(true);
    const listed = cases.find(c => c.id === ref);
    expect(listed?.title).toBe(title);
    // A hard case is a poor first meeting for someone at the traditional end.
    if (listed?.difficulty === "hard") expect(from).toBeGreaterThan(0);
  });

  it.each(PICKS.filter(p => p.kind === "drill").map(p => [p.title, p.ref]))("drill: %s", (_title, ref) => {
    expect(read("lib", "code", "groups.ts")).toContain(`"${ref}"`);
  });

  it("never offers something that is still being made", () => {
    const titles = new Set(PICKS.map(p => p.title));
    expect(COMING.filter(c => titles.has(c.title))).toEqual([]);
  });

  it("gives every pick its own id, because progress is kept by id", () => {
    expect(new Set(PICKS.map(p => p.id)).size).toBe(PICKS.length);
  });
});

describe("what gets suggested", () => {
  // Every possible set of answers: 3 levels in 5 areas.
  const everyone: Answers[] = Array.from({ length: 3 ** AREAS.length }, (_, n) => {
    const level = (i: number) => (Math.floor(n / 3 ** i) % 3) as Level;
    return { records: level(0), repeat: level(1), checking: level(2), ahead: level(3), ai: level(4) };
  });

  it("fills the shelf for everyone, with nothing too advanced for how they answered", () => {
    for (const answers of everyone) {
      const picks = suggest(answers);
      expect(picks).toHaveLength(SHELF_SIZE);
      expect(new Set(picks).size).toBe(SHELF_SIZE);
      expect(picks.filter(p => p.from > answers[p.area])).toEqual([]);
    }
  });

  it("leads with the area where someone works most traditionally", () => {
    expect(suggest({ ...all(2), ai: 0 })[0].area).toBe("ai");
    expect(suggest({ ...all(2), checking: 0 })[0].area).toBe("checking");
  });

  it("keeps to the gentle picks for someone who skipped the questions", () => {
    expect(suggest(null).every(p => p.from === 0)).toBe(true);
  });

  it("moves finished things to the back, and leaves started ones where they are", () => {
    const [first, second] = suggest(all(1));
    expect(suggest(all(1), { [first.id]: "proved" })[0]).toBe(second);
    expect(suggest(all(1), { [first.id]: "tried" })[0]).toBe(first);
  });

  it("says what is still being made only where it would help", () => {
    expect(comingFor(all(0))).toHaveLength(COMING.length);
    expect(comingFor(all(2))).toEqual([]);
  });

  it("links each kind to its own screen", () => {
    expect(PICKS.map(pickHref).every(h => /^\/(open\/[a-z0-9_-]+\/[a-z0-9_-]+|cases\/[a-z0-9-]+|code\/drill\?pack=[a-z-]+)$/.test(h))).toBe(true);
  });
});
