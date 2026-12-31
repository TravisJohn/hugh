// ── CoursePlant — a course's progress, as the plant from her coils ───────────

import { courseGrowth } from "@/lib/brand/mascot";
import { PlantDrawing, Pot } from "./PlantDrawing";

interface Props {
  mastered: number;
  total: number;
  className?: string;
}

/** The plant and the count beside it. The count is the accessible text. */
export default function CoursePlant({ mastered, total, className = "" }: Props) {
  return (
    <span className={`flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-400 ${className}`}>
      <svg viewBox="-19 -40 38 40" width={24} height={25} aria-hidden="true">
        <PlantDrawing growth={courseGrowth(mastered, total)} />
        <Pot />
      </svg>
      <span className="tabular-nums">
        {mastered} of {total}<span className="hidden sm:inline"> mastered</span>
      </span>
    </span>
  );
}
