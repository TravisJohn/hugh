// ── MascotFigure — the drawing ──────────────────────────────────────────────
//
// Draws what lib/brand/mascot.ts resolves, and nothing else: no motion and no
// stylesheet, so the tab icon can be rendered from it outside the app. Mascot
// passes class names in to move the parts.

import { useId, type ReactNode, type SVGProps } from "react";
import {
  EYES, HEAD_PIVOT, NECK_BASE_Y, resolveMascot,
  type MascotFraming, type MascotMood, type MascotRender,
} from "@/lib/brand/mascot";
import { PlantDrawing, Pot } from "./PlantDrawing";
import * as P from "./mascotPaths";

const BLUE = "#4B90DE";
const SPOT = "#2455D6";
const LID = "#3D7FD0";
const CREAM = "#FBF3E0";
const CREAM_SHADE = "#E6D0A9";
const INK = "#1A3457";
const CORAL = "#FB716F";
const CORAL_SHADE = "#E0635F";
const WHITE = "#FDFDFB";
const WATER = "#8FD0FF";
const SKY = "#38BDF8";
const BADGE = "#CFE3FB";

/** A shadow over any of her colours. */
const SHADE = { fill: "#0B1A59", fillOpacity: 0.2 } as const;
const LINE = { fill: "none", stroke: INK, strokeWidth: 14, strokeLinecap: "round", strokeLinejoin: "round" } as const;

type Classes = Readonly<Record<string, string>>;

interface Props {
  mood?: MascotMood;
  framing?: MascotFraming;
  /** A course's growth, 0..1, as the plant on her coils. Leave it out for no plant. */
  growth?: number;
  /** Open her mouth to speak, in the moods whose mouth can. */
  talking?: boolean;
  classes?: Classes;
  svgProps?: SVGProps<SVGSVGElement>;
}

/** Everything a part needs: the resolved pose, the motion classes, and this drawing's own ids. */
interface Part {
  m: MascotRender;
  c: Classes;
  id: (name: string) => string;
  talking?: boolean;
}

const url = (id: string) => `url(#${id})`;

function Clip({ id, children }: { id: string; children: ReactNode }) {
  return <clipPath id={id}>{children}</clipPath>;
}

// ── Body ────────────────────────────────────────────────────────────────────

function LowerCoil({ c, id }: Part) {
  return (
    <>
      <defs>
        <Clip id={id("lower")}><path d={`${P.LOWER_COIL}Z`} /></Clip>
        <Clip id={id("strand")}><path d={P.STRAND} /></Clip>
        <Clip id={id("tail")}><path d={P.TAIL} /></Clip>
      </defs>
      <ellipse cx={966} cy={1592} rx={540} ry={42} fill="#000" fillOpacity={0.22} />
      <path d={`${P.LOWER_COIL}Z`} fill={BLUE} />
      <g clipPath={url(id("lower"))}>
        {P.LOWER_SPOTS.map((d) => <path key={d} d={d} fill={SPOT} />)}
        <path d={P.LOWER_SHADE} fillRule="evenodd" {...SHADE} />
        <path d={P.LOWER_RIM} fill={CREAM} />
        <path d={P.LOWER_RIM_SHADE} fill={CREAM_SHADE} />
      </g>
      <path d={P.LOWER_COIL} {...LINE} />
      <path d={P.STRAND} fill={BLUE} />
      <path d={P.STRAND_SPOT} fill={SPOT} />
      <g clipPath={url(id("strand"))}>
        <path d={P.STRAND_SHADE} {...SHADE} />
        <path d={P.TAIL_SHADE} {...SHADE} />
      </g>
      <path d={P.COIL_SHADOW} clipPath={url(id("lower"))} {...SHADE} />
      <path d={P.STRAND_GAP} {...LINE} />
      <path d={P.STRAND_EDGE} {...LINE} />
      <g className={c.tail}>
        <path d={P.TAIL} fill={BLUE} />
        <path d={P.TAIL_SHADE} clipPath={url(id("tail"))} {...SHADE} />
        <path d={P.TAIL} {...LINE} />
      </g>
    </>
  );
}

