"use client";

// ── Journey — the route map on the front page ───────────────────────────────
//
// Where I am on the left, where I want to be on the right, and the ways to get
// there in the middle, joined by lines that follow what is picked. It opens on an
// example so the map is never empty. On a phone the three parts stack and the
// lines go. Nothing picked here is saved or sent.

import { useState } from "react";
import { HERE, THERE, WAYS, type HereId, type Place, type ThereId } from "@/lib/brand/journey";

const ROWS = 4;
/** The middle of a row, in a drawing 100 wide and 100 tall. */
const rowY = (index: number) => ((index + 0.5) / ROWS) * 100;

/** Lines from one row on one side to every way, or from every way to one row. */
function Lines({ picked, fansOut }: { picked: number; fansOut: boolean }) {
  const curve = (end: number, way: number) => {
    const [y1, y2] = fansOut ? [rowY(end), rowY(way)] : [rowY(way), rowY(end)];
    return `M0 ${y1}C55 ${y1} 45 ${y2} 100 ${y2}`;
  };
  const rows = WAYS.map((_, i) => i);
  return (
    <div aria-hidden="true" className="hidden flex-col lg:flex">
      <div className="h-11" />
      <div className="relative flex-1">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          {rows.flatMap(end => end === picked ? [] : rows.map(way => (
            <path key={`${end}-${way}`} d={curve(end, way)} stroke="#1E2D4A" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          )))}
          {rows.map(way => (
            <path key={way} d={curve(picked, way)} stroke="#3B9DF6" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
    </div>
  );
}

/**
 * One of several texts, in a space that fits the longest of them, so picking
 * something else never moves the page. The hidden ones aren't read aloud.
 */
function OneOf({ texts, active }: { texts: readonly string[]; active: number }) {
  return (
    <span className="grid">
      {texts.map((text, i) => (
        <span key={text} className={`col-start-1 row-start-1 ${i === active ? "" : "invisible"}`}>{text}</span>
      ))}
    </span>
  );
}

interface PlacesProps<Id extends string> {
  id:       string;
  heading:  string;
  places:   readonly (Place & { id: Id })[];
  picked:   Id;
  onPick:   (id: Id) => void;
}

function Places<Id extends string>({ id, heading, places, picked, onPick }: PlacesProps<Id>) {
  return (
    <div role="radiogroup" aria-labelledby={id} className="flex flex-col">
      <h3 id={id} className="h-11 text-lg font-semibold text-white">{heading}</h3>
      <div className="grid flex-1 auto-rows-fr gap-2.5">
        {places.map(place => (
          <label
            key={place.id}
            className="flex cursor-pointer items-center gap-3.5 rounded-lg border border-[#22314F] bg-[#101A2E] px-4 py-3 transition-colors hover:border-[#3B5B8F] has-checked:border-[#3B9DF6] has-checked:bg-[#12284B] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-300 motion-reduce:transition-none"
          >
            <input type="radio" name={id} value={place.id} checked={picked === place.id} onChange={() => onPick(place.id)} className="peer sr-only" />
            <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full border-2 border-[#4A5F85] peer-checked:border-[5px] peer-checked:border-[#3B9DF6] peer-checked:bg-white" />
            <span>
              <span className="block font-semibold leading-tight text-white">{place.title}</span>
              <span className="mt-1 block text-sm leading-snug text-slate-400">{place.blurb}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function Journey() {
  const [here, setHere]   = useState<HereId>("sheets");
  const [there, setThere] = useState<ThereId>("spot");

  const from = HERE.findIndex(p => p.id === here);
  const to   = THERE.findIndex(p => p.id === there);

  return (
    <div className="rounded-2xl border border-[#2A3F66] bg-[#0C1425] p-4 shadow-[0_0_90px_rgba(37,99,235,0.28)] sm:p-6 lg:p-7">
      <div className="grid gap-9 lg:grid-cols-[minmax(0,5fr)_56px_minmax(0,7fr)_56px_minmax(0,5fr)] lg:gap-0">
        <Places id="here" heading="Where I am" places={HERE} picked={here} onPick={setHere} />
        <Lines picked={from} fansOut />

        <div className="flex flex-col max-lg:order-last">
          <h3 className="h-11 text-lg font-semibold text-white">How I get there</h3>
          <ul className="grid flex-1 auto-rows-fr gap-2.5">
            {WAYS.map(way => (
              <li key={way.id} className="flex flex-col justify-center rounded-lg border border-[#2B4A7D] bg-[#0F1D38] px-4 py-3">
                <p className="font-semibold leading-tight text-sky-300">{way.title}</p>
                <p className="mt-1 text-sm leading-snug text-slate-400">{way.blurb}</p>
                <div className="mt-2 leading-snug text-white"><span className="sr-only">For example: </span><OneOf texts={THERE.map(p => way.example[p.id])} active={to} /></div>
              </li>
            ))}
          </ul>
        </div>

        <Lines picked={to} fansOut={false} />
        <Places id="there" heading="Where I want to be" places={THERE} picked={there} onPick={setThere} />
      </div>

      <div className="mt-6 flex flex-col gap-x-10 gap-y-2 border-t border-[#1E2D4A] pt-5 text-slate-300 lg:flex-row lg:items-baseline lg:justify-between">
        <div aria-live="polite" className="flex flex-col gap-1 leading-relaxed">
          <OneOf texts={HERE.map(p => p.note)} active={from} />
          <OneOf texts={THERE.map(p => p.note)} active={to} />
        </div>
        <p className="shrink-0 text-sm text-slate-400">Examples of what we&apos;re building. Nothing you pick is saved.</p>
      </div>
    </div>
  );
}
