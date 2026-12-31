"use client";

// ── MascotChatter — Boa, talking about the app without stopping ─────────────
//
// Beside her on a wide screen, above her head on a phone. The bubble changes size
// with every line, so it sits in a space of fixed size and the page below never
// moves. She stops when scrolled out of sight, and has a pause button: anything
// that keeps changing on its own needs one.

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

export default function MascotChatter() {
  const [speech, setSpeech] = useState<Speech>({ line: CHATTER[0], index: 0, turn: 0, talking: true });
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);
  const [inView, setInView] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const lessMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(LESS_MOTION).matches, () => false);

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
    <div ref={stage} className="flex w-full flex-col-reverse items-center gap-7 sm:w-auto sm:flex-row sm:gap-8">
      <p className="sr-only">{INTRODUCTION}</p>

      {/* The glow is scaled, so its box holds only her: wider, it makes a phone page slide sideways. */}
      <div className="relative">
        <div className="absolute inset-0 scale-150 rounded-full bg-sky-400/10 blur-2xl" />
        <PointerGaze className="relative">
          <PokeableMascot size={240} mood={speech.line.mood} talking={speech.talking && !paused} onPoke={poke} className="drop-shadow-2xl" />
        </PointerGaze>
        <button
          type="button"
          onClick={() => setChoice(stopped ? "play" : "pause")}
          aria-label={stopped ? `Let ${MASCOT_NAME} talk` : `Pause ${MASCOT_NAME}`}
          className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-900/80 text-slate-400 transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <Icon size={13} aria-hidden="true" />
        </button>
      </div>

      <div className="relative h-40 w-full sm:h-60 sm:w-72">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 sm:bottom-auto sm:left-0 sm:top-20 sm:-translate-y-1/2 sm:translate-x-0">
          <MascotBubble line={speech.line} turn={speech.turn} paused={paused} instant={lessMotion} onTyped={typed} onDone={done} />
        </div>
      </div>
    </div>
  );
}
