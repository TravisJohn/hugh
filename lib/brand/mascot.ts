// ── The mascot, as poses ────────────────────────────────────────────────────
//
// A blue boa in a coral bow tie, traced from a picture Travis chose. Everything
// that decides how she looks in a mood is plain data here;
// components/brand/MascotFigure.tsx only draws what `resolveMascot` returns, and
// the tab icon is rendered from that same drawing (scripts/render-mascot-icon.tsx).
//
// The files say "mascot" and not her name, because the product's name is still
// being decided.
//
// Four rules the tests hold:
//
//   1. A pupil never leaves its eye, in any mood or while following a pointer.
//
//   2. She wears glasses exactly when she is watching, at every framing, and never
//      for fun. They are the "your work is being observed" signal.
//
//   3. Nothing she raises or shows leaves the frame.
//
//   4. The plant beside her means real progress and nothing else. It flowers only
//      when every card is mastered.
//
// Units are the source picture's own pixels (1932 wide).

/** For the app's own states. */
const EVERYDAY_MOODS = ["idle", "watching", "thinking", "hello", "puzzled", "celebrating"] as const;

/**
 * Faces she pulls for fun. They tease about habits, never about a wrong answer:
 * a learner who is laughed at for trying stops trying.
 */
export const FUNNY_FACES = [
  "sideEye", "smug", "shocked", "starstruck", "puppyEyes", "dizzy", "tongueOut", "awkward", "asleep",
] as const;

export const MASCOT_MOODS = [...EVERYDAY_MOODS, ...FUNNY_FACES] as const;
export type MascotMood = (typeof MASCOT_MOODS)[number];
export type FunnyFace = (typeof FUNNY_FACES)[number];

/**
 * "full" is all of her. "head" is a round badge of head and bow tie. "icon" is a
 * tighter badge with bigger eyes and a heavier line, for 32px and under; the tab
 * icon uses it too.
 */
export type MascotFraming = "full" | "head" | "icon";

export interface Point {
  x: number;
  y: number;
}

export interface Frame extends Point {
  /** Frames are square. */
  size: number;
}

export const MASCOT_FRAMES: Record<MascotFraming, Frame> = {
  full: { x: 216, y: 150, size: 1500 },
  head: { x: 648, y: 236, size: 644 },
  icon: { x: 668, y: 217, size: 600 },
};

/** Each eye's white, and where its pupil rests, off-centre as in the picture. */
export const EYES = {
  left:  { x: 817.6, y: 475, rx: 37.5, ry: 55, pupil: { x: 833.6, y: 481.5 } },
  right: { x: 1069,  y: 477, rx: 45,   ry: 57, pupil: { x: 1059.5, y: 483 } },
} as const;

/** How far a pupil moves towards a pointer, at most. */
export const LOOK_TRAVEL = 11;

/** Her neck stretches from here, and her head tilts about there. */
export const NECK_BASE_Y = 1210;
export const HEAD_PIVOT: Point = { x: 985, y: 690 };

/** Left and right, as the viewer sees them. */
export type Pair = readonly [left: number, right: number];

interface MascotPose {
  /** Neck length. 1 is the picture's. */
  stretch: number;
  /** Head tilt in degrees. */
  tilt: number;
  /** How far both pupils move, and how far each moves sideways on its own. */
  gaze: Point;
  cross: Pair;
  /** True when her eyes may follow the pointer (components/brand/PointerGaze.tsx). */
  follows: boolean;
  pupilScale: number;
  eyeScale: Pair;
  /** How far the lids come down. 0 is fully open. */
  lid: number;
  brow: { lift: Pair; turn: Pair };
  eyes: "open" | "happy" | "closed" | "stars" | "spirals";
  mouth: "smile" | "grin" | "flat" | "wobble" | "smirk" | "gasp" | "teeth" | "tongue";
  motion: "sway" | "dance" | "woozy" | "shiver";
  /** Seconds for one flick of the tail. */
  tail: number;
  blinks: boolean;
  /** Whether she is observing. Drawn as the glasses. */
  watching: boolean;
  blush: boolean;
  /** Small things around her. Full figure only, apart from tears and sweat. */
  extra: "none" | "dots" | "confetti" | "snore" | "tears" | "sweat";
}

