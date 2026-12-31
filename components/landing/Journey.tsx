"use client";

// ── Journey — the front page: where I am, where I want to be, how ───────────
//
// Split down the middle: green-bar ledger paper for today, yellow for what's
// next, with Boa on the join. On a wide screen she stays beside the choices and
// answers each one in her bubble; on a phone the answer appears under the list.
// Nothing picked here is saved or sent.

import { useState } from "react";
import { ArrowDown } from "lucide-react";
import Mascot from "@/components/brand/Mascot";
import { MASCOT_NAME } from "@/lib/brand/edition";
import { HERE, THERE, WAYS, type HereId, type Place, type ThereId } from "@/lib/brand/journey";
import MascotChatter, { type Reply } from "./MascotChatter";

const LEDGER = "bg-[repeating-linear-gradient(to_bottom,#F1F8EE_0_48px,#DCEEDA_48px_96px)]";
const SUNNY  = "bg-[#FFCB3D]";
const HEADLINE = "block text-[clamp(2.5rem,5.2vw,4.75rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-balance";

interface PlacesProps<Id extends string> {
  id:       string;
  heading:  string;
  places:   readonly (Place & { id: Id })[];
  picked:   Id | null;
  onPick:   (place: Place & { id: Id }) => void;
}

function Places<Id extends string>({ id, heading, places, picked, onPick }: PlacesProps<Id>) {
  const answer = places.find(p => p.id === picked)?.reply;
  return (
    <fieldset className="w-full lg:max-w-md">
      <legend id={id} className="mb-5 scroll-mt-28 text-3xl font-extrabold tracking-tight sm:text-4xl">{heading}</legend>
      <div className="flex flex-col gap-3">
        {places.map(place => (
          <label
            key={place.id}
            className="block cursor-pointer rounded-xl border-2 border-[#16264D] bg-white px-5 py-4 transition-[background-color,color,transform] hover:-translate-y-0.5 has-checked:bg-[#16264D] has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#2563C9] motion-reduce:transition-none"
          >
            <input type="radio" name={id} value={place.id} checked={picked === place.id} onChange={() => onPick(place)} className="sr-only" />
            <span className="block text-xl font-bold leading-tight">{place.title}</span>
            <span className="mt-1 block text-base leading-snug opacity-80">{place.blurb}</span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-4 min-h-14 text-lg font-semibold leading-snug lg:sr-only">
        {answer && `${MASCOT_NAME}: ${answer}`}
      </p>
    </fieldset>
  );
}

export default function Journey() {
  const [here, setHere]   = useState<HereId | null>(null);
  const [there, setThere] = useState<ThereId | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);

  const say = (place: Place) => setReply(last => ({ line: { tone: "say", mood: place.mood, text: place.reply }, id: (last?.id ?? 0) + 1 }));
  const from = HERE.find(p => p.id === here);
  const to   = THERE.find(p => p.id === there);

  return (
    <>
      <section className="relative">
        <div aria-hidden="true" className={`absolute inset-y-0 left-0 hidden w-1/2 lg:block ${LEDGER}`} />
        <div aria-hidden="true" className={`absolute inset-y-0 right-0 hidden w-1/2 lg:block ${SUNNY}`} />

        <div className="relative mx-auto max-w-[1400px] max-lg:flex max-lg:flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_300px_minmax(0,1fr)] lg:gap-x-6 lg:px-8 xl:grid-cols-[minmax(0,1fr)_360px_minmax(0,1fr)]">
          <h1 className="contents">
            <span className={`${HEADLINE} px-5 pb-2 pt-10 max-lg:order-1 max-lg:bg-[#F1F8EE] md:max-lg:px-8 lg:col-start-1 lg:row-start-1 lg:self-end lg:px-0 lg:pt-24`}>
              Your job is changing.
            </span>{" "}
            <span className={`${HEADLINE} px-5 pb-2 pt-8 max-lg:order-3 max-lg:bg-[#FFCB3D] md:max-lg:px-8 lg:col-start-3 lg:row-start-1 lg:self-end lg:px-0 lg:pt-24`}>
              Let&apos;s learn it together.
            </span>
          </h1>

          <div className="max-lg:order-2 max-lg:bg-[linear-gradient(to_bottom,#F1F8EE_62%,#FFCB3D_62%)] max-lg:px-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <div className="lg:sticky lg:top-20 lg:pt-6">
              <MascotChatter reply={reply} />
            </div>
          </div>

          <p className="px-5 py-5 text-lg max-lg:order-4 md:max-lg:px-8 leading-relaxed max-lg:bg-[#FFCB3D] lg:col-start-1 lg:row-start-2 lg:max-w-md lg:px-0 lg:text-xl">
            You know the work. Bola helps accountants pick up data and AI, starting from
            wherever you are, in whatever way suits you.
          </p>
          <div className="px-5 pb-12 max-lg:order-5 md:max-lg:px-8 max-lg:bg-[#FFCB3D] lg:col-start-3 lg:row-start-2 lg:px-0 lg:py-6">
            <a href="#here" className="inline-flex min-h-13 items-center gap-2 rounded-xl bg-[#16264D] px-6 text-lg font-bold text-white transition-colors hover:bg-[#2563C9] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#16264D]">
              Show {MASCOT_NAME} where I am <ArrowDown size={19} aria-hidden="true" />
            </a>
          </div>

          <div className="px-5 py-12 max-lg:order-6 max-lg:bg-[#DCEEDA] md:max-lg:px-8 lg:col-start-1 lg:row-start-3 lg:px-0 lg:pb-24 lg:pt-28">
            <Places id="here" heading="Where I am" places={HERE} picked={here} onPick={p => { setHere(p.id); say(p); }} />
          </div>
          <div className="px-5 py-12 max-lg:order-7 md:max-lg:px-8 max-lg:bg-[#FFCB3D] lg:col-start-3 lg:row-start-3 lg:px-0 lg:pb-24 lg:pt-28">
            <Places id="there" heading="Where I want to be" places={THERE} picked={there} onPick={p => { setThere(p.id); say(p); }} />
          </div>
        </div>
      </section>

      <section aria-labelledby="how" className="bg-white px-5 py-20 md:px-8 md:py-28">
        <div className="mx-auto max-w-[1240px]">
          <h2 id="how" className="text-[clamp(2.25rem,4.6vw,4rem)] font-extrabold leading-none tracking-[-0.03em]">How I get there</h2>
          <p aria-live="polite" className="mt-4 max-w-2xl text-lg leading-relaxed sm:text-xl">
            {from && to
              ? <>From <b>{from.title.toLowerCase().replace(" ai", " AI")}</b> to <b>{to.title.toLowerCase().replace(" ai", " AI")}</b>. Four ways to start, in any order.</>
              : "Four ways to learn, in any order. Pick where you want to be, and the examples change to match."}
          </p>

          <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {WAYS.map(way => (
              <li key={way.id} className="flex flex-col border-t-4 border-[#16264D] pt-5">
                <Mascot size={84} framing="head" mood={way.mood} still />
                <h3 className="mt-4 text-2xl font-extrabold tracking-tight">{way.title}</h3>
                <p className="mt-1.5 text-base leading-relaxed text-[#16264D]/80">{way.blurb}</p>
                <p className="mt-5 grow rounded-xl bg-[#DCEEDA] px-4 py-3.5 text-lg font-semibold leading-snug">
                  {way.example[there ?? "spot"]}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-base text-[#16264D]/70">These are examples of what you&apos;ll do. We&apos;re building them now.</p>
        </div>
      </section>
    </>
  );
}
