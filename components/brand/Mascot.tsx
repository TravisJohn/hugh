// ── Mascot — BOA on a screen ────────────────────────────────────────────────
//
// MascotFigure plus motion. The motion is CSS only, so this needs no client
// JavaScript and renders the same in server and client components. For one that
// pulls a face when clicked, see PlayfulMascot.

import type { MascotFraming, MascotMood } from "@/lib/brand/mascot";
import MascotFigure from "./MascotFigure";
import styles from "./Mascot.module.css";

interface Props {
  /** Width and height in px. A className can still resize it. */
  size: number;
  mood?: MascotMood;
  /** "head" for avatars, "icon" for 32px and under. */
  framing?: MascotFraming;
  /** A course's growth, 0..1, as the plant on her coils. Leave it out for no plant. */
  growth?: number;
  /** Her mouth moves. For while a line of hers is being typed out. */
  talking?: boolean;
  /** Hold still. For the avatars down a long chat, which should not all blink at once. */
  still?: boolean;
  /** The accessible name. Leave it out where nearby text already names her. */
  label?: string;
  className?: string;
}

export default function Mascot({ size, mood = "idle", framing = "full", growth, talking, still = false, label, className }: Props) {
  return (
    <MascotFigure
      mood={mood}
      framing={framing}
      growth={growth}
      talking={talking}
      classes={still ? undefined : styles}
      svgProps={{
        width: size,
        height: size,
        className,
        ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true }),
      }}
    />
  );
}
