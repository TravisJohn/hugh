// ── Hugh — the mascot, as geometry and poses ────────────────────────────────
//
// Hugh is a small gentleman butler with a mad professor's hair: white cloud,
// bushy brows and moustache, one monocle, a red bow tie and a tray. He replaced
// the Orb (a blue ball with one eye), which every screen left in its resting
// pose and which had no way to show a reaction.
//
// Everything that decides how he looks is plain data here.
// components/brand/HughFigure.tsx only draws what `resolveHugh` returns, and
// the tab icon is rendered from that same drawing (scripts/render-hugh-icon.tsx).
//
// Four rules the tests hold:
//
//   1. A pupil never leaves its eye, in any mood or while following a pointer.
//
//   2. The ring shows exactly when Hugh is watching, at every framing. It is
//      the "Hugh is observing you" signal, so a learner can always tell.
//
//   3. Nothing he holds or raises leaves the frame.
//
//   4. The plant on his tray means real progress and nothing else. It flowers
//      only when every card is mastered. With no course in view he carries tea.
//
// Units are viewBox units. Hugh stands on (100, 206) and is about 200 tall.

export const HUGH_MOODS = ["idle", "watching", "thinking", "noticed", "puzzled", "pleased", "bow"] as const;
export type HughMood = (typeof HUGH_MOODS)[number];

/**
 * "full" is the whole figure with his tray. "head" crops to head and bow tie.
 * "icon" is a plainer head for 32px and under, where the hair's wisps and the
 * monocle's chain would only blur; the tab icon uses it too.
 */
export type HughFraming = "full" | "head" | "icon";

export interface Point {
  x: number;
  y: number;
}

export interface Frame extends Point {
  /** Frames are square. */
  size: number;
}

export const HUGH_FRAMES: Record<HughFraming, Frame> = {
  full: { x: -6, y: 0,  size: 212 },
  head: { x: 26, y: 2,  size: 148 },
  icon: { x: 36, y: 17, size: 128 },
};

export const EYE = { y: 88, offsetX: 17, rx: 10.5, ry: 11.5, pupil: 6 } as const;
/** How far a pupil moves from the centre of its eye at full gaze. */
export const PUPIL_TRAVEL = 3.5;
/** The least gap kept between a pupil and the edge of its eye. */
export const EYE_MARGIN = 1;

/** The arm that is free to move turns about the shoulder; the other holds the tray. */
export const SHOULDER: Point = { x: 66, y: 142 };
export const HAND: Point & { r: number } = { x: 50, y: 176, r: 8.5 };
export const TRAY: Point & { rx: number } = { x: 181, y: 134, rx: 22 };

/** Three dots rising off his hair while he thinks. Full framing only. */
export const THINKING_DOTS: readonly (Point & { r: number })[] = [
  { x: 160, y: 40, r: 5 },
  { x: 172, y: 28, r: 3.8 },
  { x: 181, y: 18, r: 2.8 },
];

export type HughMotion = "breathe" | "hop" | "bow" | "still";

interface HughPose {
  /** Which way he looks: a direction, each axis -1..1. */
  gaze: Point;
  /** True when his eyes may follow the pointer (components/brand/PointerGaze.tsx). */
  follows: boolean;
  /** 1 is resting size. */
  eyeScale: number;
  /** How much of each eye the lid covers, 0..1. */
  lid: number;
  eyeShape: "open" | "smile";
  /** The brows: how far they rise, and how far the monocle's brow tilts, in degrees. */
  brow: { lift: number; tilt: number };
  /** The free arm's turn about the shoulder, in degrees. 0 hangs at his side. */
  arm: number;
  motion: HughMotion;
  blinks: boolean;
  /** Whether Hugh is observing. Drawn as the ring. */
  watching: boolean;
  dots: boolean;
}

const RESTING: HughPose = {
  gaze: { x: 0, y: 0 }, follows: true, eyeScale: 1, lid: 0, eyeShape: "open",
  brow: { lift: 0, tilt: 0 }, arm: 0, motion: "breathe", blinks: true, watching: false, dots: false,
};

export const HUGH_POSES: Record<HughMood, HughPose> = {
  idle:     RESTING,
  // Looking down at the work, with the ring on.
  watching: { ...RESTING, gaze: { x: 0, y: 0.4 }, follows: false, watching: true, brow: { lift: 1, tilt: 0 }, arm: -8 },
  // Up and away, a hand to his chin.
  thinking: { ...RESTING, gaze: { x: 0.7, y: -0.7 }, follows: false, lid: 0.2, blinks: false, brow: { lift: 3, tilt: -10 }, arm: -128, dots: true },
  // A raised hand: hello, or "I have a suggestion".
  noticed:  { ...RESTING, eyeScale: 1.15, brow: { lift: 6, tilt: 0 }, arm: 115, motion: "hop" },
  // One brow up, one lid down. For when something went wrong.
  puzzled:  { ...RESTING, gaze: { x: -0.6, y: 0.2 }, follows: false, lid: 0.32, brow: { lift: 3, tilt: 14 }, arm: 35 },
  pleased:  { ...RESTING, follows: false, eyeShape: "smile", blinks: false, brow: { lift: 5, tilt: 0 }, arm: 140, motion: "hop" },
  // Presenting something finished.
  bow:      { ...RESTING, follows: false, eyeShape: "smile", blinks: false, brow: { lift: 5, tilt: 0 }, arm: -70, motion: "bow" },
};

