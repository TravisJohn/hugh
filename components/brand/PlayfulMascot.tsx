"use client";

// ── PlayfulMascot — poke her and she pulls a face ───────────────────────────
//
// For the two places she stands idle with room to play: the landing page and the
// course picker. Decoration only: nothing is recorded or sent.

import { useEffect, useRef, useState } from "react";
import { MASCOT_NAME } from "@/lib/brand/edition";
import { nextFace, type MascotMood } from "@/lib/brand/mascot";
import Mascot from "./Mascot";

const FACE_MS = 2600;

interface Props {
  size: number;
  /** The mood she goes back to. */
  resting?: MascotMood;
  className?: string;
}

export default function PlayfulMascot({ size, resting = "idle", className }: Props) {
  const [mood, setMood] = useState<MascotMood>(resting);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function poke() {
    if (timer.current) clearTimeout(timer.current);
    setMood(nextFace(mood, Math.random()));
    timer.current = setTimeout(() => setMood(resting), FACE_MS);
  }

  return (
    <button
      type="button"
      onClick={poke}
      aria-label={`${MASCOT_NAME}, a blue snake in a bow tie. Press to see a funny face.`}
      className="block cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
    >
      <Mascot size={size} mood={mood} className={className} />
    </button>
  );
}
