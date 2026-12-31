import { describe, it, expect } from "vitest";
import { catalogListing } from "@/lib/packs/catalog";
import {
  CHATTER, COURSE_COUNT, INTRODUCTION, MAX_BIG_CHARS, MAX_CHARS, POKED, TONES,
  nextLine, readingTime, typingDelay,
} from "./chatter";
import { MASCOT_NAME } from "./edition";
import { FUNNY_FACES } from "./mascot";

const EVERYTHING = [...CHATTER, ...Object.values(POKED)];

describe("what Boa says", () => {
  it("claims exactly as many courses as the catalog offers", () => {
    expect(catalogListing()).toHaveLength(COURSE_COUNT);
  });

  it("starts with her own name, on screen and for a screen reader", () => {
    expect(CHATTER[0].text).toContain(MASCOT_NAME);
    expect(INTRODUCTION).toContain(MASCOT_NAME);
  });

  it("never wears the glasses, which mean a learner's work is being observed", () => {
    expect(EVERYTHING.filter(line => line.mood === "watching")).toEqual([]);
  });

  it("fits every line in the space kept for the bubble, so the page never jumps", () => {
    expect(EVERYTHING.filter(l => l.text.length > (l.big ? MAX_BIG_CHARS : MAX_CHARS[l.tone]))).toEqual([]);
  });

  it("uses every tone, never repeats a line, and changes face between lines", () => {
    expect(new Set(CHATTER.map(l => l.tone)).size).toBe(TONES.length);
    expect(new Set(EVERYTHING.map(l => l.text)).size).toBe(EVERYTHING.length);
    CHATTER.forEach((line, i) => expect(CHATTER[nextLine(i)].mood).not.toBe(line.mood));
  });

  it("answers a poke with the face she pulled", () => {
    FUNNY_FACES.forEach(face => expect(POKED[face].mood).toBe(face));
  });
});

describe("her timing", () => {
  it("keeps going round without introducing herself again", () => {
    expect(nextLine(0)).toBe(1);
    expect(nextLine(CHATTER.length - 1)).toBe(1);
  });

  it("breathes at punctuation and gives longer lines longer to read", () => {
    expect(typingDelay("say", "Hello.")).toBeGreaterThan(typingDelay("say", "Hello"));
    expect(readingTime("a much longer line")).toBeGreaterThan(readingTime("short"));
  });
});
