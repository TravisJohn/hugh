"use client";

import type { MascotMood } from "@/lib/brand/mascot";
import { MASCOT_NAME } from "@/lib/brand/edition";
import Mascot from "./Mascot";

interface Props {
  size: number;
  mood: MascotMood;
  talking?: boolean;
  onPoke: () => void;
  className?: string;
}

/** The mascot as a button. What a poke does is up to the caller. */
export default function PokeableMascot({ size, mood, talking, onPoke, className }: Props) {
  return (
    <button
      type="button"
      onClick={onPoke}
      aria-label={`${MASCOT_NAME}, a blue snake in a bow tie. Press to see a funny face.`}
      className="block cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
    >
      <Mascot size={size} mood={mood} talking={talking} className={className} />
    </button>
  );
}
