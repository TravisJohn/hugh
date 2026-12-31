import Image, { type StaticImageData } from "next/image";
import askShot from "@/public/landing/ask.webp";
import caseShot from "@/public/landing/case.webp";
import drillShot from "@/public/landing/drill.webp";
import proveShot from "@/public/landing/prove.webp";
import { COURSE_COUNT } from "@/lib/brand/chatter";

interface Way {
  title: string;
  blurb: string;
  accent: string;
  shot: StaticImageData;
  /** What the picture shows, for someone who cannot see it. */
  alt: string;
}

/**
 * The ways to learn that are live today (PRD-bola.md). The pictures are the
 * app's own screens with example words in them, and the page says so. Nothing
 * here may suggest a course or case about accounting itself: none exists yet.
 */
const WAYS: readonly Way[] = [
  {
    title:  "Talk it through with Boa",
    blurb:  `Pick one of ${COURSE_COUNT} courses and ask away. She explains data and AI in plain language, with examples from work you know. Every syllabus is checked against real sources.`,
    accent: "text-sky-300",
    shot:   askShot,
    alt:    "A chat with Boa about whether to delete an unusually large expense claim. She says to find out how it got there first.",
  },
  {
    title:  "Make the call",
    blurb:  "Step into a business case where something looks off. Choose what to do, see what it leads to, then compare with an expert. No code.",
    accent: "text-amber-300",
    shot:   caseShot,
    alt:    "A business case asking how to investigate a fraud model. One of the possible answers is selected.",
  },
  {
    title:  "Try it with your hands",
    blurb:  "Curious about code? Short Python and SQL drills run right in your browser, with the answer there to copy until you don't need it. Skip them if they're not for you.",
    accent: "text-emerald-300",
    shot:   drillShot,
    alt:    "A short Python drill with the example above and the learner's own typing below it.",
  },
  {
    title:  "Prove it in your own words",
    blurb:  "When you're ready, explain it back to Boa out loud. If you can teach it, you've got it. Speaking works in Chrome and Edge on a computer.",
    accent: "text-violet-300",
    shot:   proveShot,
    alt:    "Boa asks what to tell a colleague who wants to delete a large claim, and the learner answers in their own words.",
  },
];

export default function WaysToLearn() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <h2 className="text-center font-display text-3xl font-semibold text-white sm:text-4xl">
          A few ways to learn it
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-base leading-relaxed text-slate-400 sm:text-lg">
          People learn differently. Try them all and keep the ones that work for you.
        </p>

        <div className="mt-14 space-y-16 md:space-y-24">
          {WAYS.map((way, i) => (
            <div key={way.title} className="grid items-center gap-6 md:grid-cols-2 md:gap-14">
              <div className={i % 2 === 1 ? "md:order-2" : undefined}>
                <h3 className={`font-display text-2xl font-semibold sm:text-3xl ${way.accent}`}>{way.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-300 sm:text-lg">{way.blurb}</p>
              </div>
              <Image
                src={way.shot}
                alt={way.alt}
                sizes="(min-width: 768px) 460px, 100vw"
                className="h-auto w-full rounded-2xl border border-slate-700/70 shadow-2xl shadow-black/40"
              />
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-slate-500">
          These are real screens from the app, with example answers.
        </p>
      </div>
    </section>
  );
}
