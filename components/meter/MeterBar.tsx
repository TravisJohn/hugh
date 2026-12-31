"use client";

import Mascot from "@/components/brand/Mascot";
import type { MeterReading } from "@/lib/meter/questions";

const WORDS: Record<MeterReading["band"], string> = {
  traditional: "Mostly traditional", between: "In between", modern: "Mostly modern",
};

/** Where they are today, with Boa's head as the marker. It says how they work, not how well. */
export default function MeterBar({ reading, onAsk }: { reading: MeterReading; onAsk: () => void }) {
  return (
    <div className="flex items-center gap-3 sm:gap-5">
      <div className="min-w-0 flex-1">
        <div
          role="meter"
          aria-label="How you work today, from traditional to modern"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={reading.position}
          aria-valuetext={WORDS[reading.band]}
          className="relative mx-4 h-2.5 rounded-full bg-gradient-to-r from-amber-300/70 via-sky-400/70 to-emerald-400/80"
        >
          <span
            className="absolute top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-slate-100 bg-[#0A0F1E] transition-[left] duration-700 motion-reduce:transition-none"
            style={{ left: `${reading.position}%` }}
          >
            <Mascot size={28} framing="icon" />
          </span>
        </div>
        <div className="mt-3.5 flex justify-between text-xs font-medium text-slate-400">
          <span>Traditional</span>
          <span>Modern</span>
        </div>
      </div>
      <button type="button" onClick={onAsk} className="min-h-11 shrink-0 rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white">
        Answer again
      </button>
    </div>
  );
}
