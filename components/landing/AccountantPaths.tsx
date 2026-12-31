import { Scale, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * The two accountants this edition speaks to (PRD-accountants.md, section 2).
 *
 * Every line names something that is live today. There is no course on using AI
 * inside audit or month-end work yet, so this must not imply one; add that here
 * when it ships.
 */
const PATHS: readonly { icon: LucideIcon; chip: string; title: string; blurb: string; points: readonly string[] }[] = [
  {
    icon:  TrendingUp,
    chip:  "bg-sky-400/10 text-sky-400",
    title: "Moving into data",
    blurb: "You already think in numbers. Add the skills a data role asks for.",
    points: [
      "Statistics from the ground up, through to regression and forecasting",
      "Timed Python and SQL drills until the code comes naturally",
      "Business cases where you make the call, then see an expert's",
    ],
  },
  {
    icon:  Scale,
    chip:  "bg-amber-400/10 text-amber-400",
    title: "Staying, and adding AI",
    blurb: "Models are arriving in your work. Understand them well enough to question them.",
    points: [
      "How forecasts are made, and how far to trust one",
      "How outlier detection picks the entries that don't fit",
      "How AI models learn, and how to tell when one is wrong",
    ],
  },
];

export default function AccountantPaths() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {PATHS.map(({ icon: Icon, chip, title, blurb, points }) => (
        <div key={title} className="rounded-2xl border border-slate-700/50 bg-slate-800/30 p-6">
          <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${chip}`}>
            <Icon className="h-5 w-5" />
          </div>
          <h3 className="font-display text-xl font-medium text-white">{title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{blurb}</p>
          <ul className="mt-4 space-y-2">
            {points.map(point => (
              <li key={point} className="flex gap-2.5 text-sm leading-relaxed text-slate-300">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
