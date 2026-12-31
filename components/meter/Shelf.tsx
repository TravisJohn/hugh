"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Mascot from "@/components/brand/Mascot";
import type { SaveState } from "@/hooks/useMeter";
import { AREA_NAMES, BAND_LINES, readMeter, type Answers } from "@/lib/meter/questions";
import { NOTHING_TRIED, type ShelfState } from "@/lib/meter/progress";
import { comingFor, suggest } from "@/lib/meter/shelf";
import MeterBar from "./MeterBar";
import PickCard from "./PickCard";

interface Props {
  answers:     Answers | null;
  state:       ShelfState | null;
  unread:      boolean;
  save:        SaveState;
  onAsk:       () => void;
  onSaveAgain: () => void;
}

const LINK = "font-semibold text-sky-300 underline-offset-2 transition-colors hover:text-sky-200 hover:underline";

export default function Shelf({ answers, state, unread, save, onAsk, onSaveAgain }: Props) {
  const { progress, provable } = state ?? NOTHING_TRIED;
  const picks   = suggest(answers, progress);
  const coming  = comingFor(answers);
  const reading = answers ? readMeter(answers) : null;

  return (
    <section className="flex w-full max-w-5xl flex-col gap-[clamp(0.6rem,2.2vh,1.4rem)]">
      <div className="flex items-center gap-3 sm:gap-5">
        <Mascot size={104} mood="hello" label="Boa" className="h-[clamp(60px,14vh,104px)] w-[clamp(60px,14vh,104px)] shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-semibold text-balance text-slate-50 sm:text-3xl">
            {reading ? "Here's what I'd try next" : "Here are some good places to start"}
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            {reading
              ? BAND_LINES[reading.band]
              : <>Tell me how you work today and I&apos;ll pick better ones. <button type="button" onClick={onAsk} className={LINK}>Answer five questions</button></>}
          </p>
        </div>
      </div>

      {reading && <MeterBar reading={reading} onAsk={onAsk} />}

      {/* A read or a save that failed is said, never shown as "nothing yet". */}
      {(unread || save === "failed" || !state) && (
        <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-100">
          {save === "failed"
            ? <>I couldn&apos;t save your answers, so I&apos;ll have to ask again next time. <button type="button" onClick={onSaveAgain} className="font-semibold underline">Try again</button></>
            : unread
              ? "I couldn't read your answers just now. Nothing is lost. Reload to try again."
              : "I couldn't check what you've already tried. Nothing is lost. Reload to try again."}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {picks.map(pick => (
          <PickCard key={pick.id} pick={pick} area={AREA_NAMES[pick.area]} status={progress[pick.id] ?? null} proveId={provable[pick.id] ?? null} />
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
        <p className="min-w-0 text-xs text-slate-500 sm:text-sm">
          {coming.length > 0 && <>Boa is still making: {coming.join(" · ")}</>}
        </p>
        <Link href="/home/everything" className={`flex min-h-11 shrink-0 items-center gap-1.5 ${LINK}`}>
          See everything <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
