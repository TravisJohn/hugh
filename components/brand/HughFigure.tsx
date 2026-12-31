// ── HughFigure — the drawing ────────────────────────────────────────────────
//
// Pure SVG, with no stylesheet of its own: HughMascot passes the motion classes
// in, and scripts/render-hugh-icon.tsx renders the same drawing with none for
// the tab icon. What he looks like in each mood is decided in lib/brand/hugh.ts.

import type { ReactNode, SVGProps } from "react";
import {
  EYE, HAND, SHOULDER, THINKING_DOTS, TRAY,
  lidPath, resolveHugh,
  type HughFraming, type HughMood, type HughRender,
} from "@/lib/brand/hugh";
import { PlantDrawing, Pot } from "./PlantDrawing";

export interface HughClasses {
  body?: string;
  breathe?: string;
  hop?: string;
  bow?: string;
  arm?: string;
  brow?: string;
  blink?: string;
  pupil?: string;
  follows?: string;
  ripple?: string;
  pulse?: string;
  dots?: string;
  steam?: string;
  sway?: string;
}

const HAIR = "#F4F1EA";
const OUTLINE = "#7F93AE";
const SKIN = { face: "#F3C9A4", ear: "#E8B48C", nose: "#E8A97E", lid: "#DFA97E" } as const;
const COAT = { cloth: "#2F6FB5", lapel: "#1E4F8A", trousers: "#1E2F52" } as const;
const INK = "#0F172A";
const GOLD = "#F2C661";
const TIE = { cloth: "#E5484D", knot: "#F46A6E", edge: "#A92A36" } as const;

/** The hair is drawn around a small head at (60, 60); this fits it to Hugh's. */
const HAIR_FIT = "translate(100 82) scale(1.3) translate(-60 -60)";

const HAIR_PUFFS: readonly (readonly [number, number, number])[] = [
  [28, 52, 9], [24, 41, 10], [31, 29, 11], [44, 22, 10], [58, 20, 9], [72, 21, 10], [86, 28, 11],
  [94, 39, 9], [91, 49, 7], [38, 38, 11], [50, 32, 11], [70, 32, 11], [82, 38, 11],
];

function cx(...names: (string | false | undefined)[]): string | undefined {
  return names.filter(Boolean).join(" ") || undefined;
}