const RESTING: MascotPose = {
  stretch: 1, tilt: 0, gaze: { x: 0, y: 0 }, cross: [0, 0], follows: true, pupilScale: 1, eyeScale: [1, 1], lid: 0,
  brow: { lift: [0, 0], turn: [0, 0] }, eyes: "open", mouth: "smile", motion: "sway", tail: 3.4,
  blinks: true, watching: false, blush: false, extra: "none",
};

export const MASCOT_POSES: Record<MascotMood, MascotPose> = {
  idle:        RESTING,
  watching:    { ...RESTING, stretch: 1.07, eyeScale: [1.06, 1.06], brow: { lift: [-14, -14], turn: [0, 0] }, watching: true },
  thinking:    { ...RESTING, stretch: 0.98, tilt: -6, gaze: { x: 7, y: -13 }, follows: false, brow: { lift: [0, -16], turn: [0, 0] }, extra: "dots" },
  hello:       { ...RESTING, stretch: 1.1, tilt: 5, brow: { lift: [-14, -14], turn: [0, 0] }, mouth: "grin", tail: 0.7 },
  puzzled:     { ...RESTING, stretch: 0.95, tilt: 12, gaze: { x: -8, y: -3 }, follows: false, brow: { lift: [-18, 9], turn: [0, 0] } },
  celebrating: { ...RESTING, stretch: 1.06, follows: false, blinks: false, brow: { lift: [-12, -12], turn: [0, 0] }, eyes: "happy", mouth: "grin", motion: "dance", tail: 0.42, extra: "confetti" },

  sideEye:     { ...RESTING, stretch: 0.97, tilt: 7, gaze: { x: -24, y: 8 }, follows: false, lid: 46, brow: { lift: [14, -12], turn: [0, 0] }, mouth: "flat" },
  smug:        { ...RESTING, stretch: 1.05, tilt: -7, gaze: { x: 5, y: 0 }, follows: false, lid: 42, brow: { lift: [2, -13], turn: [0, 0] }, mouth: "smirk", blush: true },
  shocked:     { ...RESTING, stretch: 1.1, pupilScale: 0.42, eyeScale: [1.26, 1.26], blinks: false, brow: { lift: [-17, -17], turn: [0, 0] }, mouth: "gasp", motion: "shiver" },
  starstruck:  { ...RESTING, stretch: 1.08, follows: false, blinks: false, eyeScale: [1.12, 1.12], brow: { lift: [-14, -14], turn: [0, 0] }, eyes: "stars", mouth: "grin", tail: 0.5, blush: true },
  puppyEyes:   { ...RESTING, stretch: 0.88, tilt: -4, gaze: { x: 0, y: -3 }, cross: [-6, 6], follows: false, pupilScale: 1.34, eyeScale: [1.22, 1.22], brow: { lift: [-12, -12], turn: [-24, 24] }, mouth: "wobble", extra: "tears" },
  dizzy:       { ...RESTING, stretch: 0.96, follows: false, blinks: false, eyeScale: [1.12, 1.12], brow: { lift: [-16, -4], turn: [14, 14] }, eyes: "spirals", mouth: "wobble", motion: "woozy" },
  tongueOut:   { ...RESTING, tilt: 10, gaze: { x: 0, y: 6 }, cross: [9, -20], follows: false, pupilScale: 0.85, eyeScale: [1.3, 0.86], brow: { lift: [-15, 10], turn: [0, 0] }, mouth: "tongue", tail: 0.6 },
  awkward:     { ...RESTING, stretch: 0.93, tilt: -5, gaze: { x: 15, y: -6 }, follows: false, pupilScale: 0.72, brow: { lift: [-16, -16], turn: [-16, 16] }, mouth: "teeth", extra: "sweat" },
  asleep:      { ...RESTING, stretch: 0.84, tilt: 15, follows: false, blinks: false, brow: { lift: [12, 12], turn: [0, 0] }, eyes: "closed", tail: 6, extra: "snore" },
};

export interface MascotRender extends MascotPose {
  viewBox: string;
  framing: MascotFraming;
  /** How far the neck's stretch moves her bow tie and her head, in y. */
  bowLift: number;
  headLift: number;
  /** Coils, tail and ground. Off in the badges. */
  body: boolean;
  /** The round ground behind a badge. */
  badge: (Point & { r: number }) | null;
  /** The weight of her head's outline. */
  line: number;
}

