"use client";

import { useEffect, useRef, useState } from "react";
import { Bangers, Caveat } from "next/font/google";
import { readingTime, typingDelay, type Line, type Tone } from "@/lib/brand/chatter";

// Only the front page uses these two, so they load here and never hold it up.
const bangers = Bangers({ weight: "400", subsets: ["latin"], preload: false });
const caveat = Caveat({ weight: "700", subsets: ["latin"], preload: false });

const INK = "border-[#16264D] text-[#16264D]";

/** Each tone's bubble (the tail shares its colours), letters, and lean. */
const LOOK: Record<Tone, { bubble: string; text: string; lean: string }> = {
  say:     { bubble: `bg-[#FDF3DF] rounded-3xl ${INK}`,                text: "font-display font-medium text-lg leading-snug text-left max-w-68 px-5 py-4", lean: "rotate-0" },
  shout:   { bubble: `bg-[#FFD35C] rounded-xl ${INK}`,                 text: `${bangers.className} text-4xl leading-none tracking-wide text-center max-w-68 px-6 py-5`, lean: "-rotate-3" },
  whisper: { bubble: `bg-[#DCEBFF] rounded-[2rem] border-dashed ${INK}`, text: `${caveat.className} text-2xl leading-tight text-left max-w-56 px-5 py-3`, lean: "rotate-2" },
  think:   { bubble: `bg-white rounded-[2.75rem] ${INK}`,              text: "font-sans italic text-base leading-snug text-center max-w-60 px-7 py-5", lean: "rotate-1" },
  code:    { bubble: "bg-[#0B1220] rounded-lg border-emerald-400 text-emerald-300", text: "font-mono text-sm leading-relaxed text-left max-w-68 px-4 py-4", lean: "rotate-0" },
};

/** The tones that have a bigger size, and what it is. */
const BIG: Partial<Record<Tone, string>> = { say: "text-3xl!", shout: "text-5xl!" };

interface Props {
  line: Line;
  /** Changes with every line, including a repeat of the same one. */
  turn: number;
  paused: boolean;
  /** Show whole lines at once, for people who ask for less motion. */
  instant: boolean;
  onTyped: () => void;
  onDone: () => void;
}

/** Types one line, then holds it long enough to read. Remounted for each turn. */
function Typed({ line, paused, instant, onTyped, onDone }: Omit<Props, "turn">) {
  const letters = Array.from(line.text);
  const [typed, setTyped] = useState(0);
  const count = instant ? letters.length : typed;
  const finished = count >= letters.length;
  const said = letters.slice(0, count).join("");

  useEffect(() => {
    if (finished) onTyped();
  }, [finished, onTyped]);

  useEffect(() => {
    if (paused) return;
    const timer = finished
      ? setTimeout(onDone, readingTime(line.text))
      : setTimeout(() => setTyped(n => n + 1), typingDelay(line.tone, said));
    return () => clearTimeout(timer);
  }, [paused, finished, said, line, onDone]);

  // The rest of the line is there but unseen, so words never hop to a new row.
  return <>{said}<span className="opacity-0">{letters.slice(count).join("")}</span></>;
}

export default function MascotBubble({ line, turn, ...playing }: Props) {
  const look = LOOK[line.tone];
  const text = useRef<HTMLParagraphElement>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  // The bubble springs from one line's size to the next; CSS cannot animate "auto".
  useEffect(() => {
    if (!text.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { inlineSize, blockSize } = entry.borderBoxSize[0];
      setBox({ width: Math.ceil(inlineSize), height: Math.ceil(blockSize) });
    });
    observer.observe(text.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden="true"
      style={box ?? undefined}
      className={`relative box-content border-[3px] shadow-xl shadow-black/30 transition-all duration-500 ease-[cubic-bezier(0.34,1.5,0.5,1)] motion-reduce:transition-none ${look.bubble} ${look.lean}`}
    >
      {line.tone === "think" ? (
        <>
          <span className="absolute -bottom-5 left-[42%] h-4 w-4 rounded-full border-[3px] border-inherit bg-inherit sm:bottom-1/3 sm:-left-6" />
          <span className="absolute -bottom-9 left-[40%] h-2.5 w-2.5 rounded-full border-2 border-inherit bg-inherit sm:bottom-1/4 sm:-left-10" />
        </>
      ) : (
        <span className="absolute -bottom-[11px] left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-solid border-inherit bg-inherit sm:bottom-auto sm:top-1/2 sm:-left-[11px] sm:-translate-y-1/2 sm:translate-x-0 sm:border-l-[3px] sm:border-r-0" />
      )}
      <div className="h-full w-full overflow-hidden rounded-[inherit]">
        <p ref={text} className={`w-max text-balance ${look.text} ${line.big ? BIG[line.tone] ?? "" : ""}`}>
          <Typed key={turn} line={line} {...playing} />
        </p>
      </div>
    </div>
  );
}