/** Drawn whole behind her neck; UpperCoilFront repeats the part in front of it. */
function UpperCoil({ id }: Part) {
  return (
    <>
      <defs>
        <Clip id={id("upper")}><path d={`${P.UPPER_COIL}Z`} /></Clip>
        <Clip id={id("front")}><path d={P.COIL_FRONT} /></Clip>
      </defs>
      <g id={id("coil")}>
        <path d={`${P.UPPER_COIL}Z`} fill={BLUE} />
        <g clipPath={url(id("upper"))}>
          {P.UPPER_SPOTS.map((d) => <path key={d} d={d} fill={SPOT} />)}
          <ellipse cx={926} cy={1257} rx={101} ry={59} fill={SPOT} />
          <path d={P.UPPER_SHADE_HOLE} {...SHADE} />
          <path d={P.UPPER_SHADE_SIDE} {...SHADE} />
          <path d={P.UPPER_RIM} fill={CREAM} />
          <path d={P.UPPER_RIM_SHADE} fill={CREAM_SHADE} />
        </g>
        <path d={P.UPPER_COIL} {...LINE} />
      </g>
    </>
  );
}

function UpperCoilFront({ id }: Part) {
  return (
    <>
      <g clipPath={url(id("front"))}><use href={`#${id("coil")}`} /></g>
      <path d={P.HOLE_EDGE} fill={INK} />
    </>
  );
}

function Neck({ m, c, id }: Part) {
  const bowShadow = <path d={P.BOW_LEFT + P.BOW_RIGHT + P.KNOT} transform="translate(4 18)" />;
  return (
    <>
      <defs>
        <Clip id={id("neck")}><path d={P.NECK} /></Clip>
        <Clip id={id("belly")}><path d={P.BELLY} /></Clip>
      </defs>
      <g className={c.moves} transform={`translate(0 ${NECK_BASE_Y}) scale(1 ${m.stretch}) translate(0 ${-NECK_BASE_Y})`}>
        <path d={P.NECK} fill={BLUE} />
        <g clipPath={url(id("neck"))}>
          <ellipse cx={1121} cy={806} rx={45} ry={58} fill={SPOT} transform="rotate(14 1121 806)" />
          <ellipse cx={1042} cy={989} rx={45} ry={57} fill={SPOT} transform="rotate(10 1042 989)" />
          <ellipse cx={1029} cy={1120} rx={39} ry={45} fill={SPOT} />
          <path d={P.NECK_SHADE} {...SHADE} />
          <g {...SHADE}>{bowShadow}</g>
          <path d={P.BELLY} fill={CREAM} />
          <g clipPath={url(id("belly"))} fill={CREAM_SHADE}>
            <path d={P.CHIN_SHADE} />
            <path d={P.BELLY_SHADE} />
            {bowShadow}
          </g>
        </g>
        <path d={P.NECK_LEFT} {...LINE} />
        <path d={P.NECK_RIGHT} {...LINE} />
      </g>
    </>
  );
}

function BowTie({ m, c, id }: Part) {
  const edge = { ...LINE, strokeWidth: 13 };
  return (
    <g className={c.moves} transform={`translate(0 ${m.bowLift})`}>
      <defs>
        <Clip id={id("bow")}><path d={P.BOW_LEFT + P.BOW_RIGHT} /></Clip>
        <Clip id={id("knot")}><path d={P.KNOT} /></Clip>
      </defs>
      <g className={m.motion === "dance" ? c.flap : undefined}>
        <path d={P.BOW_LEFT + P.BOW_RIGHT} fill={CORAL} />
        <path d={P.BOW_SHADE} fill={CORAL_SHADE} clipPath={url(id("bow"))} />
        <path d={P.BOW_LEFT} {...edge} />
        <path d={P.BOW_RIGHT} {...edge} />
        <path d={P.BOW_FOLD_LEFT} fill={INK} />
        <path d={P.BOW_FOLD_RIGHT} fill={INK} />
      </g>
      <path d={P.KNOT} fill={CORAL} />
      <path d={P.KNOT_SHADE} fill={CORAL_SHADE} clipPath={url(id("knot"))} />
      <path d={P.KNOT} {...edge} />
    </g>
  );
}

// ── Face ────────────────────────────────────────────────────────────────────

