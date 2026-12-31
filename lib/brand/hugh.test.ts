import { describe, it, expect } from "vitest";
import {
  EYE, EYE_MARGIN, HAND, HUGH_FRAMES, HUGH_MOODS, HUGH_POSES, PLANT_MAX_STEM, PUPIL_TRAVEL,
  RIPPLE_GROWTH, THINKING_DOTS, TRAY,
  courseGrowth, handAt, lidPath, lookAt, parseHughMood, plantFor, pupilOffset, resolveHugh,
  type HughFraming, type Point,
} from "./hugh";

const FRAMINGS: HughFraming[] = ["full", "head", "icon"];

/** Every mood at every framing, labelled for the test name. */
const EVERY_HUGH = HUGH_MOODS.flatMap((mood) =>
  FRAMINGS.map((framing) => ({ mood, framing, hugh: resolveHugh(mood, framing) })),
);

/** The furthest a pupil's edge gets from its eye's centre, in the eye's narrow direction. */
const pupilEdge = (p: Point) => Math.hypot(p.x, p.y) + EYE.pupil;

function expectInside(framing: HughFraming, p: Point, radius: number) {
  const f = HUGH_FRAMES[framing];
  expect(p.x - radius).toBeGreaterThanOrEqual(f.x);
  expect(p.y - radius).toBeGreaterThanOrEqual(f.y);
  expect(p.x + radius).toBeLessThanOrEqual(f.x + f.size);
  expect(p.y + radius).toBeLessThanOrEqual(f.y + f.size);
}

describe("parseHughMood", () => {
  it("keeps every known mood", () => {
    for (const mood of HUGH_MOODS) expect(parseHughMood(mood)).toBe(mood);
  });

  it("falls back to idle for anything else, so a bad mood shows a calm Hugh rather than a broken one", () => {
    for (const value of [undefined, null, "", "IDLE", "angry", 3, {}]) expect(parseHughMood(value)).toBe("idle");
  });
});

describe("a pupil never leaves its eye", () => {
  it.each(EVERY_HUGH)("$mood, $framing", ({ hugh }) => {
    expect(pupilEdge(hugh.pupil)).toBeLessThanOrEqual(EYE.rx * hugh.eyeScale - EYE_MARGIN + 1e-9);
  });

  it("holds however far away the pointer is", () => {
    for (const [dx, dy] of [[9000, 0], [-9000, 9000], [0, -1], [0, 0]]) {
      expect(pupilEdge(lookAt(dx, dy))).toBeLessThanOrEqual(EYE.rx - EYE_MARGIN + 1e-9);
    }
  });

  it("follows the pointer only in moods that look straight ahead, since the look adds to the gaze", () => {
    for (const mood of HUGH_MOODS) {
      if (HUGH_POSES[mood].follows) expect(resolveHugh(mood).pupil).toEqual({ x: 0, y: 0 });
    }
    expect(HUGH_POSES.idle.follows).toBe(true);
  });

  it("clamps an over-long gaze and leaves a short one alone", () => {
    const long = pupilOffset({ x: 5, y: -5 });
    expect(Math.hypot(long.x, long.y)).toBeCloseTo(PUPIL_TRAVEL, 6);
    expect(pupilOffset({ x: 0.5, y: 0 })).toEqual({ x: PUPIL_TRAVEL / 2, y: 0 });
  });
});

describe("the ring is the watching signal", () => {
  it.each(FRAMINGS)("%s: shows exactly when Hugh is watching, so a learner can always tell", (framing) => {
    expect(HUGH_MOODS.filter((mood) => resolveHugh(mood, framing).ring !== null)).toEqual(["watching"]);
  });

  it.each(FRAMINGS)("%s: stays inside the frame, even at the end of its ripple", (framing) => {
    const ring = resolveHugh("watching", framing).ring!;
    const growth = ring.motion === "ripple" ? RIPPLE_GROWTH : 1;
    expectInside(framing, ring, (ring.radius + ring.stroke / 2) * growth);
  });
});

describe("the whole figure stays in frame", () => {
  it.each(HUGH_MOODS)("%s: his free hand", (mood) => {
    expectInside("full", handAt(HUGH_POSES[mood].arm), HAND.r);
  });

  it("his tray, and the thinking dots", () => {
    expectInside("full", TRAY, TRAY.rx);
    for (const dot of THINKING_DOTS) expectInside("full", dot, dot.r);
  });

  it("raises his hand to greet, and holds it near his chin to think", () => {
    expect(handAt(HUGH_POSES.noticed.arm).y).toBeLessThan(handAt(0).y - 40);
    const chin = handAt(HUGH_POSES.thinking.arm);
    expect(Math.hypot(chin.x - 100, chin.y - 128)).toBeLessThan(20);
  });
});

describe("cropped framings", () => {
  it.each(["head", "icon"] as const)("%s: no tray, no dots, and nothing that hops or bows out of the crop", (framing) => {
    for (const mood of HUGH_MOODS) {
      const hugh = resolveHugh(mood, framing);
      expect(hugh.body).toBe(false);
      expect(hugh.dots).toBe(false);
      expect(["breathe", "still"]).toContain(hugh.motion);
    }
  });

  it("drops the fine lines only at icon size, where they would blur", () => {
    expect(FRAMINGS.filter((framing) => !resolveHugh("idle", framing).fine)).toEqual(["icon"]);
  });
});

describe("lidPath", () => {
  it("covers nothing at 0 and turns the long way round past half", () => {
    expect(lidPath(10, 10, 0)).toBe("M0 -10A10 10 0 0 1 0 -10Z");
    expect(lidPath(10, 10, 0.5)).toBe("M-10 0A10 10 0 0 1 10 0Z");
    expect(lidPath(10, 10, 0.75)).toContain(" 0 1 1 ");
  });

  it("clamps a cover outside 0..1 rather than drawing NaN", () => {
    expect(lidPath(10, 10, 9)).toBe(lidPath(10, 10, 1));
    expect(lidPath(10, 10, -9)).toBe(lidPath(10, 10, 0));
  });
});

describe("the plant means real progress", () => {
  it("measures mastered cards out of all of them", () => {
    expect(courseGrowth(3, 12)).toBe(0.25);
    expect(courseGrowth(12, 12)).toBe(1);
  });

  it("grows nothing for an empty course, and never past full", () => {
    expect(courseGrowth(0, 0)).toBe(0);
    expect(courseGrowth(5, 0)).toBe(0);
    expect(courseGrowth(-1, 10)).toBe(0);
    expect(courseGrowth(13, 12)).toBe(1);
  });

  it("flowers only when every card is mastered, for every length of course", () => {
    for (let total = 1; total <= 40; total++) {
      for (let mastered = 0; mastered <= total; mastered++) {
        expect(plantFor(courseGrowth(mastered, total)).top === "flower").toBe(mastered === total);
      }
    }
  });

  it("shows the first mastered card, however long the course, so the first win is visible", () => {
    expect(plantFor(0)).toEqual({ stem: 0, leaves: 0, top: "none" });
    expect(plantFor(courseGrowth(1, 40)).leaves).toBeGreaterThan(0);
  });

  it("never shrinks as cards are mastered", () => {
    const stems = Array.from({ length: 13 }, (_, n) => plantFor(courseGrowth(n, 12)).stem);
    expect(stems).toEqual([...stems].sort((a, b) => a - b));
    expect(stems.at(-1)).toBe(PLANT_MAX_STEM);
  });

  it("treats a growth that is not a number as a seed", () => {
    expect(plantFor(Number.NaN).stem).toBe(0);
  });
});
