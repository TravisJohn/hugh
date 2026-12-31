// ── Journey — what I do now, and what I'll be able to do ────────────────────

import { ArrowDown, ArrowRight } from "lucide-react";
import { SHIFTS, WAYS } from "@/lib/brand/journey";

const ROW = "grid items-center gap-x-6 md:grid-cols-[minmax(0,1fr)_72px_minmax(0,1fr)] lg:gap-x-10";

export default function Journey() {
  return (
    <div className="rounded-2xl border border-[#2A3F66] bg-[#0C1425] px-5 py-6 shadow-[0_0_90px_rgba(37,99,235,0.28)] sm:px-8 md:px-10 md:py-7">
      <div aria-hidden="true" className={`${ROW} hidden pb-4 text-base md:grid`}>
        <p className="text-slate-400">Where I am</p>
        <span />
        <p className="font-medium text-sky-300">Where I want to be</p>
      </div>

      <ul className="divide-y divide-[#1E2D4A] md:border-t md:border-[#1E2D4A]">
        {SHIFTS.map(({ now, next }) => (
          <li key={now} className={`${ROW} gap-y-1.5 py-4 text-lg leading-snug lg:text-xl`}>
            <p className="text-slate-400"><span className="sr-only">Today: </span>{now}</p>
            <span aria-hidden="true" className="text-[#4C9BFF]">
              <ArrowRight size={24} className="hidden md:mx-auto md:block" />
              <ArrowDown size={20} className="md:hidden" />
            </span>
            <p className="font-semibold text-white"><span className="sr-only">Next: </span>{next}</p>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-3 border-t border-[#1E2D4A] pt-5 lg:flex-row lg:items-center lg:justify-between">
        <p className="font-medium text-sky-300">How I get there</p>
        <ul className="flex flex-wrap gap-2">
          {WAYS.map(way => <li key={way} className="rounded-full border border-[#2B4A7D] bg-[#0F1D38] px-4 py-1.5 text-slate-200">{way}</li>)}
        </ul>
      </div>
    </div>
  );
}