function starPath(x: number, y: number, radius: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? radius * 0.48 : radius;
    return `${(x + r * Math.cos(angle)).toFixed(1)} ${(y + r * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

function spiralPath(x: number, y: number, radius: number): string {
  const steps = 48;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i * Math.PI) / 9;
    const r = (radius * i) / steps;
    return `${(x + r * Math.cos(angle)).toFixed(1)} ${(y + r * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

function Eye({ side, m, c, id }: Part & { side: "left" | "right" }) {
  const eye = EYES[side];
  const index = side === "left" ? 0 : 1;
  const { x, y, rx, ry, pupil } = eye;
  const scale = m.eyeScale[index];
  const clip = id(`eye-${side}`);
  const lidLine = y - ry + m.lid;

  function look(): ReactNode {
    if (m.eyes === "happy") return <path d={`M${x - 42} ${y + 10}C${x - 30} ${y - 28} ${x + 30} ${y - 28} ${x + 42} ${y + 10}`} {...LINE} />;
    if (m.eyes === "closed") return <path d={`M${x - 42} ${y + 2}C${x - 28} ${y + 34} ${x + 28} ${y + 34} ${x + 42} ${y + 2}`} {...LINE} />;
    if (m.eyes === "stars") return <path className={c.beat} d={starPath(x, y + 2, 56)} fill="#FFD35C" stroke={INK} strokeWidth={10} strokeLinejoin="round" />;

    return (
      <g className={m.blinks ? c.blink : undefined}>
        <ellipse cx={side === "left" ? x : x + 4} cy={466} rx={side === "left" ? 45 : 50} ry={side === "left" ? 57 : 58} fill={INK} />
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={WHITE} />
        {m.eyes === "spirals" ? (
          <path className={c.spin} d={spiralPath(x, y, 34)} {...LINE} strokeWidth={9} />
        ) : (
          <>
            <defs><Clip id={clip}><ellipse cx={side === "left" ? x + 1.5 : x} cy={y} rx={side === "left" ? 39 : rx} ry={ry} /></Clip></defs>
            <g clipPath={url(clip)}>
              <g className={m.follows ? c.follows : undefined}>
                <g
                  className={c.moves}
                  transform={`translate(${pupil.x + m.gaze.x + m.cross[index]} ${pupil.y + m.gaze.y}) scale(${m.pupilScale})`}
                >
                  <ellipse rx={side === "left" ? 29 : 30} ry={side === "left" ? 40 : 42} fill={INK} />
                  <ellipse cx={side === "left" ? -3 : -8} cy={-17} rx={8.5} ry={10.5} fill={WHITE} />
                  {m.extra === "tears" && <ellipse cx={10} cy={17} rx={6} ry={7} fill={WHITE} />}
                </g>
              </g>
              {m.extra === "tears" && <ellipse cx={x} cy={y + ry + 4} rx={rx + 8} ry={24} fill={WATER} />}
              {m.lid > 0 && (
                <>
                  <rect x={x - 80} y={lidLine - 170} width={160} height={170} fill={LID} />
                  <path d={`M${x - 80} ${lidLine}H${x + 80}`} stroke={INK} strokeWidth={13} />
                </>
              )}
            </g>
          </>
        )}
      </g>
    );
  }

  const cy = y + 15;
  return <g className={c.moves} transform={`translate(${x} ${cy}) scale(${scale}) translate(${-x} ${-cy})`}>{look()}</g>;
}

/** The muzzle is cut to the lip line, so each lip line brings its own. */
const LIPS = {
  smile:  { muzzle: P.MUZZLES.smile,  line: P.SMILE },
  grin:   { muzzle: P.MUZZLES.smile,  line: P.SMILE },
  tongue: { muzzle: P.MUZZLES.smile,  line: P.SMILE },
  flat:   { muzzle: P.MUZZLES.flat,   line: P.FLAT },
  gasp:   { muzzle: P.MUZZLES.flat,   line: P.FLAT },
  teeth:  { muzzle: P.MUZZLES.flat,   line: P.FLAT },
  wobble: { muzzle: P.MUZZLES.wobble, line: P.WOBBLE },
  smirk:  { muzzle: P.MUZZLES.smirk,  line: P.SMIRK },
} as const;

function Mouth({ m, c, talking }: Part) {
  const thin = { ...LINE, strokeWidth: 12.5 };
  const smiles = m.mouth === "smile" || m.mouth === "grin" || m.mouth === "tongue";
  return (
    <>
      {(m.mouth === "grin" || (talking && m.mouth === "smile")) && (
        <g className={talking ? c.talk : undefined}>
          <path d={P.GRIN} fill="#6B1D33" />
          <path d={P.GRIN_TONGUE} fill={CORAL} />
        </g>
      )}
      {/* Tucked away without motion: scaled to nothing except as it flicks. */}
      {m.mouth === "smile" && !talking && c.flick && (
        <path className={c.flick} d={P.FLICK} fill="none" stroke={CORAL} strokeWidth={9} strokeLinecap="round" />
      )}
      <path className={m.mouth === "wobble" ? c.quiver : undefined} d={LIPS[m.mouth].line} {...thin} />
      {smiles && (
        <>
          <path d={P.DIMPLE_LEFT} fill={INK} />
          <path d={P.DIMPLE_RIGHT} fill={INK} />
        </>
      )}
      {m.mouth === "smirk" && <path d={P.SMIRK_DIMPLE} {...LINE} strokeWidth={11} />}
      {m.mouth === "gasp" && (
        <>
          <ellipse cx={915} cy={650} rx={47} ry={50} fill="#6B1D33" stroke={INK} strokeWidth={12.5} />
          <ellipse cx={915} cy={679} rx={28} ry={15} fill={CORAL} />
        </>
      )}
      {m.mouth === "teeth" && (
        <>
          <rect x={800} y={594} width={232} height={78} rx={36} fill={WHITE} stroke={INK} strokeWidth={12.5} />
          <path d={P.TEETH_LINES} {...LINE} strokeWidth={7} />
        </>
      )}
    </>
  );
}

function Drop({ x, y, scale = 1, className }: { x: number; y: number; scale?: number; className?: string }) {
  return (
    <g className={className}>
      <path
        transform={`translate(${x} ${y}) scale(${scale})`}
        d="M0 0C16 24 22 36 22 46C22 74-22 74-22 46C-22 36-16 24 0 0Z"
        fill={WATER} stroke={INK} strokeWidth={10} strokeLinejoin="round"
      />
    </g>
  );
}

function Glasses({ m, c }: Part) {
  const icon = m.framing === "icon";
  const frame = { d: P.GLASSES, fill: "none", strokeLinecap: "round" } as const;
  return (
    <g className={c.glasses} data-part="glasses">
      <path {...frame} stroke={INK} strokeWidth={icon ? 44 : 30} />
      <path {...frame} stroke={CORAL} strokeWidth={icon ? 26 : 14} />
      {!icon && <path className={c.glint} d={P.GLINT} fill="none" stroke="#FFF" strokeWidth={9} strokeLinecap="round" />}
    </g>
  );
}

const NOD: Record<MascotRender["motion"], string> = { sway: "nod", dance: "nod", woozy: "woozy", shiver: "shiver" };

function Head(part: Part) {
  const { m, c, id } = part;
  const muzzle = LIPS[m.mouth].muzzle;
  const brow = (index: 0 | 1, x: number) =>
    `translate(0 ${m.brow.lift[index]}) rotate(${m.brow.turn[index]} ${x} 372)`;

  return (
    <g className={c.moves} transform={`translate(0 ${m.headLift}) rotate(${m.tilt} ${HEAD_PIVOT.x} ${HEAD_PIVOT.y})`}>
      <defs><Clip id={id("head")}><path d={P.HEAD} /></Clip></defs>
      <g className={c[NOD[m.motion]]}>
        <path d={P.HEAD} fill={BLUE} />
        <g clipPath={url(id("head"))}>
          <path d={P.HEAD_SHADE} {...SHADE} />
          <path d={muzzle.fill} fill={CREAM} />
          <path d={muzzle.shade} fill={CREAM_SHADE} />
        </g>
        <Mouth {...part} />
        <Eye side="left" {...part} />
        <Eye side="right" {...part} />
        <path className={c.moves} d={P.BROW_LEFT} fill={INK} transform={brow(0, 818)} />
        <path className={c.moves} d={P.BROW_RIGHT} fill={INK} transform={brow(1, 1081)} />
        <path d={P.NOSE_LINE} fill="#3A78C3" />
        <path d={P.NOSTRIL_LEFT} fill={INK} />
        <path d={P.NOSTRIL_RIGHT} fill={INK} />
        {/* Left open where her chin meets her neck, as in the picture. */}
        <path d={P.HEAD_LINE} {...LINE} strokeWidth={m.line} />
        {[P.JAW_END, P.CHIN_END, P.CREASE_LEFT, P.CREASE_RIGHT].map((d) => <path key={d} d={d} fill={INK} />)}
        {m.blush && (
          <g fill={CORAL} fillOpacity={0.55}>
            <ellipse cx={772} cy={540} rx={34} ry={17} />
            <ellipse cx={1132} cy={534} rx={34} ry={17} />
          </g>
        )}
        {m.extra === "tears" && (
          <>
            <Drop x={790} y={530} scale={0.8} className={c.tear} />
            <Drop x={1100} y={532} scale={0.8} className={c.tearLate} />
          </>
        )}
        {m.extra === "sweat" && <Drop x={1165} y={330} className={c.sweat} />}
        {m.mouth === "tongue" && (
          <g className={c.blep}>
            <path d={P.TONGUE} fill="#EC4F74" stroke={INK} strokeWidth={12.5} strokeLinejoin="round" />
            <path d={P.TONGUE_LINE} {...LINE} strokeWidth={7} />
          </g>
        )}
        {m.watching && <Glasses {...part} />}
      </g>
    </g>
  );
}

// ── Around her ──────────────────────────────────────────────────────────────

/** Exported so the test can hold them inside the frame. */
export const DOTS = [[1290, 330, 17], [1345, 272, 24], [1418, 205, 32]] as const;
export const CONFETTI = [
  [470, 420, CORAL], [600, 250, CREAM], [430, 680, SKY], [1400, 330, CORAL],
  [1300, 210, CREAM], [1500, 560, SKY], [560, 820, CREAM], [1420, 800, CORAL],
] as const;
const SNORES = ["M1290 480H1335L1290 532H1335", "M1370 370H1428L1370 437H1428", "M1460 250H1532L1460 334H1532"] as const;

function Around({ m, c }: Part) {
  switch (m.extra) {
    case "dots":
      return <g className={c.dots} fill={SKY} data-part="dots">{DOTS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>;
    case "confetti":
      return (
        <g className={c.confetti} data-part="confetti">
          {CONFETTI.map(([x, y, fill], i) => (
            <rect key={x} x={x} y={y} width={34} height={20} rx={5} fill={fill} transform={`rotate(${i * 47} ${x} ${y})`} />
          ))}
        </g>
      );
    case "snore":
      return (
        <g className={c.snore} data-part="snore" fill="none" stroke={CREAM} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round">
          {SNORES.map((d) => <path key={d} d={d} />)}
        </g>
      );
    default:
      return null;
  }
}

/** Where the course's plant stands: on her upper coil, clear of her head. */
export const PLANT = { x: 1296, y: 1062, scale: 8.5 } as const;

const NO_CLASSES: Classes = {};

export default function MascotFigure({ mood = "idle", framing = "full", growth, talking, classes = NO_CLASSES, svgProps }: Props) {
  const prefix = useId().replace(/\W/g, "");
  const m = resolveMascot(mood, framing);
  const part: Part = { m, c: classes, id: (name) => `m${prefix}-${name}`, talking };
  const style = { "--tail": `${m.tail}s`, ...svgProps?.style } as React.CSSProperties;

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={m.viewBox} {...svgProps} style={classes === NO_CLASSES ? svgProps?.style : style}>
      {m.badge && (
        <>
          <defs><Clip id={part.id("badge")}><circle cx={m.badge.x} cy={m.badge.y} r={m.badge.r} /></Clip></defs>
          <circle cx={m.badge.x} cy={m.badge.y} r={m.badge.r} fill={BADGE} />
        </>
      )}
      <Around {...part} />
      {m.body && <LowerCoil {...part} />}
      {m.body && <UpperCoil {...part} />}
      <g clipPath={m.badge ? url(part.id("badge")) : undefined}>
        <g className={classes[m.motion === "dance" ? "dance" : "sway"]}>
          <Neck {...part} />
          {/* At icon size the bow would only be a red smudge under her chin. */}
          {framing !== "icon" && <BowTie {...part} />}
          <Head {...part} />
        </g>
      </g>
      {m.body && <UpperCoilFront {...part} />}
      {m.body && growth !== undefined && (
        <g transform={`translate(${PLANT.x} ${PLANT.y}) scale(${PLANT.scale})`}>
          <PlantDrawing growth={growth} className={classes.plant} />
          <Pot />
        </g>
      )}
    </svg>
  );
}
