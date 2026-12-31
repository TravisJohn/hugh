import { describe, expect, it } from "vitest";
import { AREAS, BAND_LINES, QUESTIONS, areasToStartWith, parseMeterBody, readMeter, type Answers } from "./questions";

const all = (level: 0 | 1 | 2): Answers => ({ records: level, repeat: level, checking: level, ahead: level, ai: level });

describe("the meter", () => {
  it("asks about every area exactly once", () => {
    expect(QUESTIONS.map(q => q.area)).toEqual([...AREAS]);
  });

  it("puts the most traditional answers at one end and the most modern at the other", () => {
    expect(readMeter(all(0))).toEqual({ position: 0, band: "traditional" });
    expect(readMeter(all(1))).toEqual({ position: 50, band: "between" });
    expect(readMeter(all(2))).toEqual({ position: 100, band: "modern" });
  });

  it("starts with the areas where someone works the traditional way", () => {
    expect(areasToStartWith({ ...all(2), ai: 0, ahead: 1 }).slice(0, 2)).toEqual(["ai", "ahead"]);
  });

  it("never calls a way of working bad", () => {
    for (const line of Object.values(BAND_LINES)) expect(line).not.toMatch(/behind|only|outdated|old|still|catch up/i);
  });
});

describe("what may be saved", () => {
  it("accepts five answers, or a skip", () => {
    expect(parseMeterBody({ answers: all(1) })).toEqual({ answers: all(1) });
    expect(parseMeterBody({ skipped: true })).toEqual({ answers: null });
  });

  it.each([
    ["nothing", null], ["an empty body", {}], ["a list", []],
    ["a missing answer", { answers: { records: 0, repeat: 0, checking: 0, ahead: 0 } }],
    ["a level that doesn't exist", { answers: { ...all(1), ai: 3 } }],
    ["a level sent as text", { answers: { ...all(1), ai: "1" } }],
    ["a skip that also carries answers", { skipped: true, answers: { ai: 1 } }],
  ])("refuses %s", (_label, body) => {
    expect(parseMeterBody(body)).toBeNull();
  });
});
