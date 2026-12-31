import { describe, it, expect } from "vitest";
import {
  EYES, FUNNY_FACES, LOOK_TRAVEL, MASCOT_FRAMES, MASCOT_MOODS, MASCOT_POSES, PLANT_MAX_STEM,
  courseGrowth, headPoint, lookAt, nextFace, parseMascotMood, plantFor, resolveMascot,
  type MascotFraming, type Point,
} from "./mascot";

const FRAMINGS: MascotFraming[] = ["full", "head", "icon"];

/** Every mood at every framing, labelled for the test name. */
const EVERY_MASCOT = MASCOT_MOODS.flatMap((mood) =>
  FRAMINGS.map((framing) => ({ mood, framing, m: resolveMascot(mood, framing) })),
);

/** Points around the edge of her head: bumps, cheeks and chin. */
const HEAD_EDGE: Point[] = [
  { x: 838, y: 315 }, { x: 1072, y: 308 }, { x: 750, y: 440 }, { x: 1169, y: 385 },
  { x: 693, y: 551 }, { x: 1246, y: 551 }, { x: 775, y: 670 }, { x: 1169, y: 670 }, { x: 950, y: 726 },
];

describe("parseMascotMood", () => {
  it("keeps every known mood", () => {
    for (const mood of MASCOT_MOODS) expect(parseMascotMood(mood)).toBe(mood);
  });

  it("falls back to idle for anything else, so a bad mood shows her calm rather than broken", () => {
    for (const value of [undefined, null, "", "IDLE", "angry", 3, {}]) expect(parseMascotMood(value)).toBe("idle");
  });
});

describe("a pupil never leaves its eye", () => {
  it.each(EVERY_MASCOT)("$mood, $framing", ({ m }) => {
    for (const [index, eye] of [EYES.left, EYES.right].entries()) {
      // The pointer's pull adds to the gaze in moods that follow it, in any direction.
      const pull = m.follows ? LOOK_TRAVEL : 0;
      for (const [px, py] of [[0, 0], [pull, 0], [-pull, 0], [0, pull], [0, -pull]]) {
        const dx = eye.pupil.x - eye.x + m.gaze.x + m.cross[index] + px;
        const dy = eye.pupil.y - eye.y + m.gaze.y + py;
        // The pupil's centre stays well inside the white, so an eye is never left blank.
        expect((dx / eye.rx) ** 2 + (dy / eye.ry) ** 2).toBeLessThan(0.75);
      }
    }
  });

  it("pulls a pupil the same, limited distance however far away the pointer is", () => {
    for (const [dx, dy] of [[9000, 0], [-9000, 9000], [0, -400]]) {
      const look = lookAt(dx, dy);
      expect(Math.hypot(look.x, look.y)).toBeCloseTo(LOOK_TRAVEL, 6);
    }
    expect(lookAt(0, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe("glasses are the watching signal", () => {
  it.each(FRAMINGS)("%s: worn exactly when she is watching, so a learner can always tell", (framing) => {
    expect(MASCOT_MOODS.filter((mood) => resolveMascot(mood, framing).watching)).toEqual(["watching"]);
  });

  it("is never one of the faces she pulls for fun", () => {
    for (const face of FUNNY_FACES) expect(MASCOT_POSES[face].watching).toBe(false);
  });
});

describe("her head stays in frame", () => {
  it.each(MASCOT_MOODS)("%s: the whole figure, however far her neck stretches", (mood) => {
    const m = resolveMascot(mood);
    const f = MASCOT_FRAMES.full;
    for (const edge of HEAD_EDGE) {
      const p = headPoint(edge, m);
      expect(p.x).toBeGreaterThan(f.x);
      expect(p.x).toBeLessThan(f.x + f.size);
      expect(p.y).toBeGreaterThan(f.y);
    }
  });

  it.each(MASCOT_MOODS)("%s: inside the round badges", (mood) => {
    for (const framing of ["head", "icon"] as const) {
      const m = resolveMascot(mood, framing);
      for (const edge of HEAD_EDGE) {
        const p = headPoint(edge, m);
        expect(Math.hypot(p.x - m.badge!.x, p.y - m.badge!.y)).toBeLessThan(m.badge!.r + 4);
      }
    }
  });
});

describe("badges", () => {
  it.each(["head", "icon"] as const)("%s: no coils, and nothing floating outside the circle", (framing) => {
    for (const mood of MASCOT_MOODS) {
      const m = resolveMascot(mood, framing);
      expect(m.body).toBe(false);
      expect(["none", "tears", "sweat"]).toContain(m.extra);
      expect(m.headLift).toBeCloseTo(0, 9);
    }
  });
});

describe("nextFace", () => {
  it("never repeats the face she is pulling, so every poke changes something", () => {
    for (const face of FUNNY_FACES) {
      for (let i = 0; i <= 20; i++) expect(nextFace(face, i / 20)).not.toBe(face);
    }
  });

  it("can reach every face from rest", () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => nextFace("idle", i / 200)));
    expect([...seen].sort()).toEqual([...FUNNY_FACES].sort());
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
