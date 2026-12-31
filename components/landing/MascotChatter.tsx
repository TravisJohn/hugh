"use client";

// ── MascotChatter — Boa, talking about the app without stopping ─────────────
//
// The bubble is above her head and changes size with every line, so it sits in a
// space of fixed size and the page below never moves. She stops when scrolled out
// of sight, and has a pause button: anything that keeps changing needs one.
// A `reply` interrupts her, then she carries on.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import PointerGaze from "@/components/brand/PointerGaze";
import PokeableMascot from "@/components/brand/PokeableMascot";
import { CHATTER, INTRODUCTION, POKED, nextLine, type Line } from "@/lib/brand/chatter";
import { nextFace } from "@/lib/brand/mascot";
import { MASCOT_NAME } from "@/lib/brand/edition";
import MascotBubble from "./MascotBubble";

const LESS_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(LESS_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

interface Speech {
  line: Line;
  /** Where she is in CHATTER, kept while she reacts to a poke. */
  index: number;
  turn: number;
  talking: boolean;
}

export interface Reply {
  line: Line;
  /** Changes with every pick, so picking the same thing twice is answered twice. */
  id:   number;
}

export default function MascotChatter({ reply = null }: { reply?: Reply | null }) {
  const [speech, setSpeech] = useState<Speech>({ line: CHATTER[0], index: 0, turn: 0, talking: true });
  const [answered, setAnswered] = useState<number | null>(null);
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);
  const [inView, setInView] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const lessMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(LESS_MOTION).matches, () => false);

  // Taken up while rendering, so her answer appears with the pick itself.
  if (reply && reply.id !== answered) {
    setAnswered(reply.id);
    setSpeech(s => ({ ...s, line: reply.line, turn: s.turn + 1, talking: true }));
  }

  // Someone who asked for less motion starts with her quiet, and can press play.
  const stopped = choice ? choice === "pause" : lessMotion;
  const paused = stopped || !inView;

  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const typed = useCallback(() => setSpeech(s => ({ ...s, talking: false })), []);
  const done = useCallback(() => setSpeech(s => {
    const index = nextLine(s.index);
    return { line: CHATTER[index], index, turn: s.turn + 1, talking: true };
  }), []);

  function poke() {
    const random = Math.random();
    setSpeech(s => ({ ...s, line: POKED[nextFace(s.line.mood, random)], turn: s.turn + 1, talking: true }));
  }

  const Icon = stopped ? Play : Pause;

  return (
    <div ref={stage} className="flex w-full flex-col items-center">
      <p className="sr-only">{INTRODUCTION}</p>

      <div className="relative h-44 w-full">
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
          <MascotBubble line={speech.line} turn={speech.turn} paused={paused} instant={lessMotion} onTyped={typed} onDone={done} />
        </div>
      </div>

      <div className="relative">
        <PointerGaze className="relative">
          <PokeableMascot size={300} mood={speech.line.mood} talking={speech.talking && !paused} onPoke={poke} className="h-[clamp(200px,36vh,300px)] w-[clamp(200px,36vh,300px)]" />
        </PointerGaze>
        <button
          type="button"
          onClick={() => setChoice(stopped ? "play" : "pause")}
          aria-label={stopped ? `Let ${MASCOT_NAME} talk` : `Pause ${MASCOT_NAME}`}
          className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#16264D] bg-white text-[#16264D] transition-colors hover:bg-[#16264D] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16264D]"
        >
          <Icon size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
