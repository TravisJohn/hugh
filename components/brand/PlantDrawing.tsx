// ── The plant that grows with a course ──────────────────────────────────────
//
// Drawn upward from (0, 0), the rim of its pot. She keeps it on her coils, and
// CoursePlant shows it on its own. Its stages are decided in lib/brand/mascot.ts.

import { plantFor } from "@/lib/brand/mascot";

const STEM = "#34B56A";
const LEAF = { light: "#5EDB8B", dark: "#46C878" } as const;
const PETAL = "#FDA4AF";

/** How far the pot's rim sits above the surface the plant stands on. */
const POT_HEIGHT = 8;

export function Pot() {
  return <path d="M-8.500-9h17l-2.500 9h-12z" fill="#C9744B" />;
}

function Leaf({ side, y, scale }: { side: -1 | 1; y: number; scale: number }) {
  return (
    <path
      transform={`translate(0 ${y}) scale(${side * scale} ${scale})`}
      d="M0 0q7-9 15-5q-4 9-15 5z" fill={side === 1 ? LEAF.light : LEAF.dark}
    />
  );
}

export function PlantDrawing({ growth, className }: { growth: number; className?: string }) {
  const plant = plantFor(growth);
  const tip = -plant.stem;
  if (plant.leaves === 0) return <ellipse data-stage="seed" cy={-POT_HEIGHT - 0.8} rx={7.5} ry={1.3} fill="#5B3420" />;

  const leafScale = 0.6 + growth * 0.4;
  // Leaves sit at the tip of a seedling, and lower once there is a bud above them.
  const leafY = tip + (plant.top === "none" ? 1 : 7);
  return (
    <g transform={`translate(0 ${-POT_HEIGHT})`}>
      <g className={className} data-stage={plant.top === "none" ? `leaves-${plant.leaves}` : plant.top}>
        <path d={`M0 2V${tip}`} stroke={STEM} strokeWidth={2.6} strokeLinecap="round" />
        <Leaf side={1} y={leafY} scale={leafScale} />
        {plant.leaves === 2 && <Leaf side={-1} y={leafY + 1.5} scale={leafScale} />}
        {plant.top === "bud" && <ellipse cy={tip - 2} rx={4} ry={5.5} fill={PETAL} />}
        {plant.top === "flower" && (
          <g transform={`translate(0 ${tip - 1})`}>
            {[0, 72, 144, 216, 288].map((turn) => (
              <ellipse key={turn} cy={-5} rx={4} ry={5.5} fill={PETAL} transform={`rotate(${turn})`} />
            ))}
            <circle r={3.3} fill="#FDE68A" />
          </g>
        )}
      </g>
    </g>
  );
}