function Hair({ fine }: { fine: boolean }) {
  return (
    <g transform={HAIR_FIT}>
      <g fill={HAIR}>
        {HAIR_PUFFS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
      </g>
      {fine && (
        <>
          <path
            d="M20 52q-6 1-10-4M18 38q-7-2-8-9M27 22q-5-5-3-11M43 15q-1-6 4-9M59 13q1-5 7-6M76 13q5-2 6-7M93 22q6-1 8-7M101 36q5 0 8-5"
            fill="none" stroke={HAIR} strokeWidth={3.2} strokeLinecap="round"
          />
          <path
            d="M22 46q-3-5 0-10M30 34q-2-7 4-12M43 27q0-6 5-9M73 26q1-5-3-9M86 33q3-6-1-12M95 46q3-5 0-10"
            fill="none" stroke="#CFD8E4" strokeWidth={1.3} strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

function Fringe() {
  return (
    <path
      transform={HAIR_FIT} fill={HAIR}
      d="M35 43Q34 27 60 27Q86 27 85 43Q80 32 72 34Q67 29 60 33Q53 29 48 34Q40 32 35 43z"
    />
  );
}

function Eye({ side, hugh, classes }: { side: -1 | 1; hugh: HughRender; classes: HughClasses }) {
  const at = `translate(${100 + side * EYE.offsetX} ${EYE.y})`;
  if (hugh.eyeShape === "smile") {
    return <path transform={at} d="M-9 4Q0-9 9 4" fill="none" stroke={INK} strokeWidth={hugh.fine ? 4.5 : 6} strokeLinecap="round" />;
  }
  const rx = EYE.rx * hugh.eyeScale;
  const ry = EYE.ry * hugh.eyeScale;
  return (
    <g transform={at}>
      <g className={cx(hugh.blinks && classes.blink)}>
        <ellipse rx={rx} ry={ry} fill="#fff" stroke="#B9C6D8" strokeWidth={1} />
        {/* The gaze is an attribute, so the drawing is right with no stylesheet;
            following the pointer adds to it, and only poses that look straight
            ahead may follow. */}
        <g transform={`translate(${hugh.pupil.x.toFixed(2)} ${hugh.pupil.y.toFixed(2)})`}>
          <g className={cx(classes.pupil, hugh.follows && classes.follows)}>
            <circle r={EYE.pupil} fill={INK} />
            <circle cx={-2} cy={-2.4} r={2} fill="#fff" />
          </g>
        </g>
        {hugh.lid > 0 && <path d={lidPath(rx + 0.5, ry + 0.5, hugh.lid)} fill={SKIN.lid} />}
      </g>
    </g>
  );
}

function Brow({ side, hugh, classes }: { side: -1 | 1; hugh: HughRender; classes: HughClasses }) {
  // The monocle's brow does the acting; the other follows at less than half.
  const tilt = side === 1 ? hugh.brow.tilt : hugh.brow.tilt * 0.4;
  return (
    <g className={classes.brow} transform={`translate(${100 + side * EYE.offsetX} ${EYE.y - 17 - hugh.brow.lift}) rotate(${tilt})`}>
      <path
        transform={`scale(${side} 1)`}
        d="M-11 4Q-9-5 3-5Q13-4 14 4Q6-1-11 4z"
        fill={HAIR} stroke={OUTLINE} strokeWidth={hugh.fine ? 1.2 : 2} strokeLinejoin="round"
      />
    </g>
  );
}

function Monocle({ fine }: { fine: boolean }) {
  return (
    <g transform={`translate(${100 + EYE.offsetX} ${EYE.y})`} fill="none" stroke={GOLD}>
      <circle r={14.5} strokeWidth={fine ? 2.8 : 4.5} />
      {fine && <path d="M13 7Q24 22 17 40" strokeWidth={1.5} />}
    </g>
  );
}

function Moustache() {
  return (
    <path
      transform="translate(100 112)" fill={HAIR} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round"
      d="M0-3Q-9-10-18-3Q-24 3-32-1Q-27 12-14 10Q-4 9 0 3Q4 9 14 10Q27 12 32-1Q24 3 18-3Q9-10 0-3z"
    />
  );
}

function BowTie() {
  return (
    <g transform="translate(100 134)" stroke={TIE.edge} strokeWidth={1.5} strokeLinejoin="round">
      <path d="M0 0L-19-10Q-22 0-19 10zM0 0L19-10Q22 0 19 10z" fill={TIE.cloth} />
      <circle r={5} fill={TIE.knot} />
    </g>
  );
}

function Head({ hugh, classes }: { hugh: HughRender; classes: HughClasses }) {
  return (
    <>
      <circle cx={58} cy={92} r={8} fill={SKIN.ear} />
      <circle cx={142} cy={92} r={8} fill={SKIN.ear} />
      <path d="M100 46C130 46 142 66 142 90C142 116 122 128 100 128C78 128 58 116 58 90C58 66 70 46 100 46z" fill={SKIN.face} />
      <Fringe />
      <Eye side={-1} hugh={hugh} classes={classes} />
      <Eye side={1} hugh={hugh} classes={classes} />
      <Brow side={-1} hugh={hugh} classes={classes} />
      <Brow side={1} hugh={hugh} classes={classes} />
      <Monocle fine={hugh.fine} />
      {hugh.eyeShape === "smile" && (
        <g fill="#FF8FA0" opacity={0.7}>
          <ellipse cx={69} cy={103} rx={6} ry={3.5} />
          <ellipse cx={131} cy={103} rx={6} ry={3.5} />
        </g>
      )}
      <Moustache />
      <ellipse cx={100} cy={102} rx={8} ry={6.5} fill={SKIN.nose} />
    </>
  );
}

function Glove({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={HAND.r} fill="#fff" stroke={OUTLINE} strokeWidth={1.3} />;
}

function Teacup({ steam }: { steam?: string }) {
  return (
    <g>
      <path className={steam} d="M-4-22q-3-4 0-8t0-8M4-22q-3-4 0-8t0-8" fill="none" stroke="#CBD5E1" strokeOpacity={0.6} strokeWidth={1.8} strokeLinecap="round" />
      <path d="M10-14q9-1 8 5t-10 5" fill="none" stroke="#F8FAFC" strokeWidth={2.6} />
      <path d="M-12-18H12Q12-1 4-1H-4Q-12-1-12-18z" fill="#F8FAFC" stroke={OUTLINE} strokeWidth={1} />
      <path d="M-11.500-13H11.500Q11-10 10.600-9H-10.600Q-11-10-11.500-13z" fill="#38BDF8" />
    </g>
  );
}

function TrayArm({ carries }: { carries: ReactNode }) {
  return (
    <>
      <path d="M136 142Q158 160 174 150" fill="none" stroke={COAT.cloth} strokeWidth={15} strokeLinecap="round" />
      <g transform={`translate(${TRAY.x} ${TRAY.y})`}>
        {carries}
        <ellipse cy={2} rx={TRAY.rx} ry={4} fill="#93A1B5" />
        <ellipse rx={TRAY.rx} ry={3.6} fill="#E8EEF6" />
      </g>
      <Glove x={TRAY.x - 1} y={TRAY.y + 11} />
    </>
  );
}

function FreeArm({ turn, className }: { turn: number; className?: string }) {
  return (
    <g className={className} transform={`rotate(${turn} ${SHOULDER.x} ${SHOULDER.y})`}>
      <path d="M66 142Q52 154 50 170" fill="none" stroke={COAT.cloth} strokeWidth={15} strokeLinecap="round" />
      <Glove x={HAND.x} y={HAND.y} />
    </g>
  );
}

function Legs() {
  return (
    <>
      <path d="M80 176h16v24H80zM104 176h16v24h-16z" fill={COAT.trousers} />
      <path d="M70 205q0-9 12-9h14v9zM130 205q0-9-12-9h-14v9z" fill="#0A1020" stroke="#4B5F85" strokeWidth={1.2} />
    </>
  );
}

function Tailcoat() {
  return (
    <>
      <path d="M72 130Q100 118 128 130Q142 138 140 164L146 196L122 186H78L54 196L60 164Q58 138 72 130z" fill={COAT.cloth} />
      <path d="M84 126L100 184L116 126z" fill="#F8FAFC" />
      <path d="M82 126L70 142L82 148L98 186L100 178zM118 126L130 142L118 148L102 186L100 178z" fill={COAT.lapel} />
      <circle cx={100} cy={158} r={2.4} fill={INK} />
      <circle cx={100} cy={169} r={2.4} fill={INK} />
    </>
  );
}

export interface HughFigureProps {
  mood?: HughMood;
  framing?: HughFraming;
  /** A course's growth, 0..1, shown as the plant on his tray. Leave it out and he serves tea. */
  growth?: number;
  classes?: HughClasses;
  svgProps?: SVGProps<SVGSVGElement>;
}

export default function HughFigure({ mood = "idle", framing = "full", growth, classes = {}, svgProps }: HughFigureProps) {
  const hugh = resolveHugh(mood, framing);
  const motion = hugh.motion === "still" ? undefined : classes[hugh.motion];
  const carries = growth === undefined
    ? <Teacup steam={classes.steam} />
    : <g transform="scale(1.15)"><PlantDrawing growth={growth} className={classes.sway} /><Pot /></g>;

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={hugh.viewBox} overflow={hugh.body ? "visible" : undefined} {...svgProps}>
      {hugh.body && <ellipse cx={100} cy={206} rx={52} ry={5} fill="#050A16" opacity={0.55} />}
      {hugh.ring && (
        <circle
          data-part="ring" className={classes[hugh.ring.motion]}
          cx={hugh.ring.x} cy={hugh.ring.y} r={hugh.ring.radius}
          fill="none" stroke="#38BDF8" strokeWidth={hugh.ring.stroke}
        />
      )}
      <g className={cx(classes.body, motion)}>
        {hugh.body && <Legs />}
        <Hair fine={hugh.fine} />
        {hugh.body && <TrayArm carries={carries} />}
        <Tailcoat />
        <Head hugh={hugh} classes={classes} />
        <BowTie />
        {hugh.body && <FreeArm turn={hugh.arm} className={classes.arm} />}
      </g>
      {hugh.dots && (
        <g className={classes.dots} fill="#38BDF8">
          {THINKING_DOTS.map((dot) => <circle key={dot.x} cx={dot.x} cy={dot.y} r={dot.r} />)}
        </g>
      )}
    </svg>
  );
}