/** A ring that ripples outward (full) or pulses in place (cropped). */
export interface HughRing extends Point {
  radius: number;
  stroke: number;
  motion: "ripple" | "pulse";
}

export interface HughRender {
  viewBox: string;
  framing: HughFraming;
  /** The pupils' offset from the centre of each eye. */
  pupil: Point;
  follows: boolean;
  eyeScale: number;
  lid: number;
  eyeShape: "open" | "smile";
  brow: { lift: number; tilt: number };
  arm: number;
  motion: HughMotion;
  blinks: boolean;
  ring: HughRing | null;
  dots: boolean;
  /** Legs, arms and tray. Off when cropped to his head. */
  body: boolean;
  /** Hair wisps and strands, and the monocle's chain. Off at icon size. */
  fine: boolean;
}

/**
 * Turns any value into a mood. Anything unknown becomes "idle", so a bad mood
 * from a future observer shows a calm Hugh rather than a broken one.
 */
export function parseHughMood(value: unknown): HughMood {
  return HUGH_MOODS.find((mood) => mood === value) ?? "idle";
}

/** Where the pupils sit for a gaze. Longer than 1 is clamped, so they stay in the eye. */
export function pupilOffset(gaze: Point): Point {
  const length = Math.hypot(gaze.x, gaze.y);
  const scale = (length > 1 ? 1 / length : 1) * PUPIL_TRAVEL;
  return { x: gaze.x * scale, y: gaze.y * scale };
}

/** The distance, in px, at which a pointer pulls the pupils as far as they go. */
const FULL_LOOK_PX = 160;

/** Where the pupils sit to look at a pointer this many px from Hugh's eyes. */
export function lookAt(dx: number, dy: number): Point {
  return pupilOffset({ x: dx / FULL_LOOK_PX, y: dy / FULL_LOOK_PX });
}

/** Where his free hand ends up once the arm has turned. */
export function handAt(armDegrees: number): Point {
  const turn = (armDegrees * Math.PI) / 180;
  const dx = HAND.x - SHOULDER.x;
  const dy = HAND.y - SHOULDER.y;
  return {
    x: SHOULDER.x + dx * Math.cos(turn) - dy * Math.sin(turn),
    y: SHOULDER.y + dx * Math.sin(turn) + dy * Math.cos(turn),
  };
}

/** The ripple grows to this in HughMascot.module.css; the ring must fit even then. */
export const RIPPLE_GROWTH = 1.12;

function ringFor(framing: HughFraming): HughRing {
  const frame = HUGH_FRAMES[framing];
  const half = frame.size / 2;
  const centre = { x: frame.x + half, y: frame.y + half };
  if (framing === "full") return { ...centre, radius: 92, stroke: 2.5, motion: "ripple" };
  const stroke = framing === "icon" ? 6 : 3;
  return { ...centre, radius: half - stroke / 2 - 0.5, stroke, motion: "pulse" };
}

/** Everything HughFigure draws for a mood at a framing. */
export function resolveHugh(mood: HughMood, framing: HughFraming = "full"): HughRender {
  const pose = HUGH_POSES[mood];
  const frame = HUGH_FRAMES[framing];
  const full = framing === "full";
  const moves = pose.motion === "hop" || pose.motion === "bow";

  return {
    viewBox: `${frame.x} ${frame.y} ${frame.size} ${frame.size}`,
    framing,
    pupil: pupilOffset(pose.gaze),
    follows: pose.follows,
    eyeScale: pose.eyeScale,
    lid: pose.lid,
    eyeShape: pose.eyeShape,
    brow: pose.brow,
    arm: pose.arm,
    // A hop or a bow would carry his head out of a cropped frame.
    motion: !full && moves ? "still" : pose.motion,
    blinks: pose.blinks,
    ring: pose.watching ? ringFor(framing) : null,
    dots: pose.dots && full,
    body: full,
    fine: framing !== "icon",
  };
}

/** The part of an eye a lid covers, as an SVG path about the eye's own centre. */
export function lidPath(rx: number, ry: number, cover: number): string {
  const c = Math.min(1, Math.max(0, cover));
  const y = -ry + c * 2 * ry;
  const x = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2));
  const n = (value: number) => Number(value.toFixed(2));
  return `M${n(-x)} ${n(y)}A${n(rx)} ${n(ry)} 0 ${y > 0 ? 1 : 0} 1 ${n(x)} ${n(y)}Z`;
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