/**
 * Turns any value into a mood. Anything unknown becomes "idle", so a bad mood
 * from a future observer shows her calm rather than broken.
 */
export function parseMascotMood(value: unknown): MascotMood {
  return MASCOT_MOODS.find((mood) => mood === value) ?? "idle";
}

/** The distance, in px, at which a pointer pulls the pupils as far as they go. */
const FULL_LOOK_PX = 180;

/** How far the pupils move to look at a pointer this many px from her eyes. */
export function lookAt(dx: number, dy: number): Point {
  const scale = LOOK_TRAVEL / Math.max(FULL_LOOK_PX, Math.hypot(dx, dy));
  return { x: dx * scale, y: dy * scale };
}

/** Where a point drawn at y on the neck, or on what it carries, moves to as it stretches. */
const stretchShift = (y: number, stretch: number) => (1 - stretch) * (NECK_BASE_Y - y);

const BOW_Y = 845;
const HEAD_LINE = 14;

/** Everything MascotFigure draws for a mood at a framing. */
export function resolveMascot(mood: MascotMood, framing: MascotFraming = "full"): MascotRender {
  const pose = MASCOT_POSES[mood];
  const frame = MASCOT_FRAMES[framing];
  const full = framing === "full";
  const icon = framing === "icon";
  const half = frame.size / 2;
  // A stretched neck or a full tilt would push her head out of a badge.
  const stretch = full ? pose.stretch : 1;
  const eyeBoost = icon ? 1.12 : 1;

  return {
    ...pose,
    viewBox: `${frame.x} ${frame.y} ${frame.size} ${frame.size}`,
    framing,
    stretch,
    tilt: full ? pose.tilt : pose.tilt / 2,
    eyeScale: [pose.eyeScale[0] * eyeBoost, pose.eyeScale[1] * eyeBoost],
    bowLift: stretchShift(BOW_Y, stretch),
    headLift: stretchShift(HEAD_PIVOT.y + 10, stretch),
    extra: full || (framing === "head" && (pose.extra === "tears" || pose.extra === "sweat")) ? pose.extra : "none",
    body: full,
    badge: full ? null : { x: frame.x + half, y: frame.y + half, r: half },
    line: icon ? 24 : HEAD_LINE,
  };
}

/** Where a point on her head ends up once her neck has stretched and her head has tilted. */
export function headPoint(p: Point, pose: Pick<MascotRender, "tilt" | "headLift">): Point {
  const turn = (pose.tilt * Math.PI) / 180;
  const dx = p.x - HEAD_PIVOT.x;
  const dy = p.y - HEAD_PIVOT.y;
  return {
    x: HEAD_PIVOT.x + dx * Math.cos(turn) - dy * Math.sin(turn),
    y: HEAD_PIVOT.y + dx * Math.sin(turn) + dy * Math.cos(turn) + pose.headLift,
  };
}

/** A face to pull when poked: any but the last one. `random` is 0..1. */
export function nextFace(previous: MascotMood, random: number): FunnyFace {
  const faces = FUNNY_FACES.filter((face) => face !== previous);
  return faces[Math.min(faces.length - 1, Math.floor(random * faces.length))];
}

// ── The plant ───────────────────────────────────────────────────────────────

/** A course's share of mastered cards, 0..1. A course with no cards has grown nothing. */
export function courseGrowth(mastered: number, total: number): number {
  if (!(total > 0) || !(mastered > 0)) return 0;
  return Math.min(1, mastered / total);
}

export interface Plant {
  /** Stem height above the pot, in the plant's own units. 0 is a seed. */
  stem: number;
  leaves: 0 | 1 | 2;
  top: "none" | "bud" | "flower";
}

export const PLANT_MAX_STEM = 19;
const PLANT_MIN_STEM = 7;

/** What a course's growth looks like. The flower is kept for a finished course. */
export function plantFor(growth: number): Plant {
  const g = Number.isFinite(growth) ? Math.min(1, Math.max(0, growth)) : 0;
  if (g === 0) return { stem: 0, leaves: 0, top: "none" };
  return {
    stem: PLANT_MIN_STEM + g * (PLANT_MAX_STEM - PLANT_MIN_STEM),
    leaves: g > 0.2 ? 2 : 1,
    top: g === 1 ? "flower" : g > 0.6 ? "bud" : "none",
  };
}
