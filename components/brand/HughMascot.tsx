// ── HughMascot — Hugh on a screen ───────────────────────────────────────────
//
// HughFigure plus motion. The motion is CSS only, so this needs no client
// JavaScript and renders the same in server and client components.

import type { HughFraming, HughMood } from "@/lib/brand/hugh";
import HughFigure from "./HughFigure";
import styles from "./HughMascot.module.css";

interface Props {
  /** Width and height in px. A className can still resize it. */
  size: number;
  mood?: HughMood;
  /** "head" for avatars, "icon" for 32px and under. */
  framing?: HughFraming;
  /** A course's growth, 0..1, as the plant on his tray. Leave it out and he serves tea. */
  growth?: number;
  /** Hold still. For the avatars down a long chat, which should not all blink at once. */
  still?: boolean;
  /** The accessible name. Leave it out where nearby text already names Hugh. */
  label?: string;
  className?: string;
}

export default function HughMascot({ size, mood = "idle", framing = "full", growth, still = false, label, className }: Props) {
  return (
    <HughFigure
      mood={mood}
      framing={framing}
      growth={growth}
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
