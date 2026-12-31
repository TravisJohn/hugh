"use client";

// ── Journey — the front page: where I am, where I want to be, how ───────────
//
// Split down the middle: ruled ledger paper for today, navy for what's next, with
// Boa on the join. On a wide screen she stays beside the choices and answers each
// one; on a phone the answer appears under the list. Nothing picked here is saved
// or sent.

import { useState } from "react";
import { ArrowDown, Check } from "lucide-react";
import Mascot from "@/components/brand/Mascot";
import PointerGaze from "@/components/brand/PointerGaze";
import { MASCOT_NAME } from "@/lib/brand/edition";
import { GREETING, HERE, THERE, WAYS, type HereId, type Place, type ThereId } from "@/lib/brand/journey";

const LEDGER   = "bg-[#F6F8F4] bg-[repeating-linear-gradient(to_bottom,transparent_0_39px,#DDE6DA_39px_40px)]";
const HEADLINE = "block text-[clamp(2.25rem,4.1vw,3.75rem)] font-semibold leading-[1.05] tracking-[-0.025em] text-balance";

const SIDES = {
  paper: {
    option: "border-[#B9C4D3] bg-white hover:border-[#14233F] has-checked:border-[#14233F] has-checked:bg-[#14233F] has-checked:text-white has-focus-visible:outline-[#2563C9]",
    blurb:  "opacity-75",
  },
  navy: {
    option: "border-white/35 hover:border-white has-checked:border-white has-checked:bg-white has-checked:text-[#14233F] has-focus-visible:outline-[#8FB8F5]",
    blurb:  "opacity-80",
  },
} as const;

interface PlacesProps<Id extends string> {
  id:       string;
  heading:  string;
  side:     keyof typeof SIDES;
  places:   readonly (Place & { id: Id })[];
  picked:   Id | null;
  onPick:   (place: Place & { id: Id }) => void;
}

