"use client";

import { ShieldCheck } from "lucide-react";

interface Props {
  /** What the record would score, once confirmed. */
  score:      number;
  /** How many topics were drawn. They stay hidden until the learner starts. */
  count:      number;
  minutes:    number;
  /** Spot checks left on this card today after this one. */
  checksLeft: number;
  onStart:    () => void;
}

/**
 * Between a record that would pass and the spot check that confirms it. The
 * draw is already made and held on the server, and its time has started; the
 * topics stay off screen until the learner presses Start.
 */
export default function SpotCheckIntro({ score, count, minutes, checksLeft, onStart }: Props) {
  const more = checksLeft === 0
    ? "This is your last spot check on this card today."
    : `After this one, you have ${checksLeft} more on this card today.`;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-2 py-2 md:px-6">
      <div className="w-full max-w-md space-y-4 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-sky-500/40 bg-sky-500/10">
          <ShieldCheck size={20} className="text-sky-300" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            Your record would score {score}<span className="text-lg font-normal text-slate-500">/10</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            To confirm it&apos;s yours, Hugh will ask about {count === 1 ? "one topic" : `${count} of the topics`} it showed, out loud and with no notes.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/40 px-4 py-3 text-left text-sm leading-relaxed text-slate-400">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500">The spot check</p>
          Each topic gets one follow-up if it needs one, and there&apos;s no skipping. Explain in your own words: the course&apos;s sentence read back doesn&apos;t count. Every topic has to hold up for your record to count. You have {minutes} minutes from now, and leaving before the end means it isn&apos;t confirmed. {more}
        </div>
        <button
          onClick={onStart}
          className="w-full rounded-2xl border border-sky-500/40 bg-sky-500/10 py-3.5 text-sm font-bold text-sky-300 transition-all hover:brightness-110"
        >
          Start the spot check
        </button>
      </div>
    </div>
  );
}
