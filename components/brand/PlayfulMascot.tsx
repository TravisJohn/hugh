"use client";

// ── PlayfulMascot — poke her and she pulls a face ───────────────────────────
//
// For the course picker, where she stands idle with room to play. On the front page
// she talks instead (components/landing/MascotChatter.tsx). Nothing is recorded.

import { useEffect, useRef, useState } from "react";
import { nextFace, type MascotMood } from "@/lib/brand/mascot";
import PokeableMascot from "./PokeableMascot";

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

  return <PokeableMascot size={size} mood={mood} onPoke={poke} className={className} />;
}