function Places<Id extends string>({ id, heading, side, places, picked, onPick }: PlacesProps<Id>) {
  const answer = places.find(p => p.id === picked)?.reply;
  return (
    <fieldset className="w-full lg:max-w-md">
      <legend id={id} className="mb-5 scroll-mt-28 text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</legend>
      <div className="flex flex-col gap-2.5">
        {places.map(place => (
          <label
            key={place.id}
            className={`flex cursor-pointer items-center justify-between gap-4 rounded-md border px-5 py-3.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 motion-reduce:transition-none ${SIDES[side].option}`}
          >
            <input type="radio" name={id} value={place.id} checked={picked === place.id} onChange={() => onPick(place)} className="sr-only" />
            <span>
              <span className="block text-lg font-semibold leading-tight">{place.title}</span>
              <span className={`mt-1 block text-base leading-snug ${SIDES[side].blurb}`}>{place.blurb}</span>
            </span>
            <Check size={20} aria-hidden="true" className={`shrink-0 ${picked === place.id ? "" : "invisible"}`} />
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-4 min-h-14 text-lg leading-snug lg:sr-only">
        {answer && <><b className="font-semibold">{MASCOT_NAME}:</b> {answer}</>}
      </p>
    </fieldset>
  );
}

export default function Journey() {
  const [here, setHere]   = useState<HereId | null>(null);
  const [there, setThere] = useState<ThereId | null>(null);
  const [last, setLast]   = useState<Place | null>(null);

  const from = HERE.find(p => p.id === here);
  const to   = THERE.find(p => p.id === there);

  return (
    <>
      <section className="relative">
        <div aria-hidden="true" className={`absolute inset-y-0 left-0 hidden w-1/2 lg:block ${LEDGER}`} />
        <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-1/2 bg-[#14233F] lg:block" />

        <div className="relative mx-auto max-w-[1320px] max-lg:flex max-lg:flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_290px_minmax(0,1fr)] lg:gap-x-8 lg:px-8 xl:grid-cols-[minmax(0,1fr)_340px_minmax(0,1fr)]">
          <h1 className="contents">
            <span className={`${HEADLINE} px-5 pb-2 pt-12 max-lg:order-1 max-lg:bg-[#F6F8F4] md:max-lg:px-8 lg:col-start-1 lg:row-start-1 lg:self-end lg:px-0 lg:pt-20`}>
              Your job is changing.
            </span>{" "}
            <span className={`${HEADLINE} px-5 pb-2 text-white max-lg:order-3 max-lg:bg-[#14233F] max-lg:pt-8 md:max-lg:px-8 lg:col-start-3 lg:row-start-1 lg:self-end lg:px-0 lg:pt-20`}>
              Let&apos;s learn it together.
            </span>
          </h1>

          <div className="max-lg:order-2 max-lg:bg-[linear-gradient(to_bottom,#F6F8F4_60%,#14233F_60%)] max-lg:px-5 max-lg:pt-6 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <div className="flex flex-col items-center lg:sticky lg:top-24 lg:pt-12">
              {/* A fixed space, so a longer answer never moves the page. */}
              <div className="flex min-h-36 w-full max-w-[300px] items-end">
                <p className="relative w-full rounded-lg border border-[#B9C4D3] bg-white px-5 py-4 text-base leading-normal shadow-[0_8px_24px_rgba(8,16,34,0.14)]">
                  {last?.reply ?? GREETING}
                  <span aria-hidden="true" className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-[#B9C4D3] bg-white" />
                </p>
              </div>
              <PointerGaze className="mt-4">
                <Mascot size={210} mood={last?.mood ?? "idle"} />
              </PointerGaze>
            </div>
          </div>

          <p className="px-5 py-4 text-lg leading-relaxed max-lg:order-4 max-lg:bg-[#14233F] max-lg:text-white/85 md:max-lg:px-8 lg:col-start-1 lg:row-start-2 lg:max-w-md lg:px-0">
            You have years of judgement that software doesn&apos;t. Bola helps accountants
            add data and AI skills to it, starting from how you work today.
          </p>
          <div className="px-5 pb-12 max-lg:order-5 max-lg:bg-[#14233F] md:max-lg:px-8 lg:col-start-3 lg:row-start-2 lg:px-0 lg:py-5">
            <a href="#here" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-6 text-base font-semibold text-[#14233F] transition-colors hover:bg-[#DCE8FB] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#8FB8F5]">
              Start with where I am <ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>

          <div className="px-5 py-12 max-lg:order-6 max-lg:bg-[#F6F8F4] md:max-lg:px-8 lg:col-start-1 lg:row-start-3 lg:px-0 lg:pb-24 lg:pt-20">
            <Places id="here" side="paper" heading="Where I am" places={HERE} picked={here} onPick={p => { setHere(p.id); setLast(p); }} />
          </div>
          <div className="px-5 py-12 text-white max-lg:order-7 max-lg:bg-[#14233F] md:max-lg:px-8 lg:col-start-3 lg:row-start-3 lg:px-0 lg:pb-24 lg:pt-20">
            <Places id="there" side="navy" heading="Where I want to be" places={THERE} picked={there} onPick={p => { setThere(p.id); setLast(p); }} />
          </div>
        </div>
      </section>

      <section aria-labelledby="how" className="bg-white px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-[1240px]">
          <h2 id="how" className="text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-tight tracking-[-0.025em]">How I get there</h2>
          <p aria-live="polite" className="mt-3 max-w-2xl text-lg leading-relaxed">
            {from && to
              ? <>From <b className="font-semibold">{from.title.toLowerCase().replace(" ai", " AI")}</b> to <b className="font-semibold">{to.title.toLowerCase().replace(" ai", " AI")}</b>. Four ways to learn, in any order.</>
              : "Four ways to learn, in any order. Choose where you want to be and the examples change to match."}
          </p>

          <ul className="mt-10 border-t-2 border-[#14233F]">
            {WAYS.map(way => (
              <li key={way.id} className="grid gap-x-10 gap-y-2 border-b border-[#CBD4DF] py-6 md:grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,5fr)] md:items-baseline">
                <h3 className="text-xl font-semibold tracking-tight">{way.title}</h3>
                <p className="text-base leading-relaxed text-[#14233F]/75">{way.blurb}</p>
                <p className="text-lg leading-snug max-md:mt-1"><span className="sr-only">For example: </span>{way.example[there ?? "spot"]}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-base text-[#14233F]/75">These are examples of what you&apos;ll work on. We&apos;re building them now.</p>
        </div>
      </section>
    </>
  );
}
